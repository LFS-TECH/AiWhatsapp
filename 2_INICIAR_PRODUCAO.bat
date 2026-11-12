@echo off
chcp 65001 >nul
title INICIAR PRODUCAO - WHATSAPP AI
cd /d "%~dp0"
echo Iniciando conteineres de Producao...
docker compose -f prod\docker-compose.yml up -d
echo.
echo Servidor de Producao iniciado!
echo Painel Web: http://localhost:3700
pause
