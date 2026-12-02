# 🛡️ Políticas de Segurança & Guia de Hardening Fabril

Este documento define as **Políticas Oficiais de Segurança** que devem ser aplicadas na máquina servidora da fábrica para garantir proteção máxima contra acessos indevidos, interceptações e vazamentos.

---

## 1. Ativação do Modo Blindado (`docker-compose.seguro.yml`)

Por padrão, durante o desenvolvimento, algumas portas de microsserviços internos (como a 3002 do Baileys e 9005 do Whisper) podem ficar mapeadas no host para testes. Na fábrica, elas **devem ser fechadas**.

### Como Ativar:
1. Pare os contêineres:
   ```bash
   docker compose down
   ```
2. Renomeie o arquivo ou aponte diretamente para o compose blindado:
   ```bash
   docker compose -f docker-compose.seguro.yml up -d
   ```
   *(Ou substitua o conteúdo do `docker-compose.yml` pelo `docker-compose.seguro.yml`).*

**O que muda com essa política:**
- A porta `3002` (Baileys) deixa de existir na placa de rede da máquina. Ninguém na fábrica consegue forjar envios de mensagens ou desconectar o aparelho via IP da máquina.
- A porta `9005` (FastAPI IA) fica isolada dentro da rede interna do Docker.
- As portas `5434`, `6379` e `11434` ficam amarradas exclusivamente ao `127.0.0.1` (localhost).

---

## 2. Política de Troca de Senhas e Segredos em Produção

Antes de colocar o sistema em produção definitiva, substitua os segredos padrão no arquivo `.env`:

1. **`JWT_SECRET`**:
   Gere uma chave criptográfica forte de 64 caracteres executando no terminal:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Cole o resultado no `.env`:
   ```env
   JWT_SECRET=sua_chave_secreta_aleatoria_longa_aqui
   ```
2. **`DB_PASSWORD`**:
   Altere a senha do banco no `.env`:
   ```env
   DB_PASSWORD=senha_forte_do_postgres_fabrica
   ```
3. **Senha do Administrador**:
   Acesse o painel web em `/configuracoes` (ou na tela de Atendentes) e altere a senha do usuário `admin@admin`.

---

## 3. Política de Criptografia Interna (HTTPS via Nginx)

Para evitar que senhas e mensagens trafeguem em texto puro na rede Wi-Fi/cabo da fábrica, configure o **Nginx** como Proxy Reverso com SSL local.

### Exemplo de Configuração `nginx.conf`:

```nginx
server {
    listen 80;
    server_name helpzapai.fabrica.local;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name helpzapai.fabrica.local;

    ssl_certificate /etc/nginx/ssl/aiwatsapp.crt;
    ssl_certificate_key /etc/nginx/ssl/aiwatsapp.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    client_max_body_size 50M;

    # Frontend (Painel Web)
    location / {
        proxy_pass http://127.0.0.1:3700;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    # API REST
    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    # WebSockets em Tempo Real (Socket.IO)
    location /socket.io/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }
}
```

---

## 4. Política de Acesso Externo via VPN

O acesso ao sistema a partir de fora da fábrica (ex: diretores em viagem, atendentes em home office) deve obedecer aos seguintes critérios:

1. **Concentrador VPN:**
   - Recomendado: **WireGuard** (alta performance), **Tailscale** (gerenciamento em malha corporativa simplificado) ou **OpenVPN**.
2. **Autenticação de Dois Fatores (2FA/MFA):**
   - A conta do usuário na VPN deve exigir confirmação via aplicativo autenticador (Google Authenticator, Microsoft Authenticator) ou certificado digital instalado na máquina do operador.
3. **Isolamento de Rota (Split-Tunneling):**
   - O túnel VPN deve rotear **apenas a faixa de IP do servidor do HelpZapAi** (ex: `192.168.10.50/32`), impedindo que o tráfego de navegação comum do atendente passe pela rede da fábrica.
4. **Sem Redirecionamento de Portas na WAN:**
   - O firewall do roteador de internet da fábrica (Mikrotik/Fortigate/pfSense) não deve ter regras de NAT abrindo portas para a internet.

---

## 5. Política de Backup Automático Diário

Para proteger o histórico de atendimentos e protocolos contra falhas de hardware ou corrupção de disco:

### No Linux (Cron Diário às 23:00):
Execute `crontab -e` e adicione a linha:
```cron
0 23 * * * /bin/bash /opt/helpzapai/prod/gerar_backup_atual.sh > /dev/null 2>&1
```

### No Windows (Agendador de Tarefas):
1. Abra o **Agendador de Tarefas do Windows** (`taskschd.msc`).
2. Crie uma Tarefa Básica: *"Backup Diário HelpZapAi"*.
3. Gatilho: *Diariamente às 23:00*.
4. Ação: *Iniciar um programa* -> Selecione `🛠️ INSTALL E MANUTENÇÃO\utilitarios\3_Logs_e_Backup\FAZER_BACKUP.bat`.
5. Em *"Iniciar em"*, informe a pasta raiz do projeto (ex.: `C:\HelpZapAi`).

Os backups diários serão gravados na pasta `backups/` gerada pelo utilitário, contendo o dump SQL, as credenciais de sessão do WhatsApp e as mídias.
