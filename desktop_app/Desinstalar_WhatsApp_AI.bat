@echo off
chcp 65001 >nul
title Desinstalar - WhatsApp AI Desktop

echo Desinstalando WhatsApp AI Desktop...

set "TARGET_DIR=%LOCALAPPDATA%\Programs\WhatsAppAI"
set "DESKTOP_LNK=%USERPROFILE%\Desktop\WhatsApp AI.lnk"
set "START_LNK=%APPDATA%\Microsoft\Windows\Start Menu\Programs\WhatsApp AI.lnk"

if exist "%DESKTOP_LNK%" del /F /Q "%DESKTOP_LNK%"
if exist "%START_LNK%" del /F /Q "%START_LNK%"
if exist "%TARGET_DIR%" rmdir /S /Q "%TARGET_DIR%"

echo WhatsApp AI removido com sucesso.
pause
