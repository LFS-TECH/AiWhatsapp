@echo off
chcp 65001 >nul
title Instalador - HelpZapAi Desktop

echo ========================================================
echo          INSTALAÇÃO DO HELPZAPAI DESKTOP
echo ========================================================
echo.

set "TARGET_DIR=%LOCALAPPDATA%\Programs\HelpZapAi"
set "LEGACY_DIR=%LOCALAPPDATA%\Programs\WhatsAppAI"
set "EXE_NAME=HelpZapAi.exe"
set "ICON_NAME=app.ico"
set "SOURCE_DIR=%~dp0"

if exist "%LEGACY_DIR%" rmdir /S /Q "%LEGACY_DIR%" >nul 2>&1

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
  "$oldDesktop = Join-Path $desktop 'WhatsApp AI.lnk'; if (Test-Path $oldDesktop) { Remove-Item -Force $oldDesktop -ErrorAction SilentlyContinue }; " ^
  "$oldStart = Join-Path $startMenu 'WhatsApp AI.lnk'; if (Test-Path $oldStart) { Remove-Item -Force $oldStart -ErrorAction SilentlyContinue }; " ^
  "$exePath = Join-Path $env:LOCALAPPDATA 'Programs\HelpZapAi\HelpZapAi.exe'; " ^
  "$icoPath = Join-Path $env:LOCALAPPDATA 'Programs\HelpZapAi\app.ico'; " ^
  "$s1 = $ws.CreateShortcut((Join-Path $desktop 'HelpZapAi.lnk')); " ^
  "$s1.TargetPath = $exePath; $s1.IconLocation = $icoPath; $s1.Description = 'HelpZapAi - Painel de Atendimento'; $s1.Save(); " ^
  "$s2 = $ws.CreateShortcut((Join-Path $startMenu 'HelpZapAi.lnk')); " ^
  "$s2.TargetPath = $exePath; $s2.IconLocation = $icoPath; $s2.Description = 'HelpZapAi - Painel de Atendimento'; $s2.Save(); "

echo.
echo ========================================================
echo    Instalação concluída com sucesso!
echo    O atalho "HelpZapAi" já está na sua Área de Trabalho.
echo ========================================================
echo.
pause