# 🔌 Mapeamento Completo de Portas e Serviços

Este documento lista todas as portas de rede utilizadas pelo sistema, sua função, protocolo e a recomendação de exposição no firewall da fábrica.

---

## 1. Tabela Geral de Portas

| Porta | Protocolo | Serviço Docker | Escopo no Host | Exposição Recomendada na Fábrica | Finalidade |
| :---: | :---: | :--- | :---: | :---: | :--- |
| **3700** | HTTP / TCP | `whatsapp_painel_web` | `0.0.0.0:3700` | 🟢 **Apenas LAN / VPN** | Interface Web do Operador e Administrador (Next.js). |
| **3800** | HTTP / TCP | `whatsapp_app_mobile` | `0.0.0.0:3800` | 🟢 **Apenas LAN / VPN** | Interface mobile simplificada para tablets/celulares de plantão. |
| **3001** | HTTP / WS | `whatsapp_api_central` | `0.0.0.0:3001` | 🟢 **Apenas LAN / VPN** | API REST e WebSockets em tempo real (Socket.IO). |
| **3002** | HTTP / TCP | `whatsapp_conexao` | `0.0.0.0:3002` | 🔴 **BLOQUEAR (Apenas Docker)** | Microserviço Baileys (envio/recebimento WhatsApp). **Não expor na LAN.** |
| **9005** | HTTP / TCP | `whatsapp_ia_imagens_video`| `0.0.0.0:9005` | 🔴 **BLOQUEAR (Apenas Docker)** | Transcrição Whisper e OCR de Imagens. **Não expor na LAN.** |
| **5434** | PostgreSQL | `whatsapp_banco_dados` | `127.0.0.1:5434` | 🔴 **Localhost Apenas** | Porta mapeada para o PostgreSQL 16 (DBeaver/pgAdmin local). |
| **6379** | Redis | `whatsapp_cache_redis` | `127.0.0.1:6379` | 🔴 **Localhost Apenas** | Cache em memória do Redis. |
| **11434**| HTTP / TCP | `whatsapp_ia_texto` | `127.0.0.1:11434`| 🔴 **Localhost Apenas** | Servidor de modelos Ollama (LLM local). |

---

## 2. Regras de Firewall Recomendadas

### Se o Servidor for Linux (Ubuntu / Debian com `ufw`)

Execute no terminal do servidor da fábrica para liberar apenas o necessário:

```bash
# 1. Definir política padrão de negar entrada e permitir saída
sudo ufw default deny incoming
sudo ufw default allow outgoing

# 2. Permitir acesso SSH administrativo
sudo ufw allow 22/tcp comment "Acesso SSH Administrativo"

# 3. Permitir acesso ao Painel Web e API apenas pela rede local da fábrica (Ex: 192.168.1.0/24)
sudo ufw allow from 192.168.1.0/24 to any port 3700 proto tcp comment "Painel Web Fábrica"
sudo ufw allow from 192.168.1.0/24 to any port 3800 proto tcp comment "App Mobile Fábrica"
sudo ufw allow from 192.168.1.0/24 to any port 3001 proto tcp comment "API Central e WebSockets"

# 4. Permitir acesso aos usuários conectados pela VPN (Ex: faixa 10.8.0.0/24 do WireGuard/OpenVPN)
sudo ufw allow from 10.8.0.0/24 to any port 3700 proto tcp comment "Painel Web via VPN"
sudo ufw allow from 10.8.0.0/24 to any port 3001 proto tcp comment "API Central via VPN"

# 5. Ativar o firewall
sudo ufw enable
sudo ufw status verbose
```

---

### Se o Servidor for Windows (Windows Server ou Windows 10/11 Pro)

Execute no PowerShell como Administrador:

```powershell
# 1. Liberar porta do Painel Web para a rede interna (Subnet 192.168.1.0/24)
New-NetFirewallRule -DisplayName "WhatsApp AI - Painel Web (3700)" `
    -Direction Inbound -LocalPort 3700 -Protocol TCP -Action Allow `
    -RemoteAddress 192.168.1.0/24, 10.8.0.0/24

# 2. Liberar porta da API e WebSocket (3001)
New-NetFirewallRule -DisplayName "WhatsApp AI - API & Sockets (3001)" `
    -Direction Inbound -LocalPort 3001 -Protocol TCP -Action Allow `
    -RemoteAddress 192.168.1.0/24, 10.8.0.0/24

# 3. Bloquear expressamente as portas 3002 e 9005 de qualquer acesso externo ao host
New-NetFirewallRule -DisplayName "WhatsApp AI - Bloqueio Gateway (3002)" `
    -Direction Inbound -LocalPort 3002 -Protocol TCP -Action Block

New-NetFirewallRule -DisplayName "WhatsApp AI - Bloqueio IA Media (9005)" `
    -Direction Inbound -LocalPort 9005 -Protocol TCP -Action Block
```

---

## 3. Roteador de Borda da Fábrica (Internet / WAN)

> [!CAUTION]
> **NUNCA crie regras de Port Forwarding / NAT na WAN do roteador da fábrica para as portas 3001, 3700 ou 3002.**
> 
> O acesso externo deve ser feito **100% via VPN**. O servidor não deve receber nenhum tráfego direto vindo da Internet pública.
