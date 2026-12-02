@echo off
chcp 65001 >nul
title STATUS E DIAGNOSTICO - HELPZAPAI
color 0B

cd /d "%~dp0.."

powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\🛠️ INSTALL E MANUTENÇÃO\scripts\diagnostico_metricas_reais.ps1"

echo.
pause
