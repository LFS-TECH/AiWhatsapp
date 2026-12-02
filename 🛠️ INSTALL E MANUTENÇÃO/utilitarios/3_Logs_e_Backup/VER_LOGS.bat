@echo off
chcp 65001 >nul
title LOGS EM TEMPO REAL - HELPZAPAI
color 0B

cd /d "%~dp0..\..\.."

echo =====================================================================
echo          HELPZAPAI - MONITORAMENTO DE LOGS EM TEMPO REAL
echo =====================================================================
echo Acompanhando logs dos microsserviços (ultimas 100 linhas)...
echo Pressione Ctrl + C para encerrar o monitoramento.
echo =====================================================================
echo.

docker compose -f prod\docker-compose.yml logs -f --tail 100
