@echo off
chcp 65001 >nul
title INICIAR SISTEMA - WHATSAPP AI
color 0A

cd /d "%~dp0..\.."

echo =====================================================================
echo              WHATSAPP AI - INICIALIZANDO O SISTEMA
echo =====================================================================
echo.

echo [1/3] Verificando Docker...
docker --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERRO] O Docker não está aberto ou em execução.
    echo Por favor, abra o Docker Desktop e tente novamente.
    echo.
    pause
    exit /b 1
)

echo [2/3] Subindo microsserviços do WhatsApp AI...
docker compose -f prod\docker-compose.yml up -d

echo.
echo [3/3] Aguardando Banco de Dados PostgreSQL ficar pronto...
:wait_db
timeout /t 2 >nul
docker exec whatsapp_banco_dados pg_isready -U postgres -d whatsapp_ai >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo Aguardando inicialização do banco de dados...
    goto wait_db
)

echo.
echo =====================================================================
echo            SISTEMA WHATSAPP AI PRONTO E OPERACIONAL!
echo =====================================================================
echo.
echo  - Painel Web (Frontend):      http://localhost:3700
echo  - Proxy Reverso Nginx:        http://localhost (ou https://localhost)
echo  - API Central (Backend):      http://localhost:3001
echo  - Banco PostgreSQL:           127.0.0.1:5434 (banco: whatsapp_ai)
echo  - Cache Redis:                127.0.0.1:6379
echo  - WhatsApp Gateway:           http://localhost:3002
echo.
echo =====================================================================
pause
