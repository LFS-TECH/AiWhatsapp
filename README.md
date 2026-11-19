# 🤖 WhatsApp AI - Central Corporativa de Atendimento Inteligente & IA Omnichannel

<div align="center">

![Versão](https://img.shields.io/badge/Versão-1.1.0-007ACC?style=for-the-badge)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Node 20](https://img.shields.io/badge/Node.js%2020-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Next.js 14](https://img.shields.io/badge/Next.js%2014-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL%2016-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Redis 7](https://img.shields.io/badge/Redis%207-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama%20LLM-000000?style=for-the-badge&logo=ollama&logoColor=white)
![Whisper](https://img.shields.io/badge/Whisper%20AI-FF6F00?style=for-the-badge&logo=openai&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![MIT License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

<br>

**Plataforma Corporativa Unificada de Atendimento Omnichannel, Helpdesk Operacional e Inteligência Artificial Autônoma.**  
*Combina IA Local On-Premises (Zero Egress / Privacidade Total), Atendimento Humano Multiatendente, Motor Visual de Fluxos Nativo (100% sem dependência de ferramentas externas como N8N ou Typebot) e Base de Conhecimento RAG com Diretrizes e Prompts em Camadas.*

</div>

---

## 🏛️ Apresentação Executiva do WhatsApp AI

O **WhatsApp AI** é uma solução corporativa completa de atendimento e automação para organizações que exigem alta disponibilidade, segurança de dados e controle operacional absoluto.

Desenvolvido sobre uma arquitetura moderna de microsserviços conteinerizados, o sistema unifica em uma única stack de produção (**`prod\`**):
1. **Atendimento Humano em Tempo Real:** Dashboard moderno com WebSockets, fila de espera inteligente, transbordo dinâmico e chat multiatendente.
2. **Inteligência Artificial Local e Autônoma:** Modelos de última geração executados 100% dentro da infraestrutura do cliente via Ollama (Qwen 2.5:3b, Llama 3.2, DeepSeek R1), garantindo conformidade com a LGPD e sigilo de informações estratégicas.
3. **Motor Visual de Fluxos Conversacionais:** Árvores de decisão e automações interativas executadas diretamente pelo motor Node.js nativo, sem necessidade de ferramentas externas ou webhooks lentos.
4. **Base de Conhecimento RAG Parametrizada:** Ingestão e vetorização de documentos, manuais operacionais e políticas internas para respostas cirúrgicas sem alucinação.
5. **Diretrizes e Prompts em Camadas:** Sistema hierárquico de prioridades (100 a 50) com modal de edição visual, validação em tempo real e auditoria completa de alterações.
6. **IA Multimodal Integrada:** Transcrição instantânea de mensagens de áudio via Whisper (pt-BR) e reconhecimento de imagens/documentos via OCR e Visão Computacional.

---

## 🏗️ Diagrama de Arquitetura do Sistema (`prod/`)

O ecossistema opera de forma unificada e centralizada diretamente na base oficial de produção (`prod/`), orquestrando 9 microsserviços integrados:

```mermaid
flowchart TD
    subgraph CLIENTES["👥 Canais de Acesso & Mensageria"]
        USER_WA["📱 Usuário via WhatsApp<br>(Mensagens de Texto, Áudios PTT e Imagens)"]
        ADMIN_WEB["💻 Administradores & Atendentes<br>(Navegador Web / Dashboard Operacional)"]
        MOBILE_OP["📱 Operador em Campo<br>(App Mobile Capacitor :3800)"]
    end

    subgraph PROXY_LAYER["🛡️ Camada de Borda & Roteamento"]
        NGINX["Proxy Reverso Nginx<br>(whatsapp_nginx_proxy)<br>Portas: 80 (HTTP) / 443 (HTTPS / WSS)"]
    end

    subgraph CORE_LAYER["⚙️ Camada de Aplicação & Negócio"]
        FRONT["Painel Web Dashboard<br>(whatsapp_painel_web)<br>Next.js 14 / TailwindCSS :3700"]
        API["API Central & Orquestrador<br>(whatsapp_api_central)<br>Node.js 20 / Express / Prisma :3001"]
        WA_GW["Gateway WhatsApp<br>(whatsapp_conexao)<br>Baileys Multi-Device :3002"]
        MOBILE["App Atendimento Mobile<br>(whatsapp_app_mobile)<br>Capacitor Web :3800"]
    end

    subgraph AI_LAYER["🧠 Camada de Inteligência Artificial"]
        OLLAMA["IA de Texto Local LLM<br>(whatsapp_ia_texto)<br>Ollama: Qwen 2.5 / Llama 3.2 :11434"]
        MEDIA_AI["IA Multimodal de Áudio & Visão<br>(whatsapp_ia_imagens_video)<br>Whisper pt-BR + OCR :9005"]
        CLOUD_AI["Provedores Cloud Opcionais<br>(Google Gemini / OpenAI / Anthropic)<br>HTTPS Externa"]
    end

    subgraph DATA_LAYER["🗄️ Camada de Persistência & Cache"]
        POSTGRES[("PostgreSQL 16 Relacional<br>(whatsapp_banco_dados)<br>Porta: 5434 (Host) / 5432 (Int)")]
        REDIS[("Redis 7 em Memória<br>(whatsapp_cache_redis)<br>Sessões & Filas :6379")]
        STORAGE[("Storage Local Persistente<br>(./prod/storage)<br>Documentos, PDFs & Mídias")]
    end

    USER_WA <-->|"Conexão Socket Multi-Device"| WA_GW
    ADMIN_WEB <-->|"HTTPS / WSS Seguro"| NGINX
    MOBILE_OP <-->|"HTTP / WebSockets"| NGINX

    NGINX -->|"Proxy HTTP :3700"| FRONT
    NGINX -->|"Proxy API/WS :3001"| API
    NGINX -->|"Proxy Mobile :3800"| MOBILE

    WA_GW -->|"Webhook HTTP POST"| API
    API -->|"Comandos de Envio"| WA_GW

    API <-->|"Prisma ORM"| POSTGRES
    API <-->|"Cache & Filas Rápidas"| REDIS
    API <-->|"Armazenamento Local"| STORAGE

    API <-->|"Inferência de Texto & RAG"| OLLAMA
    API <-->|"Transcrição de Voz & OCR"| MEDIA_AI
    API -.->|"Fallback / API Key"| CLOUD_AI

    FRONT <-->|"WebSockets em Tempo Real (Socket.IO)"| API
```

---

## 🚀 Instalação Facilitada em 1 Clique (Assistente Web com IA Local Autônoma)

O WhatsApp AI conta com um **Assistente de Instalação Web Interativo** (estilo instalador guiado moderno), executável diretamente no Windows através de um único comando:

```cmd
1_INSTALAR_OU_ATUALIZAR.bat
```
*(Ou execute `executores\1_Instaladores_e_Imagens\Instalar_Servidor_WhatsApp_AI.bat`)*

O script inicializa um servidor HTTP local leve e abre automaticamente o navegador em:  
👉 **`http://localhost:5000`**

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  PASSO 1: DIAGNÓSTICO   ──►  PASSO 2: AMBIENTE   ──►  PASSO 3: BANCO DADOS  │
│  (CPU/RAM/Docker/Tar)       (Portas & Serviços)      (PostgreSQL & Cache)   │
│                                                                             │
│                    PASSO 4: MOTOR DE IA   ──►  PASSO 5: ADMIN & DEPLOY      │
│                    (Ollama/OpenAI/Claude)      (Senha Crítica + Execução)   │
│                                                                             │
│                    CONCLUÍDO: REDIRECIONA PARA http://localhost:3700         │
└─────────────────────────────────────────────────────────────────────────────┘
```

<div align="center">
  <img src="docs/screenshots/00_instalador_web_facilitado.png" alt="Assistente Web de Instalação com IA Autônoma" width="92%" />
</div>

### Principais Recursos do Instalador Web:
* **🩺 Diagnóstico em Tempo Real de Hardware:** Verifica núcleos de CPU, disponibilidade de memória RAM física e espaço livre em disco SSD antes de iniciar.
* **🐳 Validação Ativa do Docker Daemon:** Confirma a conexão com o motor do Docker Desktop e o funcionamento correto do WSL2 no Windows.
* **🧠 Download e Pré-Configuração Autônoma da IA Local:**
  * O instalador permite selecionar previamente o modelo desejado (**Qwen 2.5:3b**, **Llama 3.2:3b**, **DeepSeek R1**).
  * O assistente agenda e monitora o download do modelo localmente no contêiner `whatsapp_ia_texto`, garantindo que o sistema suba pronto para responder sem intervenção manual.
* **🐘 Configuração Idempotente do Banco de Dados:** Gera credenciais seguras, cria roles no PostgreSQL 16 e executa `npx prisma db push` para aplicar o schema relacional sem risco de conflito.
* **🔑 Administrador Seguro com Aviso Visual:** Exibe a senha mestra configurada em uma caixa de destaque com botão de cópia de 1 clique.
* **🌱 Instalação do Fluxo de Boas-Vindas:** Instala automaticamente o Fluxo Oficial de Apresentação (5 nós interativos com base de conhecimento e transbordo humano) com Prioridade 1.

---

## 🎬 Animações da Plataforma em Operação

<div align="center">

### 1. Sidebar Retrátil Fluida (Next.js 14)
*Navegação ágil com persistência de estado no navegador e adaptação dinâmica de componentes.*
<br><br>
<img src="docs/gifs/animacao_sidebar.gif" alt="Animação da Sidebar Retrátil" width="92%" />

<br><br>

### 2. Alternância Dinâmica de Temas (Dark Mode & Light Mode)
*Suporte nativo a paleta escura de alto contraste e tema claro com transição imediata.*
<br><br>
<img src="docs/gifs/animacao_troca_tema.gif" alt="Animação de Troca de Tema" width="92%" />

<br><br>

### 3. Atendimento com IA Local, RAG e Transbordo Humano
*Triagem imediata, geração de protocolos, consulta à base documental e histórico de mensagens em tempo real.*
<br><br>
<img src="docs/gifs/animacao_chat_suporte.gif" alt="Animação do Atendimento com IA" width="92%" />

</div>

---

## 📸 Galeria de Recursos e Telas Oficiais

### 1. Central de Atendimento & Chat ao Vivo em Tempo Real
Interface moderna de alta produtividade com WebSockets, listagem de conversas ativas, identificação de contato, reprodução de áudios com transcrição Whisper e transbordo com 1 clique para operadores.

| Tema Escuro (Dark) | Tema Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/01_dashboard_conversas_dark.png" alt="Dashboard Dark" width="100%" /> | <img src="docs/screenshots/01_dashboard_conversas_light.png" alt="Dashboard Light" width="100%" /> |

---

### 2. Motor Visual de Fluxos & Automação de IA (100% Sem N8N)
Criação e edição visual de árvores de decisão, nós de mensagem interativa, nós de captura de dados, consultas automatizadas e transbordo inteligente, integrados nativamente no backend.

| Tema Escuro (Dark) | Tema Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/02_motor_fluxos_ia_dark.png" alt="Motor de Fluxos Dark" width="100%" /> | <img src="docs/screenshots/02_motor_fluxos_ia_light.png" alt="Motor de Fluxos Light" width="100%" /> |

---

### 3. Gestão de Protocolos & Histórico de Chamados
Rastreabilidade ponta a ponta com numeração padronizada de protocolos (`#AT-2026-XXXXX`), status de resolução, tempos de atendimento e vínculo direto com o histórico de mensagens.

| Tema Escuro (Dark) | Tema Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/03_protocolos_chamados_dark.png" alt="Protocolos Dark" width="100%" /> | <img src="docs/screenshots/03_protocolos_chamados_light.png" alt="Protocolos Light" width="100%" /> |

---

### 4. Base de Conhecimento RAG Parametrizada por Categoria
Ingestão de procedimentos operacionais, manuais técnicos e políticas organizacionais categorizadas. A IA consulta vetorialmente os documentos para responder com precisão e oferece o envio dos arquivos anexos em PDF/DOCX diretamente no WhatsApp.

| Tema Escuro (Dark) | Tema Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/04_base_conhecimento_rag_dark.png" alt="RAG Dark" width="100%" /> | <img src="docs/screenshots/04_base_conhecimento_rag_light.png" alt="RAG Light" width="100%" /> |

---

### 5. Painel de Configurações Gerais & Parâmetros do Sistema
Personalização completa dos parâmetros operacionais: conexão do WhatsApp e provedores (Baileys / Meta Cloud), regras de inteligência artificial e LLM local, políticas de inatividade e encerramento automático, janelas de expediente e horários de suporte com alternância dinâmica entre tema claro e escuro.

| Tema Escuro (Dark) | Tema Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/05_configuracoes_gerais_dark.png" alt="Configurações Dark" width="100%" /> | <img src="docs/screenshots/05_configuracoes_gerais_light.png" alt="Configurações Light" width="100%" /> |

---

### 6. Auditoria de Segurança & Logs Operacionais
Trilha de auditoria indelével (*AuditLog*) registrando todas as ações administrativas, alterações de permissão, atualizações de diretrizes de IA e acessos ao sistema com snapshots comparativos (Antes vs Depois).

| Tema Escuro (Dark) | Tema Claro (Light) |
| :---: | :---: |
| <img src="docs/screenshots/06_auditoria_seguranca_dark.png" alt="Auditoria Dark" width="100%" /> | <img src="docs/screenshots/06_auditoria_seguranca_light.png" alt="Auditoria Light" width="100%" /> |

---

### 7. Gerenciador de Prompts & Instruções em Camadas
* Configuração granular de diretrizes ordenadas por precedência (Prioridades de 100 a 50).
* Inspeção em tempo real com modal interativo do **Prompt Compilado em Camadas**, garantindo zero alucinação e total conformidade.

| Gerenciador de Diretrizes & Prompts | Modal de Inspeção do Prompt Compilado |
| :---: | :---: |
| <img src="docs/screenshots/07_gerenciador_prompts.png" alt="Gerenciador de Prompts" width="100%" /> | <img src="docs/screenshots/07_prompts_modal_compilado.png" alt="Prompt Montado em Camadas" width="100%" /> |

---

### 8. Motor de Fluxos: Automação Visual, Canvas Interativo & Fluxo Oficial de Boas-Vindas
* **Editor Visual em Canvas (Sem dependência de N8N ou Typebot):** Criação e edição intuitiva de fluxos de atendimento com nós de Mensagem, Menus Interativos com Botões, Validação de Dados, Perguntas Inteligentes, Consulta à Base de Conhecimento RAG e Transbordo Humano.
* **Canvas com Nós Conectados & Mini-Mapa:** Visualização limpa da árvore de decisão com arrastar e soltar, conexões dinâmicas e paleta de blocos lateral.
* **Fluxo Oficial de Boas-Vindas Pré-Instalado (5 Nós):** Ativado com Prioridade 1 para atendimento imediato e demonstração interativa.

| Canvas Visual (Tema Escuro) | Canvas Visual (Tema Claro) |
| :---: | :---: |
| <img src="docs/screenshots/08_motor_fluxos_canvas_editor.png" alt="Canvas Visual Dark" width="100%" /> | <img src="docs/screenshots/08_motor_fluxos_canvas_editor_light.png" alt="Canvas Visual Light" width="100%" /> |

| Gerenciador & Listagem de Fluxos Cadastrados (Alta Resolução) |
| :---: |
| <img src="docs/screenshots/08_motor_fluxos_lista.png" alt="Lista de Fluxos Cadastrados" width="100%" /> |

---

## 🧠 Detalhamento das Tecnologias de Inteligência Artificial

A plataforma conta com uma camada agnóstica de IA desenhada para atender desde ambientes industriais sem internet até operações corporativas conectadas à nuvem:

### 1. 🏠 IA Local Autônoma (Ollama On-Premises)
* **Modelos Nativos Suportados:**
  * **Qwen 2.5 (3B / 7B):** Otimizado para respostas cirúrgicas, alta velocidade de geração e consumo enxuto de memória RAM (~4 GB).
  * **Llama 3.2 (1B / 3B):** Desenvolvido pela Meta para raciocínio refinado, compreensão contextual e aderência a instruções.
  * **DeepSeek R1 (1.5B / 7B):** Especializado em encadeamento lógico de passos e resolução analítica de dúvidas operacionais.
* **Privacidade Absoluta (Zero Egress):** Nenhuma mensagem, documento anexado ou identificação de contato trafega para fora da rede interna da organização, garantindo conformidade com políticas de segurança da informação e LGPD.
* **Execução Híbrida (CPU / GPU):** Executa com altíssimo desempenho diretamente em CPUs modernas com instruções AVX2, operando perfeitamente sem exigir GPUs caras.

---

### 2. ☁️ Provedores Cloud Opcionais
Caso a organização opte por utilizar modelos hospedados em nuvem para lidar com picos de tráfego, o WhatsApp AI suporta alternância transparente com inserção de chave de API no painel:
* **Google Gemini:** `gemini-1.5-flash` (ultra rápido) e `gemini-1.5-pro` (alta capacidade de contexto).
* **OpenAI:** `gpt-4o-mini` (alta eficiência de custo) e `gpt-4o` (máxima capacidade analítica).
* **Anthropic Claude:** `claude-3-5-haiku` e `claude-3-5-sonnet`.

---

### 3. 🎙️ IA Multimodal Integrada (Áudio & Visão)
* **Transcrição de Áudio (OpenAI Whisper pt-BR):** Converte mensagens de voz do WhatsApp em texto em segundos com suporte nativo à pontuação, gírias regionais e termos corporativos em português.
* **Visão Computacional & OCR:** Leitura automática de comprovantes, ordens de serviço, impressões de tela com erros, fotos de etiquetas e crachás corporativos, alimentando o contexto da conversa antes da intervenção da IA ou do operador.

---

## 🗂️ Catálogo da Central de Executores (`executores/`)

Todos os scripts operacionais foram organizados por categoria dentro do diretório `executores/`:

| Categoria | Pasta | Principais Scripts | Descrição Técnica |
| :--- | :--- | :--- | :--- |
| **1. Instalação & Imagens** | `executores\1_Instaladores_e_Imagens\` | `Instalar_Servidor_WhatsApp_AI.bat`<br>`BAIXAR_IMAGENS_DIRETO.bat`<br>`EXPORTAR_PACOTE_NOVO_PC.bat`<br>`REMOVER_TUDO_AIWHATSAPP.bat` | Assistente Web na porta 5000, download direto via terminal, empacotamento em `imagens_docker.tar` (778 MB) para servidores offline e limpeza da infraestrutura. |
| **2. Banco de Dados** | `executores\2_Banco_de_Dados\` | `ABRIR_BANCO.bat`<br>`RESETAR_SENHA_ADMIN.bat`<br>`CRIAR_ADMIN_EMERGENCIAL.bat`<br>`INSERIR_FLUXOS_DE_TESTE.bat` | Terminal CLI `psql` direto no contêiner PostgreSQL 16 (porta 5434), gerenciador de senhas com bcrypt, usuário emergencial e seeder de fluxos interativos. |
| **3. Ambientes & Monitoramento** | `executores\3_Ambientes_e_Monitoramento\` | `INICIAR_SISTEMA.bat`<br>`PARAR_SISTEMA.bat`<br>`STATUS_SISTEMA.bat`<br>`VER_LOGS.bat` | Inicialização dos microsserviços via Docker Compose, parada segura, visualização de uso de recursos e monitoramento de logs em tempo real (`--tail 100 -f`). |
| **4. Deploy & Manutenção** | `executores\4_Deploy_e_Manutencao\` | `FAZER_BACKUP.bat`<br>`RESTAURAR_BACKUP.bat`<br>`RESTAURAR_BACKUP_PRODUCAO.bat` | Geração de backup `.sql` consistente via `pg_dump` com timestamp em `backups_seguranca/` e rotinas guiadas de restauração de desastres. |
| **5. Rede & Segurança SSL** | `executores\5_Rede_e_Seguranca_SSL\` | `GERAR_CERTIFICADO_SSL.bat`<br>`gerar_certificado_ssl.ps1`<br>`CONFIGURAR_HTTPS_NGINX.bat` | Geração automatizada de certificados X.509 v3 com extensões SAN para IP e DNS local e configuração do proxy Nginx com terminação TLS/SSL nas portas 80/443. |

*Para documentação exaustiva de cada script, consulte o arquivo [executores/README.md](file:///c:/Users/SRV-APP-IA/Documents/Whatsapp%20AI/executores/README.md).*

---

## ⚡ Guia de Início Rápido e Comandos Úteis

### Atalhos Rápidos na Raiz do Repositório (Windows):

| Arquivo `.bat` na Raiz | Ação Executada | URL / Destino |
| :--- | :--- | :--- |
| **`1_INSTALAR_OU_ATUALIZAR.bat`** | Abre o assistente web guiado com diagnóstico de hardware | 👉 `http://localhost:5000` |
| **`2_INICIAR_SISTEMA.bat`** | Sobe todos os microsserviços de produção em segundo plano | 👉 `http://localhost:3700` |
| **`3_PARAR_SISTEMA.bat`** | Encerra os contêineres com segurança preservando os dados | Console |
| **`4_STATUS_E_LOGS.bat`** | Exibe o status da stack e abre o monitor de logs em tempo real | Console |

---

### Comandos Essenciais via Terminal (Linux / Windows CLI):

```bash
# 1. Iniciar toda a stack centralizada de produção
docker compose -f prod/docker-compose.yml up -d

# 2. Verificar o status e saúde dos contêineres
docker compose -f prod/docker-compose.yml ps

# 3. Acompanhar os logs unificados em tempo real
docker compose -f prod/docker-compose.yml logs -f --tail=100

# 4. Sincronizar tabelas com o Prisma ORM
docker exec -it whatsapp_api_central npx prisma db push

# 5. Baixar ou atualizar modelo de IA local no Ollama
docker exec -it whatsapp_ia_texto ollama pull qwen2.5:3b

# 6. Gerar backup da base de dados via pg_dump
docker exec -t whatsapp_banco_dados pg_dump -U postgres -d whatsapp_ai > backup_manual.sql

# 7. Parar a aplicação
docker compose -f prod/docker-compose.yml stop
```

---

## 📚 Documentação Técnica Complementar

* 📘 [Guia de Instalação e Implantação Detalhado](file:///c:/Users/SRV-APP-IA/Documents/Whatsapp%20AI/docs/INSTALACAO.md) — Requisitos de sistema, passo a passo ilustrado, instalação Linux e modo offline.
* 🏛️ [Arquitetura Técnica do Sistema](file:///c:/Users/SRV-APP-IA/Documents/Whatsapp%20AI/docs/ARQUITETURA.md) — Mapeamento detalhado de portas, volumes, fluxo conversacional e motor de prompts em camadas.
* 📂 [Catálogo de Executores Automatizados](file:///c:/Users/SRV-APP-IA/Documents/Whatsapp%20AI/executores/README.md) — Guia completo de scripts para operações, manutenção e banco de dados.
* 🔒 [Guia de Certificados Digitais, HTTPS e DNS](file:///c:/Users/SRV-APP-IA/Documents/Whatsapp%20AI/docs/GUIA_HTTPS_CERTIFICADO_E_DNS.md) — Procedimentos para configuração de SSL e domínios corporativos.
* 🛡️ [Políticas de Segurança e Hardening](file:///c:/Users/SRV-APP-IA/Documents/Whatsapp%20AI/docs/POLITICAS_DE_SEGURANCA_FABRIL.md) — Boas práticas de segurança de rede, firewall e segredos operacionais.
* 📦 [Guia de Publicação no Git e Operação](file:///c:/Users/SRV-APP-IA/Documents/Whatsapp%20AI/docs/GUIA_PUBLICACAO_GIT_E_AMBIENTES.md) — Diretrizes de higienização do repositório e versionamento seguro.

---

## 📄 Licença e Uso Corporativo

Distribuído sob a licença **MIT**. Consulte o arquivo de licença para mais detalhes sobre direitos de uso, modificação e distribuição corporativa.
