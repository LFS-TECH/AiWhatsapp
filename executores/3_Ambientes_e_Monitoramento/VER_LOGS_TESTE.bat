@echo off
chcp 65001 >nul
title LOGS EM TEMPO REAL - AMBIENTE DE TESTE
color 0E

cd /d "%~dp0..\.."

echo =====================================================================
echo    WHATSAPP AI - MONITORAMENTO DE LOGS (TESTE)
echo =====================================================================
echo Acompanhando logs da API de Teste e Painel Web...
echo Pressione Ctrl + C para encerrar.
echo =====================================================================
echo.

docker compose -f teste\docker-compose.yml logs -f api_central painel_web
