@echo off
chcp 65001 >nul
title CRIAR ADMIN EMERGENCIAL - WHATSAPP AI
color 0A

cd /d "%~dp0..\.."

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

echo [+] Gravando usuario emergencial no banco...
docker exec -i %API_CONTAINER% node -e "const { PrismaClient } = require('@prisma/client'); const bcrypt = require('bcryptjs'); const p = new PrismaClient(); async function run() { const hash = await bcrypt.hash('Admin@2026', 10); await p.user.upsert({ where: { email: 'admin@admin.com' }, update: { password: hash, active: true, role: 'ADMIN' }, create: { email: 'admin@admin.com', name: 'Administrador TI', password: hash, active: true, role: 'ADMIN' } }); console.log('   [SUCESSO] Usuario admin@admin.com criado com senha Admin@2026'); process.exit(0); } run().catch(e => { console.error('   [ERRO]:', e.message); process.exit(1); });"

echo.
echo =====================================================================
echo    ACESSO LIBERADO:
echo      Login: admin@admin.com
echo      Senha: Admin@2026
echo =====================================================================
echo.
pause
