@echo off
chcp 65001 >nul
title GERENCIADOR DE USUARIOS E SENHAS - WHATSAPP AI
color 0B

cd /d "%~dp0..\.."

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
echo   [1] Definir/Criar "admin@admin.com" com senha "Admin@2026"
echo   [2] Definir/Criar "teste@teste" com senha "admin123"
echo   [3] Definir E-mail e Senha personalizados
echo   [4] Apenas sair
echo.
set /p OPCAO="Escolha uma opcao (1-4) [Padrao: 1]: "

if "%OPCAO%"=="" set OPCAO=1
if "%OPCAO%"=="4" exit /b 0

set USER_EMAIL=admin@admin.com
set USER_PASS=Admin@2026

if "%OPCAO%"=="2" (
    set USER_EMAIL=teste@teste
    set USER_PASS=admin123
)

if "%OPCAO%"=="3" (
    echo.
    set /p USER_EMAIL="Digite o e-mail desejado: "
    set /p USER_PASS="Digite a nova senha desejada: "
)

echo.
echo [+] Aplicando configuracao para '%USER_EMAIL%'...

docker exec -i %API_CONTAINER% node -e "const { PrismaClient } = require('@prisma/client'); const bcrypt = require('bcryptjs'); const p = new PrismaClient(); async function run() { const email = '%USER_EMAIL%'; const pass = '%USER_PASS%'; const hash = await bcrypt.hash(pass, 10); await p.user.upsert({ where: { email }, update: { password: hash, active: true, role: 'ADMIN' }, create: { email, name: 'Administrador TI', password: hash, active: true, role: 'ADMIN' } }); console.log('   [SUCESSO] Usuario atualizado com sucesso no banco!'); process.exit(0); } run().catch(e => { console.error('   [ERRO]:', e.message); process.exit(1); });"

if %ERRORLEVEL% equ 0 (
    color 0A
    echo.
    echo =====================================================================
    echo    CREDENCIAIS ATUALIZADAS COM SUCESSO!
    echo =====================================================================
    echo.
    echo   E-mail: %USER_EMAIL%
    echo   Senha:  %USER_PASS%
    echo.
    echo Voce ja pode fazer login no painel web com esses dados.
) else (
    color 0C
    echo.
    echo [ERRO] Falha ao atualizar credenciais.
)

echo.
pause
