# 🏛️ Arquitetura e Fluxo do Sistema WhatsApp AI

Este documento detalha o funcionamento interno de toda a arquitetura de microsserviços do sistema, os canais de comunicação, fluxos de mensagens, segurança e ciclo de vida de atendimentos.

---

## 1. Topologia de Contêineres (8 Serviços)

O sistema opera de forma desacoplada através de contêineres Docker interligados por uma rede bridge interna (`default`):

```mermaid
flowchart TD
    subgraph WhatsAppNet["📱 Rede WhatsApp"]
        WAClient["WhatsApp do Usuário"]
    end

    subgraph HostGateway["🔌 Entrada & Conectores"]
        Baileys["whatsapp_conexao\n(Porta 3002)\nGateway Baileys Multi-Device"]
    end

    subgraph CoreBackend["⚙️ Núcleo da Aplicação"]
        API["whatsapp_api_central\n(Porta 3001)\nExpress + Socket.io + Prisma"]
        Postgres[("whatsapp_banco_dados\n(PostgreSQL 16)\nDados & Histórico")]
        Redis[("whatsapp_cache_redis\n(Redis 7)\nFilas & Cache")]
        Storage[("Pasta storage/\nÁudios, Imagens e Documentos")]
    end

    subgraph AICluster["🧠 Cluster de Inteligência Artificial"]
        Ollama["whatsapp_ia_texto\n(Porta 11434)\nOllama LLM (Qwen / Llama)"]
        MediaAI["whatsapp_ia_imagens_video\n(Porta 9005)\nWhisper (Áudio) + Tesseract (OCR)"]
    end

    subgraph Frontends["💻 Interfaces de Atendimento"]
        WebAdmin["whatsapp_painel_web\n(Porta 3700)\nNext.js 14 Dashboard & Chat"]
        MobileApp["whatsapp_app_mobile\n(Porta 3800)\nInterface Mobile para Atendentes"]
    end

    WAClient <-->|WebSocket Seguro Baileys| Baileys
    Baileys -->|HTTP POST Webhook| API
    API -->|HTTP POST Envio| Baileys

    API <--> Postgres
    API <--> Redis
    API <--> Storage

    API <-->|LLM Prompt/Resposta| Ollama
    API <-->|Áudio/Imagem| MediaAI

    WebAdmin <-->|REST API + WebSockets| API
    MobileApp <-->|REST API + WebSockets| API
```

---

## 2. Papel de Cada Microsserviço

1. **`whatsapp_banco_dados` (PostgreSQL 16):**  
   Banco de dados relacional contendo usuários, atendentes, permissões, contatos corporativos, protocolos, base de conhecimento (com versionamento), departamentos e logs de auditoria.
2. **`whatsapp_cache_redis` (Redis 7):**  
   Fila em memória rápida para controle de concorrência, status de digitação e locks temporários de atendimento.
3. **`whatsapp_conexao` (Gateway Baileys):**  
   Mantém a conexão de socket multi-device com o WhatsApp Web. Transforma eventos binários do WhatsApp em JSON e despacha para o backend via Webhook. Opera estritamente em tempo real (`syncOldMessages: false`).
4. **`whatsapp_api_central` (Backend Principal):**  
   Orquestrador central do sistema. Roteia mensagens, aplica o Motor de Fluxos, aciona a IA ou transfere para atendentes humanos, calcula métricas de SLA e emite eventos em tempo real via Socket.IO.
5. **`whatsapp_painel_web` (Frontend Next.js 14):**  
   Interface web utilizada pelos operadores e administradores. Exibe métricas em tempo real, tela de atendimento (apenas conversas abertas), protocolos históricos e base de conhecimento.
6. **`whatsapp_app_mobile` (PWA / Mobile):**  
   Interface enxuta para atendentes que usam tablets ou smartphones no chão de fábrica.
7. **`whatsapp_ia_texto` (Ollama LLM):**  
   Servidor local que processa os prompts e a base de conhecimento usando modelos como `qwen2.5:3b` para responder dúvidas ou resumir chamados.
8. **`whatsapp_ia_imagens_video` (FastAPI Media Engine):**  
   Microserviço Python responsável por transcrever áudios de voz recebidos (`faster-whisper pt-BR`) e ler prints/imagens de erro (`Tesseract OCR`).

---

## 3. Fluxo de Vida de uma Mensagem (Passo a Passo)

```mermaid
sequenceDiagram
    autonumber
    actor Cliente as Colaborador / Cliente
    participant Gateway as WhatsApp Baileys (3002)
    participant Backend as API Central (3001)
    participant IA as Motores de IA (11434 / 9005)
    participant DB as PostgreSQL (5434)
    actor Atendente as Operador Humano (3700)

    Cliente->>Gateway: Envia mensagem (Texto, Áudio ou Imagem)
    Gateway->>Backend: Dispara Webhook POST /api/whatsapp/webhook
    
    alt É Áudio de Voz
        Backend->>IA: Envia áudio para POST /transcribe (Whisper)
        IA-->>Backend: Retorna texto transcrito em pt-BR
    else É Imagem / Print
        Backend->>IA: Envia imagem para POST /interpret-image (OCR)
        IA-->>Backend: Retorna texto extraído da imagem
    end

    Backend->>DB: Busca ou cria Conversa Ativa e Protocolo
    
    alt Atendimento está com IA (Modo Automático)
        Backend->>IA: Consulta Base de Conhecimento + Prompt
        IA-->>Backend: Resposta gerada pela IA
        Backend->>Gateway: Dispara resposta via POST /send
        Gateway-->>Cliente: Mensagem entregue no WhatsApp
    else Atendimento está em Fila ou Humano
        Backend->>Atendente: Emite evento WebSocket message:new
        Atendente->>Backend: Digita resposta no painel web
        Backend->>Gateway: Envia resposta do operador
        Gateway-->>Cliente: Mensagem entregue com assinatura do atendente
    end
```

---

## 4. Regra de Limpeza e Protocolos (Clean Slate)

- **Aba de Atendimento (`/conversas`):** Exibe exclusivamente chamados com status ativo (`WAITING_HUMAN`, `HUMAN_ACTIVE`, `AI_ACTIVE`, `WAITING_USER`, `NEW`, `PAUSED`).
- **Ao Finalizar um Atendimento:**
  1. A conversa é marcada como `FINISHED` com data de encerramento (`closedAt`).
  2. O chamado desaparece imediatamente do painel dos operadores.
  3. Todo o histórico, transcrição completa, notas do atendente e avaliação CSAT são arquivados permanentemente na tabela `Protocol`.
  4. Na Dashboard principal, a métrica **"Finalizados Hoje"** é incrementada.
- **Quando o mesmo contato envia nova mensagem:**
  - O sistema detecta que o chamado anterior já está encerrado e cria **uma nova conversa limpa com um novo protocolo**, garantindo que atendimentos antigos não se misturem com novas demandas.
