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
        NGINX["Proxy Reverso Nginx<br>HTTP 80 / HTTPS 443<br>whatsapp.suaempresa.local"]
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

## 🚀 Guia Passo a Passo de Instalação (Instalador Web Interativo)

O WhatsApp AI conta com um **Assistente de Instalação Web Interativo** (estilo GLPI / WordPress), proporcionando uma experiência visual guiada com diagnóstico prévio de hardware, seleção intuitiva de IA e execução automatizada em tempo real.

---

### 📋 Passo 1: Pré-Requisitos e Abertura do Docker
Antes de iniciar, certifique-se de que o **Docker Desktop** está aberto e em execução (ícone da baleia verde 🐳 na barra de tarefas do Windows):
```cmd
docker info
```

---

### 🌐 Passo 2: Iniciar o Assistente Web de Instalação
Basta executar com dois cliques o instalador diretamente na raiz do repositório:
```cmd
1_INSTALAR_OU_ATUALIZAR.bat
```
*(Ou se preferir, execute `executores\1_Instaladores_e_Imagens\Instalar_Servidor_WhatsApp_AI.bat`)*
* O script iniciará um servidor web local leve e **abrirá automaticamente seu navegador** em:
  👉 **`http://localhost:5000`**

---

### 🧭 Passo 3: Navegação pelos 5 Passos Visuais no Navegador

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  PASSO 1: DIAGNÓSTICO   ──►  PASSO 2: AMBIENTE   ──►  PASSO 3: BANCO DADOS  │
│  (CPU/RAM/Docker/Tar)       (Prod vs Teste)          (PostgreSQL & Portas)  │
│                                                                             │
│                    PASSO 4: MOTOR DE IA   ──►  PASSO 5: ADMIN & DEPLOY      │
│                    (Ollama/OpenAI/Claude)      (Senha Crítica + Execução)   │
└─────────────────────────────────────────────────────────────────────────────┘
```

1. **🩺 Passo 1 — Diagnóstico de Hardware & Pacote Docker:**
   - O assistente checa automaticamente: CPU mínima, memória RAM livre, status do Docker e presença do pacote de imagens (`imagens_docker.tar` - 778 MB).
   - Caso o pacote de imagens não esteja presente, você pode informar um Token do GitHub para download automático ou baixá-lo via terminal.

2. **⚙️ Passo 2 — Ambiente Alvo & Portas de Rede:**
   - Escolha entre **Produção Corporativa** (Portas padrão 3700 / 3001 / 5434) ou **Homologação / Teste** (Portas isoladas 3705 / 3005 / 5435).
   - O instalador ajusta as portas de frontend, backend e gateway automaticamente.

3. **🐘 Passo 3 — Banco de Dados PostgreSQL:**
   - Define nome do banco (`whatsapp_ai`), usuário e senha mestra do banco com chaves criptográficas geradas automaticamente.

4. **🧠 Passo 4 — Seleção Antecipada do Motor de IA:**
   - Escolha antecipadamente o modelo ideal para seu cenário:
     * **🏠 Ollama Local Autônomo (Recomendado):** Total privacidade, dados nunca saem da rede (Qwen 2.5:3b, Llama 3.2, DeepSeek 1.5b ou Mistral 7b).
     * **🟢 OpenAI:** Modelos `gpt-4o-mini` ou `gpt-4o` com inserção de chave de API (`sk-...`).
     * **🔵 Google Gemini:** Modelos `gemini-1.5-flash` ou `gemini-1.5-pro` com chave de API.
     * **🟣 Anthropic Claude:** Modelos `claude-3-5-haiku` ou `claude-3-5-sonnet` com chave de API.
     * **👤 Apenas Atendimento Humano (Sem Robô):** Desativa a IA globalmente (`BOT_ENABLED=false`) para filas operadas exclusivamente por humanos.

5. **🔑 Passo 5 — Administrador & Execução em 1 Clique:**
   - **Recomendação Crítica de Senha:** O instalador exibe um alerta âmbar em destaque com a senha definida e botão de cópia com 1 clique para você salvar antes de iniciar.
   - Clique em **🚀 Iniciar Instalação Automatizada Agora**.
   - Acompanhe a barra de progresso em tempo real (0% a 100%), checklist visual das etapas e console de logs do Docker.
   - Ao concluir, o navegador redireciona automaticamente para a tela de login oficial!

---

## ⚡ Atalhos Rápidos na Raiz do Repositório

Para máxima agilidade no Windows, os principais comandos estão disponíveis diretamente na pasta raiz do projeto:

| Arquivo `.bat` na Raiz | Ação Executada | Destino |
| :--- | :--- | :--- |
| **`1_INSTALAR_OU_ATUALIZAR.bat`** | Abre o instalador web interativo visual | `http://localhost:5000` |
| **`2_INICIAR_PRODUCAO.bat`** | Sobe os contêineres oficiais de Produção em segundo plano | `http://localhost:3700` |
| **`3_INICIAR_TESTES.bat`** | Sobe o ambiente de Homologação / Teste com isolamento total | `http://localhost:8080` |
| **`4_PUBLICAR_TESTE_EM_PRODUCAO.bat`** | Aplica as novidades de teste em produção com backup automático | `http://localhost:3700` |

