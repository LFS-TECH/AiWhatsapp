# 🤖 WhatsApp AI - Plataforma Corporativa de Atendimento Inteligente

<div align="center">

![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Next.js 14](https://img.shields.io/badge/Next.js%2014-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL%2016-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Redis 7](https://img.shields.io/badge/Redis%207-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama%20LLM-000000?style=for-the-badge&logo=ollama&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Zero N8N](https://img.shields.io/badge/Fluxos_Nativos-100%25_Sem_N8N-blueviolet?style=for-the-badge)
![Foco TI](https://img.shields.io/badge/Suporte_TI-RAG_Parametrizado-success?style=for-the-badge)

**Central Corporativa de Atendimento Omnichannel projetada para Suporte de TI e Operações Fabris.**  
*Equipada com Inteligência Artificial Autônoma, Base de Conhecimento RAG Parametrizada, Transcrição Whisper, OCR e Arquitetura Dupla de Ambientes (Produção & Teste Isolados) — **tudo em uma única plataforma, sem necessidade de N8N**.*

</div>

---

## 🎯 Pilares da Plataforma

| Pilar | Descrição Técnica | Benefício Corporativo |
| :--- | :--- | :--- |
| **🛠️ Foco em Suporte de TI** | Triagem imediata por Matrícula, Setor e Unidade com abertura de chamado/protocolo numerado e consulta RAG a manuais técnicos. | Resolução de incidentes recorrentes (VPN, AD, SAP) no primeiro contato sem sobrecarregar a equipe técnica. |
| **⚡ 100% Sem N8N** | Motor de fluxos visual e orquestrador de mensagens executados nativamente em Node.js com WebSockets e PostgreSQL. | Sem dependência de plataformas no-code externas, sem lentidão de webhooks e menor consumo de recursos no servidor. |
| **📚 RAG Parametrizado** | Ingestão e vetorização de documentos internos (PDFs, DOCX, Manuais de Procedimento Operacional). | A IA responde estritamente conforme as diretrizes da empresa, eliminando alucinações. |
| **🔄 Duplo Provedor WhatsApp** | Suporte unificado tanto para **Baileys (Multi-Device via QR Code)** quanto para **Meta Cloud API Oficial**. | Flexibilidade total: do chip operacional da fábrica à linha oficial com selo corporativo verificado. |
| **🛡️ Isolamento Prod & Teste** | Ambientes de produção (portas 80/443) e teste (porta 8080) totalmente desacoplados no mesmo host. | Evolução contínua e testes seguros com script de deploy em 1 clique (`PUBLICAR_TESTE_EM_PRODUCAO.bat`). |

---

## 🎬 Animações Reais do Sistema em Operação

<div align="center">

### 1. Sidebar Retrátil Fluida (Next.js 14)
Transição animada com persistência de estado no navegador, adaptando ícones e títulos sem quebrar o grid de atendimento.
<br><br>
<img src="docs/gifs/animacao_sidebar.gif" alt="Animação da Sidebar Retrátil" width="95%" />

<br><br>

### 2. Alternância Dinâmica de Temas (Dark Mode & Light Mode)
Suporte nativo a temas Escuro e Claro com alto contraste, paleta consistente e transições imediatas.
<br><br>
<img src="docs/gifs/animacao_troca_tema.gif" alt="Animação de Troca de Tema" width="95%" />

<br><br>

### 3. Atendimento de Suporte de TI com IA & RAG
Triagem de colaboradores por matrícula, protocolo automatizado, histórico em tempo real e consulta vetorial aos manuais técnicos.
<br><br>
<img src="docs/gifs/animacao_chat_suporte.gif" alt="Animação do Atendimento e Chat de TI" width="95%" />

</div>

---

## 📸 Galeria de Telas Oficiais (Tema Escuro & Tema Claro)

### 1. Central de Atendimento & Conversas em Tempo Real
Interface moderna com WebSockets, fila de espera, transbordo inteligente, transcrição Whisper e identificação de colaboradores.

| Modo Escuro (Dark) | Modo Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/01_dashboard_conversas_dark.png" alt="Conversas Dark" width="100%" /> | <img src="docs/screenshots/01_dashboard_conversas_light.png" alt="Conversas Light" width="100%" /> |

---

### 2. Motor Visual de Fluxos & Automação de IA (100% Sem N8N)
Árvores de decisão e regras de negócio integradas nativamente na aplicação, sem dependência de ferramentas externas como N8N ou Typebot.

| Modo Escuro (Dark) | Modo Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/02_motor_fluxos_ia_dark.png" alt="Fluxos Dark" width="100%" /> | <img src="docs/screenshots/02_motor_fluxos_ia_light.png" alt="Fluxos Light" width="100%" /> |

---

### 3. Gestão de Protocolos & Histórico de Chamados de TI
Rastreabilidade de incidentes com geração de protocolos únicos (`#TI-2026-XXXXX`), associação de matrículas e registro de encerramento.

| Modo Escuro (Dark) | Modo Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/03_protocolos_chamados_dark.png" alt="Protocolos Dark" width="100%" /> | <img src="docs/screenshots/03_protocolos_chamados_light.png" alt="Protocolos Light" width="100%" /> |

---

### 4. Base de Conhecimento RAG de TI (Parametrizada por Categoria)
Alimentação da IA com manuais operacionais (VPN Fortinet, Active Directory, TOTVS Protheus, Impressoras Zebra e GLPI) para respostas precisas.

| Modo Escuro (Dark) | Modo Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/04_base_conhecimento_rag_dark.png" alt="RAG Dark" width="100%" /> | <img src="docs/screenshots/04_base_conhecimento_rag_light.png" alt="RAG Light" width="100%" /> |

---

### 5. Configurações Administrativas do Sistema
Personalização visual da empresa, tempos de inatividade, inteligência multimodal e seleção do conector WhatsApp (Baileys vs Meta Cloud API).

| Modo Escuro (Dark) | Modo Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/05_configuracoes_gerais_dark.png" alt="Configurações Dark" width="100%" /> | <img src="docs/screenshots/05_configuracoes_gerais_light.png" alt="Configurações Light" width="100%" /> |

---

### 6. Auditoria de Segurança & Logs Operacionais
Trilha de auditoria completa com registro de acessos, alterações de permissão e histórico de eventos administrativos.

| Modo Escuro (Dark) | Modo Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/06_auditoria_seguranca_dark.png" alt="Auditoria Dark" width="100%" /> | <img src="docs/screenshots/06_auditoria_seguranca_light.png" alt="Auditoria Light" width="100%" /> |

---

## 🏛️ 1. Arquitetura Geral do Sistema (Microserviços)

O sistema opera sobre contêineres Docker orquestrados, com separação estrita de responsabilidades:

```mermaid
flowchart TB
    subgraph CLIENTES["👥 Canais de Entrada"]
        WHATSAPP["📱 Usuário via WhatsApp"]
        OPERADOR["💻 Operador no Painel Web"]
    end

    subgraph PROXY["🛡️ Gateway & Roteamento (Nginx)"]
        NGINX["Proxy Reverso Nginx<br>HTTP 80 / HTTPS 443<br>aiwatsapp.tocantins.ind.br"]
    end

    subgraph CORE["⚙️ Núcleo da Aplicação"]
        GATEWAY["Conector WhatsApp<br>(Baileys Multi-Device :3002)"]
        API["API Central & WebSockets<br>(Node.js / Express :3001)"]
        FRONT["Painel Web Dashboard<br>(Next.js 14 :3700)"]
    end

    subgraph AI_SERVICES["🧠 Motores de Inteligência Artificial"]
        OLLAMA["IA de Texto Local<br>(Ollama LLM Qwen 2.5 :11434)"]
        MEDIA_AI["IA Multimodal<br>(Whisper Áudio + OCR :9005)"]
    end

    subgraph DATA["🗄️ Camada de Persistência & Cache"]
        POSTGRES[("PostgreSQL 16 Relacional<br>(Base: whatsapp_ai :5434)")]
        REDIS[("Redis 7 em Memória<br>(Sessões & Filas :6379)")]
        STORAGE[("Storage Local<br>(Documentos, Mídias & Áudios)")]
    end

    WHATSAPP <--> GATEWAY
    OPERADOR <--> NGINX
    NGINX --> FRONT
    NGINX --> API

    GATEWAY <--> API
    API <--> POSTGRES
    API <--> REDIS
    API <--> STORAGE

    API <--> OLLAMA
    API <--> MEDIA_AI
```

---

## 🔀 2. Isolamento Duplo: Produção vs Teste

Para garantir que novos recursos e tabelas possam ser testados à vontade sem impactar o atendimento de clientes reais, a infraestrutura conta com **duas pilhas 100% isoladas**:

```mermaid
flowchart LR
    subgraph STACK_PROD["🔴 AMBIENTE DE PRODUÇÃO (Oficial)"]
        direction TB
        P_DIR["Pasta: ./prod/"]
        P_NGINX["Nginx: Porta 80 / 443 (HTTPS)"]
        P_APP["Backend: 3001 | Frontend: 3700"]
        P_DB[("PostgreSQL: Porta 5434<br>Base: whatsapp_ai")]
        P_VOL["Volume: whatsapp_prod_postgres_data"]
    end

    subgraph STACK_TESTE["🟡 AMBIENTE DE TESTES (Homologação)"]
        direction TB
        T_DIR["Pasta: ./teste/"]
        T_NGINX["Nginx: Porta 8080 (HTTP)"]
        T_APP["Backend: 3005 | Frontend: 3705"]
        T_DB[("PostgreSQL: Porta 5435<br>Base: whatsapp_ai_teste")]
        T_VOL["Volume: whatsapp_teste_postgres_data"]
    end

    CLONE["CLONAR_PRODUCAO_PARA_TESTE.bat"] -. "Copia snapshot seguro de dados" .-> STACK_TESTE
    DEPLOY["PUBLICAR_TESTE_EM_PRODUCAO.bat"] == "1 Clique: Backup + Migrações + Deploy" ==> STACK_PROD
```

| Serviço | Produção (`./prod/`) | Teste (`./teste/`) | Função |
| :--- | :--- | :--- | :--- |
| **Ponto de Entrada** | `Portas 80 / 443` | **`Porta 8080`** (`http://localhost:8080`) | Proxy Nginx |
| **Painel Web** | `Porta 3700` | **`Porta 3705`** (`http://localhost:3705`) | Next.js 14 |
| **API Backend** | `Porta 3001` | **`Porta 3005`** (`http://localhost:3005`) | Express / WebSockets |
| **PostgreSQL 16** | `Porta 5434` (`whatsapp_ai`) | **`Porta 5435`** (`whatsapp_ai_teste`) | Banco Relacional |
| **Redis 7** | `Porta 6379` | **`Porta 6380`** | Cache & Filas |
| **WhatsApp Conexão** | `whatsapp_conexao:3002` | `whatsapp_teste_conexao:3002` | Gateway Baileys |

---

## ⚡ 3. Ciclo de Vida da Atualização Segura (Deploy de 1 Clique)

O script `PUBLICAR_TESTE_EM_PRODUCAO.bat` automatiza o deploy completo em 5 etapas com backup preventivo e zero risco de quebra de banco:

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrador
    participant Script as Script 1-Clique (Deploy)
    participant DB_Prod as PostgreSQL Produção
    participant Files as Arquivos (prod/)
    participant Docker as Docker Compose

    Admin->>Script: Executa PUBLICAR_TESTE_EM_PRODUCAO.bat
    Script->>DB_Prod: 1. Gera Backup Preventivo (.sql com TIMESTAMP)
    DB_Prod-->>Script: Backup validado em backups_seguranca/
    Script->>Files: 2. Copia códigos compilados e schemas (teste/ -> prod/)
    Script->>DB_Prod: 3. Executa Prisma Migrate / DB Push (Cria novas tabelas/colunas)
    Note over DB_Prod: Preserva 100% dos dados reais de clientes e conversas
    Script->>Docker: 4. Executa docker compose up -d --remove-orphans
    Note over Docker: Sobe novos contêineres e recarrega os alterados sem reiniciar o banco
    Script->>Docker: 5. Executa Healthcheck (HTTP 200 OK)
    Script-->>Admin: Relatório visual: Atualização Concluída com Sucesso!
```

---

## 🧠 4. Fluxo de Roteamento Inteligente da IA

```mermaid
flowchart TD
    START(["Mensagem Recebida via WhatsApp"]) --> CHECK_CONTATO{"Contato Identificado?"}
    
    CHECK_CONTATO -- "Não" --> COLETAR["Solicita Matrícula / Nome"]
    COLETAR --> SAVE_CONTACT["Registra Contato na Base"]
    SAVE_CONTACT --> FLOW_START
    
    CHECK_CONTATO -- "Sim" --> FLOW_START["Início do Atendimento"]
    
    FLOW_START --> TICKET["Gera Protocolo de Atendimento"]
    TICKET --> MEDIA_CHECK{"Possui Áudio ou Imagem?"}
    
    MEDIA_CHECK -- "Áudio" --> WHISPER["Whisper: Transcreve para Texto pt-BR"]
    MEDIA_CHECK -- "Imagem" --> OCR["OCR: Extrai texto / lê comprovante"]
    MEDIA_CHECK -- "Texto" --> ANALISE_IA
    
    WHISPER --> ANALISE_IA["Ollama LLM: Análise Semântica de Intenção"]
    OCR --> ANALISE_IA
    
    ANALISE_IA --> RAG_CHECK{"Dúvida sobre Política/Manual?"}
    RAG_CHECK -- "Sim" --> QUERY_RAG["Consulta Base de Conhecimento RAG"]
    QUERY_RAG --> RESPOSTA_AUTO["Responde com citação dos documentos"]
    
    RAG_CHECK -- "Não" --> TRANSBORDO{"Requer Intervenção Humana?"}
    TRANSBORDO -- "Sim" --> QUEUE["Transfere para Fila do Setor (TI, RH, etc.)"]
    QUEUE --> HUMANO["Notifica Atendentes Online"]
    
    TRANSBORDO -- "Não" --> FLOW_ENGINE["Executa Nós do Motor de Fluxos"]
    FLOW_ENGINE --> RESPOSTA_AUTO
    
    RESPOSTA_AUTO --> FINALIZAR{"Cliente Satisfeito?"}
    FINALIZAR -- "Sim" --> CLOSE["Encerra Protocolo e Arquiva"]
    FINALIZAR -- "Não" --> HUMANO
```

---

## 🗄️ 5. Modelo de Dados Principal (ERD Simplificado)

```mermaid
erDiagram
    User ||--o{ Conversation : atende
    User ||--o{ Message : envia
    Contact ||--o{ Conversation : participa
    Conversation ||--o{ Message : contem
    Conversation ||--o{ Ticket : gera
    Conversation ||--o{ Protocol : registra
    Flow ||--o{ FlowNode : contem
    KnowledgeCategory ||--o{ KnowledgeDocument : categoriza

    User {
        string id PK
        string email UK
        string passwordHash
        string name
        string role "ADMIN / ATTENDANT"
        string presenceStatus "ONLINE / BUSY / OFFLINE"
    }

    Contact {
        string id PK
        string phone UK
        string name
        string matricula
        string department
        string unit
        boolean isEmployee
    }

    Conversation {
        string id PK
        string contactId FK
        string userId FK
        string status "AI_ACTIVE / WAITING_HUMAN / RESOLVED"
        string mode "AI_AUTOMATIC / AI_COPILOT / MANUAL"
    }

    Message {
        string id PK
        string conversationId FK
        string content
        string type "TEXT / AUDIO / IMAGE / DOCUMENT"
        string senderType "USER / AI / ATTENDANT"
    }

    Protocol {
        string id PK
        string number UK
        string conversationId FK
        string status
    }
```

---

---

## 💻 Requisitos do Sistema & Pré-Requisitos

Antes de iniciar a instalação, certifique-se de que o servidor ou computador atende aos requisitos mínimos abaixo:

### ⚙️ 1. Pré-Requisitos de Software Obrigatórios
* **Docker Desktop** (ou Docker Engine no Linux) instalado e em execução (ícone da baleia verde 🐳).
* **WSL2** (Windows Subsystem for Linux 2) habilitado caso esteja no Windows 10/11 ou Windows Server 2022.
* Conexão com a internet na primeira inicialização (para download automático das imagens e modelos).

### 🖥️ 2. Requisitos Mínimos & Recomendados de Hardware

| Recurso | Requisito Mínimo (Modo Leve / Nuvem) | Requisito Recomendado (IA Local Qwen/Llava) |
| :--- | :--- | :--- |
| **Processador (CPU)** | 4 Cores (Intel Core i5 / AMD Ryzen 5 / vCPU) | 8 Cores ou superior (com suporte AVX2) |
| **Memória RAM** | **8 GB RAM** (com IA na nuvem ou modelo compacto) | **16 GB a 32 GB RAM** (para Ollama LLM + Whisper local) |
| **Armazenamento Livre**| **20 GB livres** em SSD | **50 GB a 100 GB livres** em SSD (Modelos + Logs + Mídias) |
| **Placa de Vídeo (GPU)**| Opcional (execução 100% suportada em CPU) | NVIDIA com 6GB+ VRAM (CUDA para aceleração de IA) |

> 💡 **Nota sobre Armazenamento:** O sistema armazena históricos de mensagens, áudios do WhatsApp transcrevidos via Whisper, fotos enviadas para OCR e bases de documentos do RAG. Recomenda-se manter pelo menos 30 GB de espaço livre em disco SSD de alta velocidade.

---

## 🧠 Escolha e Configuração do Motor de IA

O sistema possui uma camada agnóstica de IA que permite alternar o motor conforme a infraestrutura da empresa:

| Modalidade de IA | Modelo Indicado | Consumo de RAM | Cenário Ideal |
| :--- | :--- | :--- | :--- |
| **🏠 IA Local Autônoma (Ollama)** | `Qwen 2.5:3b` / `Llama 3.2` | ~4 GB a 8 GB | **Privacidade Total:** 100% offline, dados nunca saem do servidor da empresa. |
| **👁️ Visão & OCR Local** | `LLaVA 7b` / OCR Nativo | ~6 GB a 8 GB | Leitura de fotos de crachás, comprovantes de ponto e etiquetas de TI. |
| **🎙️ Transcrição de Áudio** | `Whisper Small pt-BR` | ~2 GB | Transcreve mensagens de voz do colaborador instantaneamente. |
| **☁️ IA em Nuvem (API Externa)** | `OpenAI GPT-4o-mini` / `Gemini 1.5 Flash` | Quase zero | Máquinas modestas com alta demanda de consultas simultâneas. |

---

## 🚀 Guia Passo a Passo de Instalação (Zero ao Deploy)

### 🎬 Vídeo Resumo do Funcionamento
<div align="center">
<img src="docs/gifs/animacao_chat_suporte.gif" alt="Funcionamento em Tempo Real" width="95%" />
</div>

<br>

### Passo 1: Verificar se o Docker está em Execução
Abra o Docker Desktop e garanta que o serviço está rodando:
```cmd
docker info
```
Se o comando retornar os dados do Docker, o sistema está pronto para ser instalado.

### Passo 2: Executar o Inicializador Automatizado
Dê dois cliques no arquivo:
```text
Instalar_Servidor_WhatsApp_AI.bat
```
Ou abra o terminal e execute:
```cmd
.\Instalar_Servidor_WhatsApp_AI.bat
```

### Passo 3: Download Automático das Imagens pelo Terminal
Se for a primeira vez no computador, o instalador detectará que as imagens personalizadas (778 MB) não existem localmente e apresentará:
```text
=====================================================================
  PACOTE DE IMAGENS PRÉ-COMPILADAS NECESSÁRIO (778 MB)
=====================================================================
Escolha como deseja obter as imagens:
  [1] Baixar diretamente pelo terminal agora (Recomendado - 100% Automático)
  [2] Abrir GitHub Releases no navegador para baixar manualmente
  [3] Usar arquivo 'imagens_docker.tar' copiado via Pendrive / Rede Local
```
* Basta pressionar **ENTER** (`[1]`): o download é realizado com velocidade máxima, barra de progresso em tempo real e tempo estimado.
* Ao finalizar, o instalador já carrega as imagens no Docker automaticamente.

### Passo 4: Escolha do Ambiente & Banco de Dados
O assistente fará perguntas simples:
1. **Ambiente:** Escolha `[1] PRODUÇÃO` (porta 80/443) ou `[2] TESTE` (porta 8080).
2. **PostgreSQL:** Informe usuário e senha do banco (ou pressione ENTER para aceitar os padrões recomendados).
3. **Administrador:** Informe seu nome, e-mail de login corporativo e senha de acesso.

### Passo 5: Inicialização e Login Imediato
O instalador gera as chaves de segurança criptográficas, sobe os contêineres, cria as tabelas do banco e inicializa a interface web:
* 🌐 **Painel de Atendimento Web:** `http://localhost:3700` (ou `http://localhost:8080`)
* 🔌 **API Central do Sistema:** `http://localhost:3001`
* 📱 **WhatsApp Conexão:** Acesse a tela para escanear o QR Code ou cadastrar a Meta Cloud API oficial!

### 2. Operação no Dia a Dia

| Ação | Como Executar |
| :--- | :--- |
| **Baixar Imagens Docker (Terminal)** | Dois cliques em `BAIXAR_IMAGENS_DIRETO.bat` (Baixa 778 MB direto com progresso) |
| **Subir Base de Teste** | Dois cliques em `INICIAR_AMBIENTE_TESTE.bat` (Acesse: `http://localhost:8080`) |
| **Clonar Produção para Teste** | Dois cliques em `CLONAR_PRODUCAO_PARA_TESTE.bat` (Copia dados frescos de prod) |
| **Publicar Teste em Produção** | Dois cliques em `PUBLICAR_TESTE_EM_PRODUCAO.bat` (Deploy com backup preventivo) |
| **Pausar Teste (Liberar RAM)** | Dois cliques em `PARAR_AMBIENTE_TESTE.bat` |
| **Ver Status dos Ambientes** | Dois cliques em `STATUS_SISTEMA.bat` |
| **Acessar Banco de Teste** | Dois cliques em `ABRIR_BANCO_TESTE.bat` (Conexão direta na porta 5435) |
| **Restaurar Backup** | Dois cliques em `RESTAURAR_BACKUP_PRODUCAO.bat` |

---

## 📦 Higienização para o Git (Repositório Seguro)

Este repositório foi projetado para versionamento seguro:
* **Tamanho total:** ~25 MB (dentro das melhores práticas do GitHub).
* **Bloqueio de grandes arquivos:** Bloqueia automaticamente `.tar` de 800 MB, `.sql`, `.zip` e backups locais via `.gitignore`.
* **Segurança de credenciais:** Arquivos `.env` com senhas reais não são versionados (consulte `.env.exemplo`).
* **Estrutura preservada:** Pastas essenciais de upload contêm `.gitkeep` para manter a integridade ao clonar em novas máquinas.
