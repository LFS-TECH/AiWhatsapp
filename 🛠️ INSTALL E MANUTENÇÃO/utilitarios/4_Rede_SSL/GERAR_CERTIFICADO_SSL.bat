@echo off
chcp 65001 >nul
title GERAR CERTIFICADO DIGITAL SSL / TLS - WHATSAPP AI
color 0B

cd /d "%~dp0..\..\.."

echo =====================================================================
echo    WHATSAPP AI - GERADOR AUTOMATIZADO DE CERTIFICADO DIGITAL SSL
echo =====================================================================
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\🛠️ INSTALL E MANUTENÇÃO\scripts\gerar_certificado_ssl.ps1"

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERRO] Ocorreu uma falha ao gerar o certificado (%ERRORLEVEL%).
    pause
    exit /b %ERRORLEVEL%
)

echo.
pause
