@echo off
chcp 65001 >nul
title Instalador - WhatsApp AI Desktop

echo ========================================================
echo        INSTALAÇÃO DO WHATSAPP AI DESKTOP
echo ========================================================
echo.

set "TARGET_DIR=%LOCALAPPDATA%\Programs\WhatsAppAI"
set "EXE_NAME=WhatsAppAI.exe"
set "ICON_NAME=app.ico"
set "SOURCE_DIR=%~dp0"

echo [1/3] Criando pasta de instalação em:
echo       "%TARGET_DIR%"
if not exist "%TARGET_DIR%" mkdir "%TARGET_DIR%"

echo.
echo [2/3] Copiando arquivos do aplicativo...
copy /Y "%SOURCE_DIR%%EXE_NAME%" "%TARGET_DIR%\" >nul
copy /Y "%SOURCE_DIR%%ICON_NAME%" "%TARGET_DIR%\" >nul

echo.
echo [3/3] Criando atalhos na Área de Trabalho e Menu Iniciar...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell; " ^
  "$desktop = [Environment]::GetFolderPath('Desktop'); " ^
  "$startMenu = [Environment]::GetFolderPath('Programs'); " ^
  "$exePath = Join-Path $env:LOCALAPPDATA 'Programs\WhatsAppAI\WhatsAppAI.exe'; " ^
  "$icoPath = Join-Path $env:LOCALAPPDATA 'Programs\WhatsAppAI\app.ico'; " ^
  "$s1 = $ws.CreateShortcut((Join-Path $desktop 'WhatsApp AI.lnk')); " ^
  "$s1.TargetPath = $exePath; $s1.IconLocation = $icoPath; $s1.Description = 'WhatsApp AI - Painel de Atendimento'; $s1.Save(); " ^
  "$s2 = $ws.CreateShortcut((Join-Path $startMenu 'WhatsApp AI.lnk')); " ^
  "$s2.TargetPath = $exePath; $s2.IconLocation = $icoPath; $s2.Description = 'WhatsApp AI - Painel de Atendimento'; $s2.Save(); "

echo.
echo ========================================================
echo    Instalação concluída com sucesso!
echo    O atalho "WhatsApp AI" já está na sua Área de Trabalho.
echo ========================================================
echo.
pause
