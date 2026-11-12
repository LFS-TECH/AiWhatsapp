@echo off
chcp 65001 >nul
title PARAR AMBIENTE DE TESTES - WHATSAPP AI
color 0E

cd /d "%~dp0..\.."

echo =====================================================================
echo       WHATSAPP AI - PARANDO AMBIENTE DE TESTE
echo =====================================================================
echo.

echo Pausando contêineres de teste para liberar memória RAM e CPU...
docker compose -f teste\docker-compose.yml stop

echo.
echo =====================================================================
echo   AMBIENTE DE TESTES PAUSADO COM SUCESSO!
echo   (Seus dados e alterações continuam salvos com segurança nos volumes)
echo =====================================================================
echo.
pause