---

## 📂 Central de Executores por Pastas (`executores/`)

Todos os scripts operacionais foram organizados em pastas categorizadas por função:

| Categoria | Pasta | Principais Scripts | Função |
| :--- | :--- | :--- | :--- |
| **1. Instalação & Imagens** | `executores\1_Instaladores_e_Imagens\` | `Instalar_Servidor_WhatsApp_AI.bat`<br>`BAIXAR_IMAGENS_DIRETO.bat`<br>`EXPORTAR_PACOTE_NOVO_PC.bat`<br>`REMOVER_TUDO_AIWHATSAPP.bat` | Assistente Web na porta 5000, download e exportação do pacote de 778 MB, e limpeza total do Docker para zerar o ambiente. |
| **2. Banco de Dados** | `executores\2_Banco_de_Dados\` | `RESETAR_SENHA_ADMIN.bat`<br>`ABRIR_BANCO_TESTE.bat`<br>`CRIAR_ADMIN_EMERGENCIAL.bat` | Gerenciador interativo de credenciais de administradores, terminal `psql` direto no banco e criação de admin emergencial. |
| **3. Ambientes & Monitoramento** | `executores\3_Ambientes_e_Monitoramento\` | `STATUS_SISTEMA.bat`<br>`INICIAR_AMBIENTE_TESTE.bat`<br>`PARAR_AMBIENTE_TESTE.bat`<br>`VER_LOGS_TESTE.bat` | Visão em tempo real de Produção vs Teste, inicialização e pausa dos contêineres de teste e acompanhamento de logs. |
| **4. Deploy & Manutenção** | `executores\4_Deploy_e_Manutencao\` | `PUBLICAR_TESTE_EM_PRODUCAO.bat`<br>`CLONAR_PRODUCAO_PARA_TESTE.bat`<br>`RESTAURAR_BACKUP_PRODUCAO.bat` | Publicação segura com backup automático antes do deploy, clonagem de dados reais para teste e restauração de emergência. |
| **5. Rede & Segurança SSL** | `executores\5_Rede_e_Seguranca_SSL\` | `GERAR_CERTIFICADO_SSL.bat`<br>`CONFIGURAR_HTTPS_NGINX.bat` | Geração automatizada de certificados X.509 v3 com SAN para IP e DNS e ativação de HTTPS no proxy Nginx. |

---

## 📦 Higienização para o Git (Repositório Seguro)

Este repositório foi projetado para versionamento seguro:
* **Tamanho total:** ~25 MB (dentro das melhores práticas do GitHub).
* **Bloqueio de grandes arquivos:** Bloqueia automaticamente `.tar` de 800 MB, `.sql`, `.zip` e backups locais via `.gitignore`.
* **Segurança de credenciais:** Arquivos `.env` com senhas reais não são versionados (consulte `.env.exemplo`).
* **Estrutura preservada:** Pastas essenciais de upload contêm `.gitkeep` para manter a integridade ao clonar em novas máquinas.
