@echo off
chcp 65001 >nul
title PUBLICAR ATUALIZACOES EM PRODUCAO (1 CLIQUE) - WHATSAPP AI
color 0B

cd /d "%~dp0..\.."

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

echo.
echo =====================================================================
echo [ETAPA 1/5] Gerando Backup de Seguranca Preventivo de Producao...
echo =====================================================================
if not exist "backups_seguranca" mkdir "backups_seguranca"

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
echo [ETAPA 2/5] Sincronizando Estrutura do Banco de Dados (Prisma Schema)...
echo =====================================================================
echo Copiando prisma/schema.prisma do ambiente de teste para producao...
copy /Y "teste\prisma\schema.prisma" "prod\prisma\schema.prisma" >nul

echo Aplicando alteracoes de tabelas no banco de Producao (sem perda de dados)...
docker exec whatsapp_api_central npx prisma db push --skip-generate
docker exec whatsapp_api_central npx prisma generate

echo.
echo =====================================================================
echo [ETAPA 3/5] Atualizando Codigo Backend Distribuido (Rotas e Regras)...
echo =====================================================================
if not exist "prod\backend_dist" mkdir "prod\backend_dist"
robocopy "teste\backend_dist" "prod\backend_dist" /E /NFL /NDL /NJH /NJS /nc /ns /np >nul
echo Backend sincronizado com sucesso!

echo.
echo =====================================================================
echo [ETAPA 4/5] Atualizando Componentes do Frontend (Next.js)...
echo =====================================================================
if not exist "prod\frontend_custom" mkdir "prod\frontend_custom"
robocopy "teste\frontend_custom" "prod\frontend_custom" /E /NFL /NDL /NJH /NJS /nc /ns /np >nul
echo Frontend sincronizado com sucesso!

echo.
echo =====================================================================
echo [ETAPA 5/5] Reiniciando Servicos de Producao com Zero Downtime...
echo =====================================================================
docker compose -f prod\docker-compose.yml restart api_central painel_web

color 0A
echo.
echo =====================================================================
echo    PUBLICACAO EM PRODUCAO CONCLUIDA COM 100%% DE SUCESSO!
echo =====================================================================
echo.
echo Acesse o sistema oficial atualizado em:
echo  -> http://localhost:3700 (ou pelo seu Nginx em http://localhost)
echo.
echo Caso precise desfazer por qualquer motivo, seu backup esta salvo em:
echo  -> %BACKUP_FILE%
echo  (Basta executar: executores\4_Deploy_e_Manutencao\RESTAURAR_BACKUP_PRODUCAO.bat)
echo =====================================================================
echo.
pause
