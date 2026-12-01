@echo off
chcp 65001 >nul
title GERENCIADOR DE USUARIOS E SENHAS - WHATSAPP AI
color 0B

cd /d "%~dp0..\..\.."

echo =====================================================================
echo       WHATSAPP AI - GERENCIADOR DE USUARIOS ADMINISTRATIVOS
echo =====================================================================
echo.

set API_CONTAINER=
for /f "tokens=*" %%i in ('docker ps --filter "name=api_central" --format "{{.Names}}"') do set API_CONTAINER=%%i
if "%API_CONTAINER%"=="" (
    for /f "tokens=*" %%i in ('docker ps --filter "name=api" --format "{{.Names}}"') do set API_CONTAINER=%%i
)

if "%API_CONTAINER%"=="" (
    color 0C
    echo [ERRO] Nenhum container da API Central foi encontrado rodando!
    echo Verifique se os containeres estao ativos com o comando: docker ps
    echo.
    pause
    exit /b 1
)

echo [+] Container detectado: %API_CONTAINER%
echo.
echo ---------------------------------------------------------------------
echo  LISTA DE USUARIOS CADASTRADOS NO BANCO:
echo ---------------------------------------------------------------------

docker exec -i %API_CONTAINER% node -e "const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient(); p.user.findMany({ select: { id: true, email: true, name: true, role: true, active: true } }).then(u => { if(u.length === 0) { console.log('   (Nenhum usuario encontrado no banco de dados)'); } else { u.forEach(x => console.log('   * Email: ' + x.email + ' | Nome: ' + x.name + ' | Cargo: ' + x.role + ' | Ativo: ' + x.active)); } process.exit(0); }).catch(e => { console.error('   Erro ao consultar banco:', e.message); process.exit(1); });"

echo ---------------------------------------------------------------------
echo.
echo O que voce deseja fazer?
echo.
echo   [1] Definir E-mail e Senha para Administrador (com troca obrigatoria no proximo login)
echo   [2] Gerar senha temporaria aleatoria para um Administrador
echo   [3] Apenas sair
echo.
set /p OPCAO="Escolha uma opcao (1-3) [Padrao: 1]: "

if "%OPCAO%"=="" set OPCAO=1
if "%OPCAO%"=="3" exit /b 0

set /p USER_EMAIL="Digite o e-mail desejado [admin@admin.com]: "
if "%USER_EMAIL%"=="" set USER_EMAIL=admin@admin.com

set USER_PASS=
if "%OPCAO%"=="1" (
    set /p USER_PASS="Digite a nova senha desejada: "
)

echo.
echo [+] Aplicando configuracao para '%USER_EMAIL%'...

docker exec -i -e USER_EMAIL="%USER_EMAIL%" -e USER_PASS="%USER_PASS%" %API_CONTAINER% node -e "const { PrismaClient } = require('@prisma/client'); const bcrypt = require('bcryptjs'); const crypto = require('crypto'); const p = new PrismaClient(); async function run() { const email = process.env.USER_EMAIL || 'admin@admin.com'; const pass = (process.env.USER_PASS || '').trim() || crypto.randomBytes(12).toString('base64url'); const hash = await bcrypt.hash(pass, 10); await p.user.upsert({ where: { email }, update: { passwordHash: hash, active: true, role: 'ADMIN', mustChangePassword: true }, create: { email, name: 'Administrador TI', passwordHash: hash, active: true, role: 'ADMIN', mustChangePassword: true } }); console.log('   [SUCESSO] Usuario atualizado com sucesso no banco!'); console.log('   E-mail: ' + email); console.log('   Senha:  ' + pass); process.exit(0); } run().catch(e => { console.error('   [ERRO]:', e.message); process.exit(1); });"

if %ERRORLEVEL% equ 0 (
    color 0A
    echo.
    echo =====================================================================
    echo    CREDENCIAIS ATUALIZADAS COM SUCESSO!
    echo =====================================================================
    echo.
    echo Voce ja pode fazer login no painel web com os dados exibidos acima.
) else (
    color 0C
    echo.
    echo [ERRO] Falha ao atualizar credenciais.
)

echo.
pause
