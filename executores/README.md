# 📂 Catálogo da Central de Executores Automatizados - WhatsApp AI

Este diretório reúne todos os utilitários, executores e scripts operacionais organizados por domínio de atuação no ambiente unificado de produção (**`prod\`**).

Todos os scripts foram desenvolvidos com comandos seguros, suporte a codificação UTF-8 (`chcp 65001`), tratamento idempotente de erros e interface de console intuitiva para operadores de infraestrutura e administradores de TI.

---

## 🗂️ Estrutura de Pastas e Categorias

```
executores/
├── 1_Instaladores_e_Imagens/    # Assistente Web, download e empacotamento Docker
├── 2_Banco_de_Dados/            # Acesso direto psql, recuperação de senhas e seeders
├── 3_Ambientes_e_Monitoramento/ # Inicialização, parada, status e visualização de logs
├── 4_Deploy_e_Manutencao/       # Rotinas de backup pg_dump e restauração orientada
└── 5_Rede_e_Seguranca_SSL/      # Geração de certificados digitais e configuração Nginx
```

---

## 📁 1. `1_Instaladores_e_Imagens/` — Implantação e Pacotes Docker

Scripts voltados para o ciclo de vida inicial da aplicação, instalação guiada e migração para servidores sem acesso à internet.

### 🔹 `Instalar_Servidor_WhatsApp_AI.bat`
* **Finalidade:** Inicia o Assistente de Instalação Web Interativo na porta `5000` (`http://localhost:5000`).
* **Como executar:** Duplo clique no Windows Explorer ou executar via terminal.
* **O que faz:**
  1. Verifica se o Docker Desktop está em execução e comunica-se com a API do Docker.
  2. Inicializa um servidor HTTP local em PowerShell e abre automaticamente o navegador padrão.
  3. Apresenta o fluxo guiado em 5 etapas: diagnóstico de hardware, configuração de rede/portas, banco de dados, motor de IA com download autônomo e credenciais do administrador.
  4. Provisiona os contêineres, executa migrações do Prisma e cadastra o fluxo oficial de apresentação.
* **Equivalente na Raiz:** `1_INSTALAR_OU_ATUALIZAR.bat`.

### 🔹 `BAIXAR_IMAGENS_DIRETO.bat`
* **Finalidade:** Executa o download antecipado das imagens Docker essenciais do sistema diretamente via terminal.
* **O que faz:** Aciona o script PowerShell `baixar_imagens.ps1`, realizando o download das imagens oficiais necessárias para a operação da aplicação e consolidando-as na cache local do Docker.
* **Cenário de Uso:** Preparação prévia de ambientes com conexões lentas antes de executar a instalação definitiva.

### 🔹 `EXPORTAR_PACOTE_NOVO_PC.bat`
* **Finalidade:** Empacota todas as imagens do WhatsApp AI locais em um único arquivo compactado `imagens_docker.tar` (~778 MB).
* **O que faz:**
  1. Identifica as imagens da stack (`aiwhatsapp-api_central`, `aiwhatsapp-painel_web`, `aiwhatsapp-whatsapp_conexao`, `aiwhatsapp-ia_imagens_video`, `postgres:16-alpine`, `redis:7-alpine`, `nginx:alpine`, etc.).
  2. Executa `docker save` comprimido em um único arquivo `.tar`.
* **Cenário de Uso:** Migração rápida para servidores em ambientes fabris ou redes isoladas (*air-gapped*) sem acesso à internet pública.

### 🔹 `REMOVER_TUDO_AIWHATSAPP.bat`
* **Finalidade:** Limpeza total e higienização completa da infraestrutura Docker do WhatsApp AI.
* **O que faz:**
  1. Solicita confirmação dupla do administrador.
  2. Para e remove todos os contêineres da stack.
  3. Remove as redes internas e volumes de dados (quando solicitado).
* **Atenção:** Use apenas para reinstalações limpas do zero.

---

## 📁 2. `2_Banco_de_Dados/` — Administração PostgreSQL & Credenciais

Utilitários de manutenção da base de dados relacional (PostgreSQL 16) e gestão de contas administrativas.

### 🔹 `ABRIR_BANCO.bat`
* **Finalidade:** Abre uma sessão de terminal interativo `psql` conectada diretamente ao contêiner `whatsapp_banco_dados`.
* **Como executar:** Execute o arquivo e digite os comandos SQL desejados.
* **Parâmetros Pré-Configurados:**
  * Host: `localhost` / Contêiner `whatsapp_banco_dados`
  * Porta: `5434` (mapeada no host) / `5432` (interna)
  * Banco: `whatsapp_ai`
  * Usuário: `postgres`
* **Exemplo de uso:**
  ```sql
  SELECT count(*) FROM "Contact";
  SELECT id, name, role, email FROM "User";
  ```

### 🔹 `RESETAR_SENHA_ADMIN.bat`
* **Finalidade:** Gerenciador interativo de credenciais de usuários e administradores.
* **O que faz:**
  1. Permite ao administrador digitar o e-mail da conta desejada e uma nova senha.
  2. Aplica hash criptográfico seguro via `bcrypt` (10 rounds) diretamente através do runtime Node.js da API Central.
  3. Atualiza o registro no banco e garante a ativação imediata do usuário.

### 🔹 `CRIAR_ADMIN_EMERGENCIAL.bat`
* **Finalidade:** Criação ou restauração em 1 clique da conta de Administrador Padrão de Emergência.
* **Credenciais Restauradas:**
  * **E-mail:** `admin@admin.com`
  * **Senha Padrão:** `Admin@2026`
  * **Perfil:** `ADMIN` (Superusuário com acesso total)
* **Cenário de Uso:** Recuperação imediata de acesso ao painel caso todas as senhas de administradores tenham sido perdidas.

### 🔹 `INSERIR_FLUXOS_DE_TESTE.bat`
* **Finalidade:** Injeta ou restabelece o **Fluxo Oficial de Apresentação e Boas-Vindas** com Prioridade 1 no banco de dados.
* **O que faz:** Aciona o seeder interno (`./dist/flows/test-flows.seeder.js`), configurando 5 nós interativos, menu de opções, integração com a base de conhecimento RAG e transbordo para fila humana.

---

## 📁 3. `3_Ambientes_e_Monitoramento/` — Controle de Microsserviços & Logs

Scripts essenciais para o monitoramento contínuo e ciclo de vida operacional da stack de produção (`prod/`).

### 🔹 `INICIAR_SISTEMA.bat`
* **Finalidade:** Inicializa todos os microsserviços e contêineres do sistema em segundo plano.
* **Comando Equivalente:** `docker compose -f prod/docker-compose.yml up -d`
* **Serviços Ativados:** Nginx Proxy, API Central, Painel Web, Baileys Gateway, IA Multimodal (Whisper/OCR), Ollama LLM, PostgreSQL 16, Redis 7 e App Mobile.
* **Equivalente na Raiz:** `2_INICIAR_SISTEMA.bat`.

### 🔹 `PARAR_SISTEMA.bat`
* **Finalidade:** Pausa com segurança todos os contêineres do sistema, finalizando conexões ativas com o banco e preservando os volumes.
* **Comando Equivalente:** `docker compose -f prod/docker-compose.yml stop`
* **Equivalente na Raiz:** `3_PARAR_SISTEMA.bat`.

### 🔹 `STATUS_SISTEMA.bat`
* **Finalidade:** Exibe uma tabela consolidada com o estado de execução (Status: Up/Exit), consumo de memória RAM, uso de CPU e portas ativas de cada microsserviço da stack oficial.
* **Comando Equivalente:** `docker compose -f prod/docker-compose.yml ps`
* **Equivalente na Raiz:** `4_STATUS_E_LOGS.bat`.

### 🔹 `VER_LOGS.bat`
* **Finalidade:** Abre um fluxo de monitoramento contínuo de logs em tempo real (`stdout` e `stderr`) de todos os serviços unificados.
* **Comando Equivalente:** `docker compose -f prod/docker-compose.yml logs -f --tail=100`
* **Dica:** Pressione `Ctrl + C` para sair do monitor de logs a qualquer momento.

---

## 📁 4. `4_Deploy_e_Manutencao/` — Backups e Restauração de Dados

Utilitários para garantia de continuidade operacional, planos de contingência e restauração de dados.

### 🔹 `FAZER_BACKUP.bat`
* **Finalidade:** Gera um backup integral e consistente do banco de dados relacional via `pg_dump`.
* **Destino do Arquivo:** Salva o arquivo na pasta `backups_seguranca/` com nomenclatura contendo a data e a hora da extração (ex: `backup_whatsapp_ai_20261118_213000.sql`).
* **Conteúdo Preservado:** Contatos, conversas, mensagens, protocolos, tickets, categorias e documentos RAG, regras de prompt em camadas, diretrizes de segurança e registros de auditoria.

### 🔹 `RESTAURAR_BACKUP.bat`
* **Finalidade:** Restauração orientada de uma cópia de segurança existente.
* **Como funciona:**
  1. Lista todos os arquivos `.sql` disponíveis no diretório `backups_seguranca/`.
  2. Permite ao administrador escolher o arquivo desejado.
  3. Solicita confirmação de segurança para evitar sobreposição acidental.
  4. Executa a restauração completa via `psql` no contêiner `whatsapp_banco_dados`.

### 🔹 `RESTAURAR_BACKUP_PRODUCAO.bat`
* **Finalidade:** Atalho direto e simplificado para restauração de emergência da base oficial de produção.

---

## 📁 5. `5_Rede_e_Seguranca_SSL/` — Certificados Digitais & HTTPS

Scripts dedicados à criptografia de ponta a ponta, comunicação corporativa segura e terminação TLS no proxy reverso Nginx.

### 🔹 `GERAR_CERTIFICADO_SSL.bat`
* **Finalidade:** Gerador automatizado de certificados digitais X.509 v3 com extensões Subject Alternative Name (SAN).
* **O que faz:** Aciona o script PowerShell `gerar_certificado_ssl.ps1`, gerando uma chave privada (`server.key`) e o certificado digital (`server.crt`) configurados para o IP local da máquina e nomes de domínio corporativos (ex: `whatsapp.suaempresa.local`).
* **Destino:** Salva os certificados diretamente em `prod/ssl/`.

### 🔹 `gerar_certificado_ssl.ps1`
* **Finalidade:** Motor em PowerShell para emissão criptográfica de certificados com criptografia RSA 2048/4096 bits ou curvas elípticas, garantindo compatibilidade com navegadores modernos sem alertas de insegurança.

### 🔹 `CONFIGURAR_HTTPS_NGINX.bat`
* **Finalidade:** Aplica os certificados gerados e reconfigura o contêiner `whatsapp_nginx_proxy` para operar sob HTTPS.
* **Efeito:**
  * Habilita a porta `443` para HTTPS seguro e WebSockets seguros (`wss://`).
  * Configura redirecionamento automático da porta `80` (HTTP) para a porta `443` (HTTPS).
  * Recarrega o proxy com `docker compose exec nginx_proxy nginx -s reload`.
* **Guia Completo:** Consulte [GUIA_HTTPS_CERTIFICADO_E_DNS.md](file:///c:/Users/SRV-APP-IA/Documents/Whatsapp%20AI/docs/GUIA_HTTPS_CERTIFICADO_E_DNS.md).
