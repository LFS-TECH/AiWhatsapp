@echo off
chcp 65001 >nul
title STATUS DO SISTEMA - WHATSAPP AI
color 0A

cd /d "%~dp0..\.."

echo =====================================================================
echo                WHATSAPP AI - STATUS DOS MICROSSERVICOS
echo =====================================================================
echo.
echo Contêineres em execução no Docker:
echo.
docker ps --filter "label=com.docker.compose.project=whatsapp-ai" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo.
echo =====================================================================
echo Verificacao individual dos servicos centrais:
echo.
for %%C in (whatsapp_painel_web whatsapp_api_central whatsapp_banco_dados whatsapp_cache_redis whatsapp_nginx_proxy whatsapp_conexao whatsapp_ia_imagens_video whatsapp_ia_texto whatsapp_app_mobile) do (
    docker ps --filter "name=^/%%C$" --format "{{.Names}}: {{.Status}}" | findstr /i "%%C" >nul 2>&1
    if %ERRORLEVEL% equ 0 (
        echo  [ONLINE]  %%C
    ) else (
        echo  [OFFLINE] %%C
    )
)
echo =====================================================================
echo.
pause
