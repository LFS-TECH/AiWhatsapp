@echo off
chcp 65001 >nul
title PARAR SISTEMA - WHATSAPP AI
color 0E

cd /d "%~dp0..\.."

echo =====================================================================
echo                WHATSAPP AI - PARANDO O SISTEMA
echo =====================================================================
echo.

echo Pausando contêineres do sistema para liberar memória RAM e CPU...
docker compose -f prod\docker-compose.yml stop

echo.
echo =====================================================================
echo             SISTEMA WHATSAPP AI PAUSADO COM SUCESSO!
echo    (Seus dados e configurações continuam salvos com segurança nos volumes)
echo =====================================================================
echo.
pause
