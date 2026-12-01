# 📂 Catálogo da Central de Executores Avançados - WhatsApp AI

Os atalhos principais do dia a dia (Instalar, Iniciar, Parar, Status, Remover e Configurar Nginx/HTTPS) ficam centralizados na pasta **`🛠️ INSTALL E MANUTENÇÃO/`**.

Este diretório (`executores/`) reúne apenas os **utilitários complementares e operacionais avançados** (sem duplicações) para o ambiente unificado de produção (**`prod\`**).

---

## 🗂️ Estrutura de Pastas e Categorias

```
executores/
├── 1_Instaladores_e_Imagens/    # Download de imagens e exportação para servidor offline
├── 2_Banco_de_Dados/            # Acesso direto psql, gestão de usuários e fluxos
├── 3_Ambientes_e_Monitoramento/ # Monitoramento de logs em tempo real e diagnóstico
├── 4_Deploy_e_Manutencao/       # Rotinas de backup pg_dump e restauração orientada
└── 5_Rede_e_Seguranca_SSL/      # Geração isolada de certificado SSL X.509
```

---

## 📁 1. `1_Instaladores_e_Imagens/` — Pacotes Docker

### 🔹 `BAIXAR_IMAGENS_DIRETO.bat`
* **Finalidade:** Executa o download antecipado das imagens Docker essenciais diretamente via terminal (acionando `🛠️ INSTALL E MANUTENÇÃO\scripts\baixar_imagens.ps1`).

### 🔹 `EXPORTAR_PACOTE_NOVO_PC.bat`
* **Finalidade:** Empacota todas as imagens do WhatsApp AI locais em `dados\imagens_docker.tar` para migração para servidores sem acesso à internet.

---

## 📁 2. `2_Banco_de_Dados/` — Administração PostgreSQL & Credenciais

### 🔹 `ABRIR_BANCO.bat`
* **Finalidade:** Abre uma sessão de terminal interativo `psql` conectada ao contêiner `whatsapp_banco_dados` (porta `5434`, banco `whatsapp_ai`).

### 🔹 `RESETAR_SENHA_ADMIN.bat`
* **Finalidade:** Gerenciador interativo de credenciais de administradores (solicita e-mail/senha ou gera senha temporária aleatória com troca obrigatória no próximo login).

### 🔹 `CRIAR_ADMIN_EMERGENCIAL.bat`
* **Finalidade:** Criação ou restauração guiada de conta `ADMIN` (com definição interativa ou geração aleatória de senha temporária).

### 🔹 `INSERIR_FLUXOS_DE_TESTE.bat`
* **Finalidade:** Injeta ou restabelece os fluxos de demonstração e boas-vindas no banco de dados.

---

## 📁 3. `3_Ambientes_e_Monitoramento/` — Logs & Diagnóstico

### 🔹 `VER_LOGS.bat`
* **Finalidade:** Acompanha os logs em tempo real (`docker compose -f prod\docker-compose.yml logs -f --tail 100`).

### 🔹 `diagnostico_metricas_reais.ps1`
* **Finalidade:** Script PowerShell de diagnóstico completo de contêineres, SSL, portas, bancos e modelos Ollama (executado por `2_INICIAR_SISTEMA.bat` e `4_STATUS_E_LOGS.bat`).

---

## 📁 4. `4_Deploy_e_Manutencao/` — Backups e Restauração de Dados

### 🔹 `FAZER_BACKUP.bat`
* **Finalidade:** Gera um dump consistente do banco PostgreSQL via `pg_dump` na pasta `backups_seguranca/`.

### 🔹 `RESTAURAR_BACKUP.bat`
* **Finalidade:** Restauração guiada a partir de um arquivo `.sql` de `backups_seguranca/`.

---

## 📁 5. `5_Rede_e_Seguranca_SSL/` — Certificados Digitais

### 🔹 `GERAR_CERTIFICADO_SSL.bat` & `gerar_certificado_ssl.ps1`
* **Finalidade:** Geração isolada de certificado X.509 com extensões SAN em `prod/ssl/`. (Para configurar domínio no Nginx + certificado + restart automático, use `🛠️ INSTALL E MANUTENÇÃO\6_CONFIGURAR_NGINX_HTTPS.bat`.)
