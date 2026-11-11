# WhatsApp AI - Plataforma Corporativa de Atendimento Inteligente

Sistema corporativo completo de atendimento omnichannel via WhatsApp com Inteligência Artificial autônoma (Ollama LLM local), transcrição de áudio e leitura de imagens (Whisper / OCR), roteamento dinâmico de conversas, protocolos, kanban de chamados e isolamento duplo entre **Produção (`prod\`)** e **Teste (`teste\`)**.

---

## 🏛️ Arquitetura dos Ambientes: Produção vs Teste

O projeto possui duas instâncias totalmente isoladas rodando lado a lado no mesmo servidor com volumes, bancos de dados e faixas de portas independentes:

| Recurso / Serviço | Produção (Oficial) | Teste / Homologação | Descrição |
| :--- | :--- | :--- | :--- |
| **Diretório Ativo** | `./prod/` | `./teste/` | Pastas de código e mounts espelhadas |
| **Compose File** | `prod/docker-compose.yml` | `teste/docker-compose.yml` | Stacks e redes Docker separadas |
| **Acesso Web (Nginx)** | `Porta 80 / 443 (HTTPS)` | **`Porta 8080 (HTTP)`** | Ponto de entrada do sistema |
| **Painel Web (Next.js)** | `Porta 3700` | **`Porta 3705`** | Interface de atendimento e operadores |
| **API Backend (Node.js)**| `Porta 3001` | **`Porta 3005`** | Orquestrador de IA, WebSocket e regras |
| **Banco PostgreSQL 16** | `Porta 5434` (`whatsapp_ai`) | **`Porta 5435`** (`whatsapp_ai_teste`) | Bases de dados 100% isoladas |
| **Cache Redis 7** | `Porta 6379` | **`Porta 6380`** | Filas e sessões voláteis |
| **App Mobile Atendimento**| `Porta 3800` | **`Porta 3805`** | Interface mobile para operadores |
| **WhatsApp Gateway** | `whatsapp_conexao:3002` | `whatsapp_teste_conexao:3002` | Sessões de WhatsApp separadas |
| **IA Local (Ollama)** | `Porta 11434` | `Porta 11434 (Compartilhada)` | Compartilha o modelo de IA sem duplicar VRAM |

---

## 🚀 Instalação e Inicialização Rápida (1 Clique)

### 1. Instalador Automático de Servidor
Para configurar um novo servidor ou inicializar o ambiente interativamente:
- Dê dois cliques em: **`Instalar_Servidor_WhatsApp_AI.bat`**
- O instalador irá:
  1. Verificar o Docker e Docker Compose.
  2. Perguntar o ambiente (Produção ou Teste).
  3. Solicitar dados de Administrador e senhas com mascaramento `****`.
  4. Gerar chaves criptográficas de segurança de 64 caracteres.
  5. Subir os contêineres e injetar o Administrador no banco com hash seguro `bcrypt`.

---

## 🔄 Fluxo de Desenvolvimento e Deploy (Sem Risco de Quebra)

### Como trabalhar no dia a dia:
1. **Desenvolvimento e Testes**:
   - Inicie os contêineres de teste clicando em: **`INICIAR_AMBIENTE_TESTE.bat`**.
   - Acesse o sistema de teste em: **`http://localhost:8080`**.
   - Qualquer modificação feita pelo Antigravity (novas tabelas, colunas, telas ou rotas) é feita na pasta `teste\`.
2. **Clonar Dados Reais para Teste**:
   - Para testar recursos com dados idênticos aos de produção, execute: **`CLONAR_PRODUCAO_PARA_TESTE.bat`**.
3. **Publicar em Produção com 1 Clique**:
   - Quando as alterações forem validadas no teste, execute: **`PUBLICAR_TESTE_EM_PRODUCAO.bat`**.
   - O script:
     - Gera backup automático pré-deploy de produção em `backups_seguranca/`.
     - Sincroniza códigos, schemas e migrações do `teste\` para o `prod\`.
     - Executa o Prisma para criar tabelas e colunas em produção **sem apagar** atendimentos, clientes ou dados reais.
     - Atualiza os contêineres e verifica o status `HTTP 200 OK`.
4. **Restaurar Backup (Emergência)**:
   - Se precisar reverter, utilize: **`RESTAURAR_BACKUP_PRODUCAO.bat`**.

---

## 📦 Preparação para o Git (Repositório Seguro e Leve)

Este repositório está **100% preparado e higienizado para ser enviado ao Git (GitHub / GitLab / Gitea)**:

- **Limite de Tamanho do GitHub**:
  - O código-fonte total tem **apenas ~25 MB**, muito abaixo do limite de 100 MB por arquivo do GitHub.
- **Arquivos Pesados Ignorados via `.gitignore`**:
  - Arquivos `.tar` e imagens pesadas (como `imagens_docker.tar` de 800MB) são ignorados.
  - Backups e dumps de banco (`*.sql`, `backups_seguranca/`, `teste/dados/`, `prod/dados/`) são ignorados.
  - Áudios, mídias e anexos de clientes (`storage/audio/`, `storage/documents/`) são ignorados.
  - Sessões de WhatsApp e chaves de sessão (`whatsapp_session/`) são ignoradas para evitar vazamento de credenciais.
- **Segurança de Credenciais**:
  - Arquivos `.env` com senhas reais não sobem para o Git.
  - O arquivo [`.env.exemplo`](file:///C:/Users/SRV-APP-IA/Documents/Whatsapp%20AI/prod/.env.exemplo) serve de modelo limpo.

---

## 🛠️ Scripts Utilitários Disponíveis

| Script | Finalidade |
| :--- | :--- |
| `Instalar_Servidor_WhatsApp_AI.bat` | Motor de instalação interativa com criação de Admin bcrypt |
| `INICIAR_AMBIENTE_TESTE.bat` | Sobe a stack de testes na porta 8080 |
| `PARAR_AMBIENTE_TESTE.bat` | Pausa os contêineres de teste para liberar RAM/CPU |
| `CLONAR_PRODUCAO_PARA_TESTE.bat` | Copia dados atuais de prod para o teste |
| `PUBLICAR_TESTE_EM_PRODUCAO.bat` | Deploy de 1 clique com backup preventivo e migração |
| `RESTAURAR_BACKUP_PRODUCAO.bat` | Restaura instantaneamente um backup de emergência |
| `ABRIR_BANCO_TESTE.bat` | Terminal `psql` direto no PostgreSQL de teste (Porta 5435) |
| `VER_LOGS_TESTE.bat` | Monitoramento de logs em tempo real |
| `STATUS_SISTEMA.bat` | Visão lado a lado dos contêineres de Produção e Teste |
