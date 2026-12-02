@echo off
chcp 65001 >nul
title Desinstalar - HelpZapAi Desktop

echo Desinstalando HelpZapAi Desktop...

set "TARGET_DIR=%LOCALAPPDATA%\Programs\HelpZapAi"
set "LEGACY_DIR=%LOCALAPPDATA%\Programs\WhatsAppAI"
set "DESKTOP_LNK=%USERPROFILE%\Desktop\HelpZapAi.lnk"
set "START_LNK=%APPDATA%\Microsoft\Windows\Start Menu\Programs\HelpZapAi.lnk"
set "LEGACY_DESKTOP_LNK=%USERPROFILE%\Desktop\WhatsApp AI.lnk"
set "LEGACY_START_LNK=%APPDATA%\Microsoft\Windows\Start Menu\Programs\WhatsApp AI.lnk"

if exist "%DESKTOP_LNK%" del /F /Q "%DESKTOP_LNK%"
if exist "%START_LNK%" del /F /Q "%START_LNK%"
if exist "%LEGACY_DESKTOP_LNK%" del /F /Q "%LEGACY_DESKTOP_LNK%"
if exist "%LEGACY_START_LNK%" del /F /Q "%LEGACY_START_LNK%"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=[Environment]::GetFolderPath('Desktop'); $p=[Environment]::GetFolderPath('Programs'); foreach($f in @('HelpZapAi.lnk','WhatsApp AI.lnk')){ foreach($dir in @($d,$p)){ $t=Join-Path $dir $f; if(Test-Path $t){ Remove-Item -Force $t -ErrorAction SilentlyContinue } } }" >nul 2>&1
if exist "%TARGET_DIR%" rmdir /S /Q "%TARGET_DIR%"
if exist "%LEGACY_DIR%" rmdir /S /Q "%LEGACY_DIR%"

echo HelpZapAi removido com sucesso.
pause