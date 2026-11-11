@echo off
chcp 65001 >nul
echo =====================================================================
echo    WHATSAPP AI - RESTAURACAO E INICIALIZACAO AUTOMATICA
echo =====================================================================
echo.

:: Detectar se o script esta dentro da subpasta 'migracao' ou na raiz
if exist "dados" (
    set "MIGRACAO_DIR=."
    set "ROOT_DIR=.."
) else if exist "migracao\dados" (
    set "MIGRACAO_DIR=migracao"
    set "ROOT_DIR=."
) else (
    set "MIGRACAO_DIR=."
    set "ROOT_DIR=."
)

echo [1/6] Verificando Docker...
docker --version >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERRO] Docker nao esta instalado ou nao esta em execucao!
    echo Por favor, abra o Docker Desktop e tente novamente.
    pause
    exit /b 1
)

:: Carregar imagens pré-compiladas se existirem (evita erro de falta de código-fonte)
if exist "%MIGRACAO_DIR%\dados\imagens_docker.tar" (
    echo.
    echo [2/6] Carregando imagens Docker pré-compiladas (Plug ^& Play)...
    echo Isso importa todos os servicos sem precisar de compilacao nem codigo-fonte!
    docker load -i "%MIGRACAO_DIR%\dados\imagens_docker.tar"
) else (
    echo.
    echo [2/6] Arquivo de imagens pre-compiladas nao encontrado, usando imagens locais/build.
)

:: Garantir que o docker-compose.yml e .env estejam no diretorio correto
if not exist "%ROOT_DIR%\docker-compose.yml" (
    if exist "%MIGRACAO_DIR%\docker-compose.yml" (
        copy "%MIGRACAO_DIR%\docker-compose.yml" "%ROOT_DIR%\docker-compose.yml" >nul
    )
)
if not exist "%ROOT_DIR%\.env" (
    if exist "%MIGRACAO_DIR%\.env" (
        copy "%MIGRACAO_DIR%\.env" "%ROOT_DIR%\.env" >nul
    )
)

echo.
echo [3/6] Restaurando arquivos de Storage (audios e imagens)...
if exist "%MIGRACAO_DIR%\dados\storage" (
    if not exist "%ROOT_DIR%\storage" mkdir "%ROOT_DIR%\storage"
    xcopy /E /I /Y "%MIGRACAO_DIR%\dados\storage" "%ROOT_DIR%\storage" >nul
)

echo.
echo [4/6] Subindo os conteineres no Docker...
cd "%ROOT_DIR%"
docker compose up -d

echo.
echo [5/6] Aguardando o Banco de Dados PostgreSQL inicializar...
:wait_db
timeout /t 3 >nul
docker exec whatsapp_banco_dados pg_isready -U postgres -d whatsapp_ai >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Aguardando banco de dados ficar pronto...
    goto wait_db
)
echo Banco de Dados PostgreSQL pronto!

echo.
echo [6/6] Restaurando Sessao do WhatsApp e Dados do Banco...
if exist "%MIGRACAO_DIR%\dados\whatsapp_session" (
    echo Copiando sessao do WhatsApp para o conteiner...
    docker cp "%MIGRACAO_DIR%\dados\whatsapp_session\." whatsapp_conexao:/data/session/
    docker restart whatsapp_conexao >nul
)

if exist "%MIGRACAO_DIR%\dados\backup_banco.sql" (
    echo Restaurando tabelas e registros do banco de dados...
    docker cp "%MIGRACAO_DIR%\dados\backup_banco.sql" whatsapp_banco_dados:/tmp/backup_banco.sql
    docker exec whatsapp_banco_dados psql -U postgres -d whatsapp_ai -f /tmp/backup_banco.sql >nul 2>&1
    echo Banco de dados restaurado com sucesso!
)

echo.
echo Reiniciando API Central para sincronizar conexoes...
docker restart whatsapp_api_central >nul

echo.
echo =====================================================================
echo    SISTEMA RESTAURADO E EM OPERACAO COM SUCESSO!
echo =====================================================================
echo.
echo  - Painel Web (Atendimento):   http://localhost:3700
echo  - API Central (Backend):       http://localhost:3001
echo  - Microservico WhatsApp:       http://localhost:3002
echo.
echo Usuario Admin Padrao: admin@admin  /  Senha: admin (ou conforme seu banco)
echo.
pause
