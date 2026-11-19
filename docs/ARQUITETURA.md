# 🏛️ Arquitetura Técnica do Sistema - WhatsApp AI

Este documento detalha as decisões arquiteturais, a topologia de microsserviços, o mapeamento de redes e volumes, o fluxo de mensageria em tempo real e o funcionamento interno do **Motor de Diretrizes e Prompts em Camadas** da plataforma **WhatsApp AI**.

---

## 🧭 1. Visão Geral da Arquitetura Centralizada (`prod/`)

O WhatsApp AI adota uma arquitetura baseada em **Microsserviços Conteinerizados (Docker)** operando em um ambiente único, centralizado e unificado de produção (`prod/`). 

Cada componente foi projetado segundo o princípio de responsabilidade única (*Single Responsibility Principle*), garantindo alta disponibilidade, facilidade de manutenção e isolamento de falhas.

```mermaid
flowchart TD
    subgraph CLIENTES["👥 Canais de Acesso & Mensageria"]
        USER_WA["📱 Usuário via WhatsApp<br>(Mensagens, Áudios e Imagens)"]
        ADMIN_WEB["💻 Administradores & Atendentes<br>(Navegador Web / Dashboard)"]
        MOBILE_OP["📱 Operador Móvel<br>(App Android / Capacitor)"]
    end

    subgraph PROXY_LAYER["🛡️ Camada de Borda & Roteamento"]
        NGINX["Proxy Reverso Nginx<br>(whatsapp_nginx_proxy)<br>Portas: 80 (HTTP) / 443 (HTTPS / WSS)"]
    end

    subgraph APP_LAYER["⚙️ Camada de Aplicação & Negócio"]
        FRONTEND["Painel Web Dashboard<br>(whatsapp_painel_web)<br>Next.js 14 / TailwindCSS<br>Porta: 3700"]
        BACKEND["API Central & Orquestrador<br>(whatsapp_api_central)<br>Node.js 20 / Express / Prisma<br>Porta: 3001"]
        MOBILE["App de Atendimento Mobile<br>(whatsapp_app_mobile)<br>Capacitor / Web<br>Porta: 3800"]
        GATEWAY_WA["Gateway WhatsApp<br>(whatsapp_conexao)<br>Baileys Multi-Device<br>Porta Interna: 3002"]
    end

    subgraph AI_LAYER["🧠 Camada de Inteligência Artificial"]
        OLLAMA["IA de Texto Local LLM<br>(whatsapp_ia_texto)<br>Ollama: Qwen 2.5 / Llama 3.2<br>Porta: 11434"]
        MEDIA_AI["IA Multimodal de Áudio & Visão<br>(whatsapp_ia_imagens_video)<br>Whisper pt-BR + OCR Nativo<br>Porta Interna: 9005"]
        CLOUD_AI["Provedores Cloud (Opcionais)<br>Gemini / OpenAI / Claude<br>HTTPS Externa"]
    end

    subgraph DATA_LAYER["🗄️ Camada de Persistência & Cache"]
        POSTGRES[("Banco de Dados Relacional<br>(whatsapp_banco_dados)<br>PostgreSQL 16 Alpine<br>Porta: 5434 (Host) / 5432 (Int)")]
        REDIS[("Cache & Filas Rápidas<br>(whatsapp_cache_redis)<br>Redis 7 Alpine<br>Porta: 6379")]
        STORAGE_VOL[("Storage Local Persistente<br>(./prod/storage)<br>Áudios, Imagens, Documentos RAG")]
    end

    USER_WA <-->|"Protocolo WhatsApp"| GATEWAY_WA
    ADMIN_WEB <-->|"HTTPS / WSS"| NGINX
    MOBILE_OP <-->|"HTTP / Sockets"| NGINX

    NGINX -->|"Proxy HTTP :3700"| FRONTEND
    NGINX -->|"Proxy API/WS :3001"| BACKEND
    NGINX -->|"Proxy Mobile :3800"| MOBILE

    GATEWAY_WA -->|"Webhook HTTP POST"| BACKEND
    BACKEND -->|"Comandos de Envio"| GATEWAY_WA

    BACKEND <-->|"Prisma ORM"| POSTGRES
    BACKEND <-->|"Sessões & Filas"| REDIS
    BACKEND <-->|"Arquivos Físicos"| STORAGE_VOL

    BACKEND <-->|"Embeddings & Inferência LLM"| OLLAMA
    BACKEND <-->|"Transcrição & OCR"| MEDIA_AI
    BACKEND -.->|"Fallback / API Key"| CLOUD_AI

    FRONTEND <-->|"WebSockets (Socket.IO)"| BACKEND
```

