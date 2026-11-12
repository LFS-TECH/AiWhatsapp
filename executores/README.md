# 📂 CENTRAL DE EXECUTORES AUTOMATIZADOS - WHATSAPP AI

Esta pasta agrupa todos os scripts operacionais e executores do sistema categorizados por função no ambiente oficial e centralizado de produção (`prod\`).

---

### 📁 `1_Instaladores_e_Imagens/`
Scripts de implantação inicial, download de pacotes e limpeza total:
- **`Instalar_Servidor_WhatsApp_AI.bat`**: Assistente de instalação web interativo (estilo GLPI/WordPress na porta 5000).
- **`BAIXAR_IMAGENS_DIRETO.bat`**: Faz download das imagens Docker pré-compiladas via terminal.
- **`EXPORTAR_PACOTE_NOVO_PC.bat`**: Empacota as imagens locais em `imagens_docker.tar` para transferência via pendrive/rede.
- **`REMOVER_TUDO_AIWHATSAPP.bat`**: Exclui completamente contêineres, redes, volumes e imagens para reinstalação do zero.

---

### 📁 `2_Banco_de_Dados/`
Scripts de administração e acesso ao PostgreSQL 16:
- **`ABRIR_BANCO.bat`**: Abre terminal CLI interativo `psql` direto no banco de dados central (porta 5434 / banco `whatsapp_ai`).
- **`RESETAR_SENHA_ADMIN.bat`**: Gerenciador interativo de credenciais de administradores com hash bcrypt seguro.
- **`CRIAR_ADMIN_EMERGENCIAL.bat`**: Cria ou reseta o usuário `admin@admin.com` com senha `Admin@2026` em 1 clique.
- **`INSERIR_FLUXOS_DE_TESTE.bat`**: Semeia fluxos de demonstração e o Fluxo de Apresentação e Boas-Vindas com prioridade 1 no banco.

---

### 📁 `3_Ambientes_e_Monitoramento/`
Scripts para controle diário dos microsserviços de produção:
- **`INICIAR_SISTEMA.bat`**: Inicializa todos os contêineres e microsserviços via Docker Compose (`prod\docker-compose.yml`).
- **`PARAR_SISTEMA.bat`**: Pausa com segurança todos os contêineres do sistema, preservando os dados nos volumes.
- **`VER_LOGS.bat`**: Monitora logs em tempo real de todos os microsserviços (`--tail 100 -f`).
- **`STATUS_SISTEMA.bat`**: Exibe o status em tempo real de cada contêiner e microsserviço da stack central.

---

### 📁 `4_Deploy_e_Manutencao/`
Scripts de cópia de segurança e restauração:
- **`FAZER_BACKUP.bat`**: Gera backup `.sql` íntegro e consistente via `pg_dump` do contêiner `whatsapp_banco_dados` na pasta `backups_seguranca/`.
- **`RESTAURAR_BACKUP.bat`**: Restaura um backup `.sql` selecionado no banco oficial de produção.
- **`RESTAURAR_BACKUP_PRODUCAO.bat`**: Atalho direto para o executor de restauração de backup.

---

### 📁 `5_Rede_e_Seguranca_SSL/`
Scripts de certificados digitais e protocolo HTTPS:
- **`GERAR_CERTIFICADO_SSL.bat`**: Gerador automatizado de certificado digital X.509 v3 com Subject Alternative Name (SAN) para IP e DNS.
- **`CONFIGURAR_HTTPS_NGINX.bat`**: Habilita o proxy reverso Nginx com terminação TLS/SSL nas portas 80/443.
