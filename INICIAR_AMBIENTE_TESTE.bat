@echo off
chcp 65001 >nul
title INICIAR AMBIENTE DE TESTES - WHATSAPP AI
color 0A

echo =====================================================================
echo       WHATSAPP AI - INICIALIZANDO AMBIENTE DE TESTE
echo =====================================================================
echo.

cd /d "%~dp0"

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

echo [2/3] Subindo contêineres de Teste na faixa dedicada...
docker compose -f teste\docker-compose.yml up -d

echo.
echo [3/3] Aguardando Banco de Testes ficar pronto...
:wait_db
timeout /t 2 >nul
docker exec whatsapp_teste_banco pg_isready -U postgres -d whatsapp_ai_teste >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo Aguardando banco de dados de teste...
    goto wait_db
)

echo.
echo =====================================================================
echo    AMBIENTE DE TESTES PRONTO E OPERANDO! (100%% ISOLADO DE PROD)
echo =====================================================================
echo.
echo  - Painel Web (Nginx Teste):  http://localhost:8080
echo  - Frontend Direto:           http://localhost:3705
echo  - API Central (Backend):      http://localhost:3005
echo  - Banco PostgreSQL Teste:    localhost:5435 (banco: whatsapp_ai_teste)
echo  - Cache Redis Teste:         localhost:6380
echo.
echo  * DICA: Tudo o que você ou o Antigravity modificar no teste fica
echo    salvo na pasta 'teste\' e não afeta o sistema de produção!
echo =====================================================================
echo.
pause