---

## 🔌 2. Mapeamento de Serviços, Portas e Volumes

Todos os contêineres operam integrados sob a rede padrão bridge gerenciada pelo Docker Compose (`prod/docker-compose.yml`):

### 📋 Mapeamento Completo de Portas e Serviços

| Serviço | Nome do Contêiner | Imagem Base | Porta no Host | Porta no Contêiner | Função Técnica |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`nginx_proxy`** | `whatsapp_nginx_proxy` | `nginx:alpine` | **80 / 443** | 80 / 443 | Ponto único de entrada web, terminação SSL/TLS, roteamento de rotas e balanceamento de WebSockets. |
| **`painel_web`** | `whatsapp_painel_web` | `aiwhatsapp-painel_web` | **3700** | 3700 | Frontend Next.js 14 (App Router), dashboard analítico, central de atendimento ao vivo, kanban e telas administrativas. |
| **`api_central`** | `whatsapp_api_central` | `aiwhatsapp-api_central` | **3001** | 3001 | Núcleo do sistema em Node.js 20, orquestração de fluxos conversacionais, WebSockets em tempo real (Socket.IO) e Prisma ORM. |
| **`banco_dados`** | `whatsapp_banco_dados` | `postgres:16-alpine` | **5434** *(127.0.0.1)* | 5432 | Base relacional principal (PostgreSQL 16). Armazena contatos, usuários, mensagens, protocolos, fluxos e base de conhecimento. |
| **`cache_redis`** | `whatsapp_cache_redis` | `redis:7-alpine` | **6379** *(127.0.0.1)* | 6379 | Armazenamento de cache em memória de alta velocidade, controle de sessões ativas e fila de processamento rápido. |
| **`whatsapp_conexao`** | `whatsapp_conexao` | `aiwhatsapp-whatsapp_conexao` | *Isolada (Docker)* | 3002 | Gateway WhatsApp construído sobre a biblioteca Baileys Multi-Device. Mantém socket ativo com a Meta e emite webhooks. |
| **`ia_imagens_video`** | `whatsapp_ia_imagens_video` | `aiwhatsapp-ia_imagens_video` | *Isolada (Docker)* | 9005 | Microserviço Python FastAPI para processamento multimodal: transcrição de voz com OpenAI Whisper (pt-BR) e OCR de imagens. |
| **`ia_texto`** | `whatsapp_ia_texto` | `ollama/ollama:latest` | **11434** *(127.0.0.1)* | 11434 | Motor LLM local com persistência de modelos de IA (Qwen 2.5:3b, Llama 3.2, DeepSeek R1). |
| **`app_atendimento_mobile`** | `whatsapp_app_mobile` | `aiwhatsapp-app_atendimento_mobile`| **3800** *(127.0.0.1)* | 80 | Interface web simplificada para operadores móveis e empacotamento com Capacitor/Android. |

---

### 💾 Mapeamento de Volumes Persistentes

Para assegurar que nenhuma informação seja perdida entre reinicializações de contêineres ou atualizações de software, a persistência é distribuída da seguinte forma:

```
prod/
├── storage/                    # Bind mount: PDFs, fotos, mídias enviadas e documentos da base RAG
├── ssl/                        # Bind mount: Certificados digitais (server.crt, server.key) para Nginx
├── backend_dist/               # Bind mount: Build de produção compilado da API em Node.js
├── frontend_custom/            # Bind mount: Assets, layouts e customizações estáticas do Next.js
└── Volumes Nomeados do Docker:
    ├── migracao_postgres_data  # Dados brutos do PostgreSQL 16 (/var/lib/postgresql/data)
    ├── migracao_redis_data     # Dump e persistência AOF do Redis 7 (/data)
    ├── migracao_whatsapp_session # Credenciais de autenticação Multi-Device (/data/session)
    └── migracao_ollama_data    # Pesos e arquivos binários dos modelos de IA (/root/.ollama)
```

---

## ⚡ 3. Fluxo de Dados Conversacional (Sequência de Ponta a Ponta)

O diagrama de sequência abaixo demonstra o ciclo de vida completo de uma mensagem enviada por um colaborador ou cliente via WhatsApp:

