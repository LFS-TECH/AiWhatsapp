@echo off
chcp 65001 >nul
title BAIXAR IMAGENS DOCKER - WHATSAPP AI
color 0B

cd /d "%~dp0..\..\.."

echo =====================================================================
echo    WHATSAPP AI - DOWNLOAD DIRETO DE IMAGENS DOCKER VIA TERMINAL
echo =====================================================================
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\🛠️ INSTALL E MANUTENÇÃO\scripts\baixar_imagens.ps1"

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERRO] O processo foi encerrado com erro (%ERRORLEVEL%).
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo Pressione qualquer tecla para fechar esta janela...
pause >nul
