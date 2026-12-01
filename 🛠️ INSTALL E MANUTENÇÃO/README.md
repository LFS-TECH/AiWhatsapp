# 🛠️ INSTALL E MANUTENÇÃO - WhatsApp AI

Este diretório centraliza **todos os scripts de instalação, operação, banco de dados, backup, logs e SSL/HTTPS** do ambiente unificado de produção (**`prod\`**), sem arquivos duplicados.

---

## ⚡ Atalhos Principais (Raiz da Pasta)

| Script | O que faz |
| :--- | :--- |
| **`1_INSTALAR_OU_ATUALIZAR.bat`** | Inicia o Assistente Web de instalação/configuração (`http://localhost:5000`). |
| **`2_INICIAR_SISTEMA.bat`** | Sobe os microsserviços (`docker compose -f prod\docker-compose.yml up -d`) e executa o diagnóstico. |
| **`3_PARAR_SISTEMA.bat`** | Pausa com segurança os contêineres preservando os volumes. |
| **`4_STATUS_E_LOGS.bat`** | Executa o painel de diagnóstico em tempo real (contêineres, portas, HTTP/HTTPS, PostgreSQL e Ollama). |
| **`5_REMOVER_TUDO.bat`** | Remove contêineres, volumes, redes e imagens `aiwhatsapp*` do projeto. |
| **`6_CONFIGURAR_NGINX_HTTPS.bat`** | Configura domínio/IP no `prod/nginx.conf`, gera/renova o certificado SSL e reinicia o Nginx. |

---

## 🧰 Utilitários Avançados (`utilitarios/`)

```
🛠️ INSTALL E MANUTENÇÃO/
├── 1_INSTALAR_OU_ATUALIZAR.bat
├── 2_INICIAR_SISTEMA.bat
├── 3_PARAR_SISTEMA.bat
├── 4_STATUS_E_LOGS.bat
├── 5_REMOVER_TUDO.bat
├── 6_CONFIGURAR_NGINX_HTTPS.bat
├── scripts/                         # Motores PowerShell internos
└── utilitarios/
    ├── 1_Pacotes_Docker/
    │   ├── BAIXAR_IMAGENS_DIRETO.bat
    │   └── EXPORTAR_PACOTE_NOVO_PC.bat
    ├── 2_Banco_de_Dados/
    │   ├── ABRIR_BANCO.bat
    │   ├── CRIAR_ADMIN_EMERGENCIAL.bat
    │   ├── INSERIR_FLUXOS_DE_TESTE.bat
    │   └── RESETAR_SENHA_ADMIN.bat
    ├── 3_Logs_e_Backup/
    │   ├── FAZER_BACKUP.bat
    │   ├── RESTAURAR_BACKUP.bat
    │   └── VER_LOGS.bat
    └── 4_Rede_SSL/
        └── GERAR_CERTIFICADO_SSL.bat
```
