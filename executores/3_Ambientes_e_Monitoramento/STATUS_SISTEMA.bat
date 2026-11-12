@echo off
chcp 65001 >nul
title STATUS DOS AMBIENTES - WHATSAPP AI
color 0A

cd /d "%~dp0..\.."

echo =====================================================================
echo       WHATSAPP AI - STATUS DOS AMBIENTES (PROD vs TESTE)
echo =====================================================================
echo.
echo [1] AMBIENTE DE PRODUCAO (Oficial):
docker ps --filter "label=com.docker.compose.project=whatsapp-ai" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo.
echo [2] AMBIENTE DE TESTE (Faixa 5435 / 3005 / 3705 / 8080):
docker ps --filter "label=com.docker.compose.project=whatsapp-teste" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo.
echo =====================================================================
pause
