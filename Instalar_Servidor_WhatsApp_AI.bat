@echo off
chcp 65001 >nul
title INSTALADOR DO SERVIDOR WHATSAPP AI
color 0A

:: Garantir que o script executa na pasta onde o .bat esta salvo
cd /d "%~dp0"

echo =====================================================================
echo    INICIANDO MOTOR DO INSTALADOR DO SERVIDOR WHATSAPP AI...
echo =====================================================================
echo.

:: Executa o script PowerShell ignorando restricoes de politica de execucao local
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\setup_inicial.ps1"

if %ERRORLEVEL% neq 0 (
    echo.
    echo [AVISO] O instalador foi finalizado com o codigo de saida: %ERRORLEVEL%
    pause
)
