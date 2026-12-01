@echo off
chcp 65001 >nul
title CONFIGURAR NGINX E HTTPS - WHATSAPP AI
cd /d "%~dp0.."
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\🛠️ INSTALL E MANUTENÇÃO\scripts\configurar_nginx_https.ps1"
pause
