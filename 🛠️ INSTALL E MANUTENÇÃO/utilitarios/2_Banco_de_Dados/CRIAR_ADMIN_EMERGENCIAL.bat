@echo off
chcp 65001 >nul
title CRIAR ADMIN EMERGENCIAL - WHATSAPP AI
color 0A

cd /d "%~dp0..\..\.."

echo =====================================================================
echo    WHATSAPP AI - CRIACAO RAPIDA DE ADMINISTRADOR EMERGENCIAL
echo =====================================================================
echo.

set API_CONTAINER=
for /f "tokens=*" %%i in ('docker ps --filter "name=api_central" --format "{{.Names}}"') do set API_CONTAINER=%%i
if "%API_CONTAINER%"=="" (
    for /f "tokens=*" %%i in ('docker ps --filter "name=api" --format "{{.Names}}"') do set API_CONTAINER=%%i
)

if "%API_CONTAINER%"=="" (
    color 0C
    echo [ERRO] A API Central precisa estar rodando para cadastrar o admin.
    echo Inicie o sistema antes de executar este script.
    pause
    exit /b 1
)

set /p ADMIN_EMAIL="E-mail do administrador [admin@admin.com]: "
if "%ADMIN_EMAIL%"=="" set ADMIN_EMAIL=admin@admin.com
set /p ADMIN_PASS="Digite uma senha forte (ou Enter para gerar aleatoria): "

echo [+] Gravando usuario emergencial no banco...
docker exec -i -e ADMIN_EMAIL="%ADMIN_EMAIL%" -e ADMIN_PASS="%ADMIN_PASS%" %API_CONTAINER% node -e "const { PrismaClient } = require('@prisma/client'); const bcrypt = require('bcryptjs'); const crypto = require('crypto'); const p = new PrismaClient(); async function run() { const email = process.env.ADMIN_EMAIL || 'admin@admin.com'; const rawPass = (process.env.ADMIN_PASS || '').trim() || crypto.randomBytes(12).toString('base64url'); const hash = await bcrypt.hash(rawPass, 10); await p.user.upsert({ where: { email }, update: { passwordHash: hash, active: true, role: 'ADMIN', mustChangePassword: true }, create: { email, name: 'Administrador TI', passwordHash: hash, active: true, role: 'ADMIN', mustChangePassword: true } }); console.log('   [SUCESSO] Login: ' + email); console.log('   [SUCESSO] Senha temporaria: ' + rawPass); process.exit(0); } run().catch(e => { console.error('   [ERRO]:', e.message); process.exit(1); });"

echo.
pause
