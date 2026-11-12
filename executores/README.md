# 📂 CENTRAL DE EXECUTORES AUTOMATIZADOS - WHATSAPP AI

Esta pasta agrupa todos os scripts operacionais e executores do sistema categorizados por função.

---

### 📁 `1_Instaladores_e_Imagens/`
Scripts de implantação inicial, download de pacotes e limpeza total:
- **`Instalar_Servidor_WhatsApp_AI.bat`**: Assistente de instalação web interativo (estilo GLPI/WordPress na porta 5000).
- **`BAIXAR_IMAGENS_DIRETO.bat`**: Faz download das imagens Docker pré-compiladas via terminal.
- **`EXPORTAR_PACOTE_NOVO_PC.bat`**: Empacota as imagens locais em `imagens_docker.tar` (778 MB) para transferência via pendrive/rede.
- **`REMOVER_TUDO_AIWHATSAPP.bat`**: Exclui completamente contêineres, redes, volumes e imagens para reinstalação do zero.

---

### 📁 `2_Banco_de_Dados/`
Scripts de administração e acesso ao PostgreSQL:
- **`RESETAR_SENHA_ADMIN.bat`**: Gerenciador interativo de credenciais de administradores com hash bcrypt seguro.
- **`ABRIR_BANCO_TESTE.bat`**: Abre terminal CLI interativo `psql` direto no banco de teste (porta 5435).
- **`CRIAR_ADMIN_EMERGENCIAL.bat`**: Cria ou reseta o usuário `admin@admin.com` com senha `Admin@2026` em 1 clique.

---

### 📁 `3_Ambientes_e_Monitoramento/`
Scripts para controle diário dos microsserviços:
- **`STATUS_SISTEMA.bat`**: Exibe o status em tempo real dos contêineres de Produção e Teste no Docker.
- **`INICIAR_AMBIENTE_TESTE.bat`**: Sobe todos os serviços de teste na faixa de portas 5435 / 3005 / 3705 / 8080.
- **`PARAR_AMBIENTE_TESTE.bat`**: Pausa os contêineres de teste para economizar memória RAM e CPU.
- **`VER_LOGS_TESTE.bat`**: Monitora logs em tempo real da API e Painel Web de testes.

---

### 📁 `4_Deploy_e_Manutencao/`
Scripts de migração segura entre ambientes e backups:
- **`PUBLICAR_TESTE_EM_PRODUCAO.bat`**: Sincroniza schema do banco, rotas do backend e frontend de teste para produção com backup preventivo automático.
- **`CLONAR_PRODUCAO_PARA_TESTE.bat`**: Clona a base de dados real de produção para o ambiente de testes para homologação segura.
- **`RESTAURAR_BACKUP_PRODUCAO.bat`**: Restaura um backup `.sql` de emergência no banco oficial de produção.

---

### 📁 `5_Rede_e_Seguranca_SSL/`
Scripts de certificados digitais e protocolo HTTPS:
- **`GERAR_CERTIFICADO_SSL.bat`**: Gerador automatizado de certificado digital X.509 v3 com Subject Alternative Name (SAN) para IP e DNS.
- **`CONFIGURAR_HTTPS_NGINX.bat`**: Habilita o proxy reverso Nginx com terminação TLS/SSL nas portas 80/443 (produção) ou 8080/8443 (teste).
