@echo off
chcp 65001 >nul
title INICIAR SISTEMA - WHATSAPP AI
color 0A

cd /d "%~dp0..\.."

echo =====================================================================
echo              WHATSAPP AI - INICIALIZANDO O SISTEMA
echo =====================================================================
echo.

echo [1/4] Verificando Docker Engine...
docker --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERRO] O Docker não está aberto ou em execução.
    echo Por favor, abra o Docker Desktop e tente novamente.
    echo.
    pause
    exit /b 1
)

echo [2/4] Verificando Certificados SSL do Proxy Nginx...
if not exist "prod\ssl\aiwatsapp.crt" (
    echo [AVISO] Certificado SSL ausente em prod\ssl\ (primeira execucao nesta maquina).
    echo [-] Gerando certificado SSL corporativo automaticamente via Docker...
    if not exist "prod\ssl" mkdir "prod\ssl"
    docker run --rm -v "%CD%\prod\ssl:/ssl" alpine sh -c "apk add --no-cache openssl >/dev/null 2>&1 && openssl req -x509 -nodes -days 1825 -newkey rsa:2048 -keyout /ssl/aiwatsapp.key -out /ssl/aiwatsapp.crt -subj '/C=BR/ST=SP/L=SaoPaulo/O=Central WhatsApp IA/OU=TI/CN=localhost' -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1'" >nul 2>&1
    if exist "prod\ssl\aiwatsapp.crt" (
        echo [OK] Certificado SSL gerado com sucesso em prod\ssl\aiwatsapp.crt!
    ) else (
        echo [AVISO] Nao foi possivel auto-gerar certificado via Alpine. Nginx pode exigir configuracao manual.
    )
) else (
    echo [OK] Certificado SSL encontrado em prod\ssl\aiwatsapp.crt
)

echo.
echo [3/4] Subindo microsserviços do WhatsApp AI...
docker compose -f prod\docker-compose.yml up -d

echo.
echo [4/4] Aguardando Banco de Dados PostgreSQL ficar pronto...
:wait_db
timeout /t 2 >nul
docker exec whatsapp_banco_dados pg_isready -U postgres -d whatsapp_ai >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo Aguardando inicialização do banco de dados...
    goto wait_db
)

echo.
echo =====================================================================
echo    SISTEMA INICIALIZADO! EXECUTANDO DIAGNOSTICO DE METRICAS REAIS
echo =====================================================================
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "executores\3_Ambientes_e_Monitoramento\diagnostico_metricas_reais.ps1"

echo.
pause
