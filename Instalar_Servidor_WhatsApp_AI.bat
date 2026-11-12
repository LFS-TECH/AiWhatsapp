@echo off
chcp 65001 >nul
title INSTALADOR WEB - WHATSAPP AI
color 0B

:: Garantir que o script executa na pasta onde o .bat esta salvo
cd /d "%~dp0"

echo =====================================================================
echo    WHATSAPP AI - ASSISTENTE WEB DE INSTALACAO (ESTILO GLPI)
echo =====================================================================
echo.
echo [-] Iniciando o servidor web do instalador...
echo [-] O navegador sera aberto automaticamente em http://localhost:5000
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\web_installer.ps1"

if %ERRORLEVEL% neq 0 (
    echo.
    echo [AVISO] O instalador web foi finalizado com o codigo de saida: %ERRORLEVEL%
    pause
)
