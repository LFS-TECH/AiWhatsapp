@echo off
chcp 65001 >nul
title GERENCIADOR DE USUARIOS E SENHAS - WHATSAPP AI
color 0B

echo =====================================================================
echo       WHATSAPP AI - GERENCIADOR DE USUARIOS ADMINISTRATIVOS
echo =====================================================================
echo.

:: Detectar container da API Central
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
echo   [1] Definir/Criar "teste@teste" com senha "admin123"
echo   [2] Definir/Criar "admin@tocantins.ind.br" com senha "admin123"
echo   [3] Definir E-mail e Senha personalizados
echo   [4] Apenas sair
echo.
set /p OPCAO="Escolha uma opcao (1-4) [Padrao: 1]: "

if "%OPCAO%"=="" set OPCAO=1
if "%OPCAO%"=="4" exit /b 0

set USER_EMAIL=teste@teste
set USER_PASS=admin123
set USER_NAME=Administrador Teste

if "%OPCAO%"=="1" (
    set USER_EMAIL=teste@teste
    set USER_PASS=admin123
    set USER_NAME=Administrador Teste
)
if "%OPCAO%"=="2" (
    set USER_EMAIL=admin@tocantins.ind.br
    set USER_PASS=admin123
    set USER_NAME=Administrador TI
)
if "%OPCAO%"=="3" (
    echo.
    set /p USER_EMAIL="Digite o e-mail: "
    set /p USER_PASS="Digite a nova senha: "
    set /p USER_NAME="Digite o nome completo [Padrao: Administrador]: "
)

echo.
echo [-] Atualizando credenciais no banco de dados...

docker exec -i -e TARGET_EMAIL="%USER_EMAIL%" -e TARGET_PASS="%USER_PASS%" -e TARGET_NAME="%USER_NAME%" %API_CONTAINER% node -e "const { PrismaClient } = require('@prisma/client'); const bcrypt = require('bcryptjs'); const p = new PrismaClient(); (async () => { const hash = await bcrypt.hash(process.env.TARGET_PASS, 10); const email = (process.env.TARGET_EMAIL || '').toLowerCase().trim(); const name = process.env.TARGET_NAME || 'Administrador'; const user = await p.user.upsert({ where: { email }, update: { passwordHash: hash, name, role: 'ADMIN', active: true }, create: { email, name, passwordHash: hash, role: 'ADMIN', active: true } }); console.log('SUCCESS:' + user.email); process.exit(0); })().catch(err => { console.error('FAIL:' + err.message); process.exit(1); });"

if %ERRORLEVEL% EQU 0 (
    color 0A
    echo.
    echo =====================================================================
    echo            CREDENCIAIS CONFIGURADAS COM SUCESSO!
    echo =====================================================================
    echo.
    echo  E-mail: %USER_EMAIL%
    echo  Senha:  %USER_PASS%
    echo.
    echo Agora acesse o painel no navegador e efetue o login com esses dados.
    echo =====================================================================
) else (
    color 0C
    echo.
    echo [ERRO] Nao foi possivel atualizar o usuario. Verifique os logs acima.
)

echo.
pause
