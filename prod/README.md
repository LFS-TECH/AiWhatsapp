# 🚀 Pacote de Migração e Replicação - WhatsApp AI

Este diretório contém **tudo o que é estritamente necessário** para clonar, restaurar e rodar o sistema completo em outro computador ou servidor da fábrica **sem precisar reconfigurar o banco ou escanear QR Code novamente**.

---

## 📁 Estrutura deste Pacote

```text
migracao/
│
├── dados/
│   ├── imagens_docker.tar     # IMAGENS DOCKER PRÉ-COMPILADAS (Plug & Play - sem precisar compilar nada!)
│   ├── backup_banco.sql       # Dump completo do PostgreSQL (estrutura + todos os dados)
│   ├── whatsapp_session/      # Credenciais e chaves ativas da sessão WhatsApp Baileys
│   └── storage/               # Documentos, áudios e imagens recebidos
│
├── documentacao/
│   ├── 01_ARQUITETURA_E_FLUXO_DO_SISTEMA.md    # Topologia dos 8 contêineres e fluxo
│   ├── 02_MAPEAMENTO_DE_PORTAS_E_SERVICOS.md   # Portas e regras de firewall
│   ├── 03_GUIA_DE_TESTES_E_VERIFICACAO.md      # Roteiro de testes pós-migração
│   └── 04_POLITICAS_DE_SEGURANCA_FABRIL.md    # Hardening, proxy HTTPS e VPN
│
├── 1_iniciar_e_restaurar.bat  # Script de restauração em 1 clique (Windows)
├── 1_iniciar_e_restaurar.sh   # Script de restauração em 1 clique (Linux)
├── gerar_backup_atual.bat     # Gera um novo backup a qualquer momento (Windows)
├── gerar_backup_atual.sh      # Gera um novo backup a qualquer momento (Linux)
├── docker-compose.yml         # Compose padrão de execução
├── docker-compose.seguro.yml  # Compose com portas internas bloqueadas para produção
├── .env                       # Variáveis de ambiente
└── .env.exemplo               # Modelo de variáveis de ambiente
```

---

## ⚡ Como Restaurar em Outro Computador (Passo a Passo)

### 1. Pré-Requisitos na Nova Máquina
- Instalar o **Docker** e **Docker Compose** (ou **Docker Desktop** no Windows).
- Certificar-se de que o Docker esteja em execução.

### 2. Copiar os Arquivos
Copie a pasta inteira do projeto `AI WHATSAPP` (incluindo a pasta `migracao`) para o novo computador via pendrive, rede local ou compactado em `.zip`.

### 3. Executar o Script de Restauração
- **No Windows:**
  Dê dois cliques no arquivo:
  ```text
  migracao\1_iniciar_e_restaurar.bat
  ```
- **No Linux:**
  Abra o terminal dentro da pasta `migracao` e execute:
  ```bash
  chmod +x *.sh
  ./1_iniciar_e_restaurar.sh
  ```

O script fará tudo de forma 100% autônoma:
1. Subirá os contêineres.
2. Aguardará o PostgreSQL atingir o estado de prontidão.
3. Restaurará automaticamente todas as tabelas e dados do `backup_banco.sql`.
4. Injetará a sessão do WhatsApp ativa (o WhatsApp reconecta sem precisar ler QR code!).
5. Restaurará as mídias na pasta `storage/`.

---

## 🌐 URLs de Acesso Após Subir:
- **Painel de Atendimento (Web):** `http://localhost:3700` *(ou `http://<IP_DO_SERVIDOR>:3700`)*
- **API Backend:** `http://localhost:3001`
- **Login Inicial:** `admin@admin`  |  **Senha:** `123456`
