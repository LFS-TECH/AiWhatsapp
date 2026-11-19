@echo off
chcp 65001 >nul
title ATIVAR E CONFIGURAR HTTPS NO NGINX - WHATSAPP AI
color 0B

cd /d "%~dp0..\.."

echo =====================================================================
echo    WHATSAPP AI - CONFIGURAR E ATIVAR HTTPS NO REVERSE PROXY NGINX
echo =====================================================================
echo.

if not exist "prod\ssl\aiwatsapp.crt" (
    echo [AVISO] Certificado digital SSL nao encontrado em 'prod\ssl\aiwatsapp.crt'!
    echo.
    echo Gerando certificado digital corporativo automaticamente agora...
    call "executores\5_Rede_e_Seguranca_SSL\GERAR_CERTIFICADO_SSL.bat"
)

if not exist "prod\ssl\aiwatsapp.crt" (
    echo [ERRO] Certificado ausente em 'prod\ssl\aiwatsapp.crt'. Operacao abortada.
    pause
    exit /b 1
)

echo.
echo [+] Reiniciando whatsapp_nginx_proxy para carregar os certificados SSL...
docker compose -f prod\docker-compose.yml restart nginx_proxy

echo.
echo [-] Executando diagnostico completo com metricas reais...
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "executores\3_Ambientes_e_Monitoramento\diagnostico_metricas_reais.ps1"

echo.
pause
