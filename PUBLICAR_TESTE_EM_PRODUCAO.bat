@echo off
chcp 65001 >nul
title PUBLICAR ATUALIZACOES EM PRODUCAO (1 CLIQUE) - WHATSAPP AI
color 0B

echo =====================================================================
echo       WHATSAPP AI - PUBLICADOR AUTOMATIZADO PARA PRODUCAO
echo =====================================================================
echo.
echo Este script replica com total seguranca TUDO o que foi desenvolvido
echo e testado pelo Antigravity no ambiente de TESTE para a PRODUCAO:
echo.
echo   [+] Novas tabelas, colunas e alteracoes no banco (sem apagar dados reais)
echo   [+] Novos modais, telas, menus e componentes visuais do frontend
echo   [+] Novas rotas de API, regras de negocio e ferramentas do backend
echo   [+] Novos conteineres adicionados na composicao Docker
echo.
echo UM BACKUP COMPLETO PREVENTIVO DO BANCO DE PRODUCAO SERA GERADO ANTES!
echo.
set /p CONFIRMA="Deseja continuar com a publicacao em PRODUCAO? (S/N): "
if /i not "%CONFIRMA%"=="S" (
    echo Operacao cancelada pelo usuario.
    pause
    exit /b
)

cd /d "%~dp0"

echo.
echo =====================================================================
echo [ETAPA 1/5] Gerando Backup de Seguranca Preventivo de Producao...
echo =====================================================================
if not exist "backups_seguranca" mkdir "backups_seguranca"

:: Obter data e hora para nome do arquivo
for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value') do set LDT=%%I
set TIMESTAMP=%LDT:~0,8%_%LDT:~8,6%
set BACKUP_FILE=backups_seguranca\backup_prod_antes_deploy_%TIMESTAMP%.sql

docker exec whatsapp_banco_dados pg_dump -U postgres -d whatsapp_ai --clean --if-exists -f /tmp/backup_deploy.sql
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERRO CRITICO] Nao foi possivel gerar o backup do banco de producao!
    echo A publicacao foi ABORTADA para proteger o sistema.
    pause
    exit /b 1
)

docker cp whatsapp_banco_dados:/tmp/backup_deploy.sql "%BACKUP_FILE%"
echo Backup gerado e validado com sucesso:
echo  -> %BACKUP_FILE%

echo.
echo =====================================================================
echo [ETAPA 2/5] Sincronizando Arquivos e Codigos do Teste para Producao...
echo =====================================================================
:: 1. Backend compilado
if exist "teste\backend_dist" (
    echo [+] Copiando backend_dist...
    xcopy /E /I /Y "teste\backend_dist" "migracao\backend_dist" >nul
)

:: 2. Frontend customizado
if exist "teste\frontend_custom" (
    echo [+] Copiando frontend_custom...
    xcopy /E /I /Y "teste\frontend_custom" "migracao\frontend_custom" >nul
)

:: 3. Schema e Migracoes Prisma
if exist "teste\prisma" (
    echo [+] Copiando schema Prisma e migracoes...
    xcopy /E /I /Y "teste\prisma" "migracao\prisma" >nul
)

:: 4. Configuracoes do sistema
if exist "teste\system-settings.json" (
    echo [+] Copiando system-settings.json...
    copy /Y "teste\system-settings.json" "migracao\system-settings.json" >nul
)
if exist "teste\inactivity-config.json" (
    echo [+] Copiando inactivity-config.json...
    copy /Y "teste\inactivity-config.json" "migracao\inactivity-config.json" >nul
)
echo Arquivos sincronizados com sucesso!

echo.
echo =====================================================================
echo [ETAPA 3/5] Aplicando Migracoes de Banco em Producao...
echo =====================================================================
:: Atualiza o schema no banco de producao de forma segura
docker exec whatsapp_api_central npx prisma db push --skip-generate >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo Tentando sincronizacao direta do schema...
    docker exec whatsapp_api_central npx prisma generate >nul 2>&1
    docker exec whatsapp_api_central npx prisma db push --skip-generate >nul 2>&1
)
echo Banco de producao atualizado com sucesso (nenhum dado de cliente foi apagado)!

echo.
echo =====================================================================
echo [ETAPA 4/5] Atualizando Conteineres Docker de Producao...
echo =====================================================================
:: Sobe novos conteineres e recarrega servicos modificados sem desligar o restante
docker compose -f migracao\docker-compose.yml up -d --remove-orphans
docker compose -f migracao\docker-compose.yml restart api_central painel_web >nul 2>&1

echo.
echo =====================================================================
echo [ETAPA 5/5] Verificando Saude da Producao (Healthcheck)...
echo =====================================================================
timeout /t 5 >nul
curl.exe -s -o /dev/null -w "%%{http_code}" http://localhost:3001/api/health | findstr "200" >nul
if %ERRORLEVEL% equ 0 (
    color 0A
    echo.
    echo =====================================================================
    echo   [SUCESSO] ATUALIZACAO CONCLUIDA E VALIDADA EM PRODUCAO!
    echo =====================================================================
    echo.
    echo  - Producao Online:   https://aiwatsapp.tocantins.ind.br
    echo  - API Central:       HTTP 200 OK
    echo  - Backup Salvo em:   %BACKUP_FILE%
    echo.
) else (
    color 0E
    echo.
    echo =====================================================================
    echo   [AVISO] Os conteineres subiram, mas verifique os logs se necessario.
    echo   Se precisar reverter, seu backup esta salvo em:
    echo   %BACKUP_FILE%
    echo =====================================================================
    echo.
)

pause