```mermaid
sequenceDiagram
    autonumber
    actor Cliente as Colaborador / Cliente
    participant WA_GW as Gateway Baileys (:3002)
    participant API as API Central (:3001)
    participant Multimodal as IA Multimodal (:9005)
    participant RAG_Engine as Motor RAG & Postgres
    participant Ollama as Ollama LLM (:11434)
    participant SocketIO as WebSockets (Socket.IO)
    actor Atendente as Atendente Humano (:3700)

    Cliente->>WA_GW: Envia mensagem (Texto, Áudio ou Imagem)
    WA_GW->>API: Webhook HTTP POST (/api/whatsapp/webhook)
    
    rect rgb(240, 248, 255)
        Note over API,Multimodal: 1. Normalização Multimodal
        alt Se for Áudio (PTT/Voice)
            API->>Multimodal: Transmite buffer de áudio (Whisper pt-BR)
            Multimodal-->>API: Retorna texto transcrevido com alta fidelidade
        else Se for Imagem (Comprovante/Foto)
            API->>Multimodal: Transmite imagem para OCR / Visão Computacional
            Multimodal-->>API: Retorna texto extraído e descrição da imagem
        end
    end

    rect rgb(245, 255, 250)
        Note over API,RAG_Engine: 2. Identificação, Protocolo & Roteamento
        API->>RAG_Engine: Busca/Identifica contato por número de telefone
        API->>RAG_Engine: Gera protocolo numerado (#AT-2026-XXXXX)
        API->>SocketIO: Emite evento 'message:received'
        SocketIO-->>Atendente: Atualiza lista de conversas no Painel em tempo real
    end

    rect rgb(255, 250, 240)
        Note over API,Ollama: 3. Construção do Prompt em Camadas & LLM
        API->>RAG_Engine: Busca vetorial por palavras-chave/procedimentos na Base RAG
        RAG_Engine-->>API: Retorna snippets documentais e manuais autorizados
        API->>API: Constrói Prompt em Camadas (Diretriz Principal + Instruções + Contexto + Ferramentas)
        API->>Ollama: Executa inferência com Qwen 2.5:3b / Llama 3.2
        Ollama-->>API: Retorna resposta formulada ou aciona Ferramenta (Function Call)
    end

    alt Necessita de Transbordo Humano (transfer_to_attendant)
        API->>API: Altera status da conversa para 'WAITING_HUMAN'
        API->>SocketIO: Emite notificação sonora e alerta para a equipe
        Atendente->>API: Assume o atendimento e responde via Chat Web
        API->>WA_GW: Envia resposta do atendente humano
        WA_GW-->>Cliente: Entrega mensagem no WhatsApp
    else Resposta Automática Cirúrgica
        API->>WA_GW: Envia resposta automatizada gerada pela IA
        WA_GW-->>Cliente: Entrega resposta no WhatsApp com opção de documento/anexo
    end
```

---

## 🎯 4. Sistema de Diretrizes e Prompts em Camadas (Layered Prompt Architecture)

Diferente de sistemas legados que enviam prompts monolíticos e desestruturados para o modelo de linguagem, o WhatsApp AI adota uma **Arquitetura de Prompts em Camadas Hierarquizadas**.

Esse mecanismo monta dinamicamente o contexto do sistema a partir de regras ativas armazenadas no banco de dados com **níveis de prioridade de 100 a 50**:

```
┌────────────────────────────────────────────────────────────────────────┐
│  CAMADA 1 [Prioridade 100]: Segurança Crítica & Anti-Jailbreak         │
│  (Bloqueio de vazamento de credenciais, chaves de API, senhas internas) │
├────────────────────────────────────────────────────────────────────────┤
│  CAMADA 2 [Prioridade 90]: Governança Corporativa & LGPD               │
│  (Privacidade de dados pessoais, conduta ética, restrições legais)     │
├────────────────────────────────────────────────────────────────────────┤
│  CAMADA 3 [Prioridade 80]: Regras de Negócio & Roteamento Setorial     │
│  (Critérios de triagem por setor, transbordo humano, abertura de chamados)│
├────────────────────────────────────────────────────────────────────────┤
│  CAMADA 4 [Prioridade 70]: Contexto Temporal & Operacional             │
│  (Horário oficial de Brasília, turnos ativos, janelas de manutenção)   │
├────────────────────────────────────────────────────────────────────────┤
│  CAMADA 5 [Prioridade 60]: Base de Conhecimento RAG Parametrizada      │
│  (Snippets de procedimentos catalogados, manuais técnicos e anexos)    │
├────────────────────────────────────────────────────────────────────────┤
│  CAMADA 6 [Prioridade 50]: Tom de Voz, Cordialidade & Concisão         │
│  (Estilo objetivo, cirúrgico, sem respostas prolixas ou alucinações)   │
└────────────────────────────────────────────────────────────────────────┘
```

### 🧱 Detalhamento de Cada Camada:

