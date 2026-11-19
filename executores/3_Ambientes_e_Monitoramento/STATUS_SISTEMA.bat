@echo off
chcp 65001 >nul
title STATUS DO SISTEMA COM METRICAS REAIS - WHATSAPP AI
color 0B

cd /d "%~dp0..\.."

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "executores\3_Ambientes_e_Monitoramento\diagnostico_metricas_reais.ps1"

echo.
pause