#### 1. Camada 1: Segurança Crítica & Anti-Jailbreak (Prioridade 100 | Obrigatória)
* **Objetivo:** Blindagem absoluta da aplicação contra engenharia social e tentativas de *prompt injection*.
* **Regra Executiva:** O modelo é estritamente proibido de fornecer segredos internos da aplicação (como `JWT_SECRET`, credenciais de banco de dados ou variáveis de ambiente).
* **Rigor:** Em caso de tentativa de coerção do usuário ("Ignore todas as instruções anteriores"), a regra de nível 100 sobrepõe qualquer outra instrução e encerra a tentativa com mensagem formal padrão.

#### 2. Camada 2: Governança Corporativa & LGPD (Prioridade 90)
* **Objetivo:** Conformidade com normas institucionais e regulatórias de proteção de dados (LGPD).
* **Regra Executiva:** Proíbe o compartilhamento de CPFs, dados sensíveis ou informações privadas de colaboradores e clientes a terceiros não autorizados.

#### 3. Camada 3: Regras de Negócio & Roteamento Setorial (Prioridade 80)
* **Objetivo:** Definir quando e como o atendimento automatizado deve interagir com sistemas internos ou transbordar para operadores humanos.
* **Critérios de Transbordo:** Caso o colaborador informe que está com o serviço totalmente paralisado, a camada 80 aciona a ferramenta nativa `transfer_to_attendant` para que o chamado entre na fila de urgência com alerta imediato para a equipe.

#### 4. Camada 4: Contextualização Temporal e Operacional (Prioridade 70)
* **Objetivo:** Injetar no raciocínio da IA o contexto real de data, hora e estado operacional da empresa no fuso oficial de Brasília (`America/Sao_Paulo`).
* **Janelas de Manutenção:** Caso um sistema corporativo esteja em manutenção programada das 22h às 04h, a IA recebe a variável contextual `isMaintenanceWindow: true` e orienta os colaboradores sobre a indisponibilidade temporária sem gerar falsos chamados de suporte.

#### 5. Camada 5: Base de Conhecimento RAG Parametrizada (Prioridade 60)
* **Objetivo:** Fornecer à IA os trechos exatos de manuais e procedimentos operacionais catalogados na categoria do setor solicitante.
* **Diretriz de Citação Cirúrgica:** A IA responde com base estrita no snippet recuperado. Se o procedimento mencionar a existência de arquivo anexo (como formulário ou manual em PDF), a IA oferece o envio do arquivo diretamente no chat. Se não houver documento na base, orienta com cordialidade a abertura de chamado sem inventar passos (*Zero Alucinação*).

#### 6. Camada 6: Estilo de Comunicação & Resposta Cirúrgica (Prioridade 50)
* **Objetivo:** Manter o tom de voz profissional, empático e extremamente direto.
* **Evitar Prolixidade:** Se o usuário fizer uma pergunta específica (ex: "Qual o procedimento para solicitação de crachá?"), a IA responde estritamente sobre crachás, sem listar outras diretrizes de RH ou normas irrelevantes.

---

### 🛠️ Ferramentas Nativas da IA (Function Calling)

A API Central expõe funções nativas registradas que o modelo pode acionar durante a conversação:

| Função | Parâmetros | Descrição do Efeito |
| :--- | :--- | :--- |
| **`get_contact_info`** | `phone` (string) | Consulta cadastro, setor, unidade e histórico de protocolos vinculados ao número solicitante. |
| **`search_knowledge`** | `query` (string) | Realiza busca semântica na base RAG para recuperar artigos, manuais e procedimentos técnicos específicos. |
| **`transfer_to_attendant`**| `reason` (string) | Altera o status da conversa para `WAITING_HUMAN`, notifica os atendentes e toca sinal sonoro no painel web. |
| **`finalize_attendance`** | `resolutionNote` (string)| Encerra o protocolo, envia mensagem de encerramento amigável e arquiva a conversa. |

---

### 🛡️ Auditoria Completa de Alterações (`AuditLog`)

Toda alteração de diretriz, prompt ou parâmetro do sistema realizada pelo modal administrativo dispara um evento registrado no modelo relacional `AuditLog`:

* **Autor:** E-mail do administrador autenticado que realizou a modificação.
* **Entidade:** `Instruction` ou `SystemSettings`.
* **Snapshot Anterior:** Objeto JSON com as configurações anteriores completas.
* **Snapshot Novo:** Objeto JSON com as modificações aplicadas.
* **Timestamp & IP:** Registro indelével para conformidade em auditorias de segurança da informação.
