@echo off
chcp 65001 >nul
title FAZER BACKUP DO BANCO - WHATSAPP AI
color 0B

cd /d "%~dp0..\..\.."

echo =====================================================================
echo           WHATSAPP AI - BACKUP DO BANCO DE DADOS (POSTGRESQL)
echo =====================================================================
echo.

if not exist "backups_seguranca" mkdir "backups_seguranca"

echo [1/3] Verificando conexao com o banco de dados...
docker exec whatsapp_banco_dados pg_isready -U postgres -d whatsapp_ai >nul 2>&1
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERRO] O banco de dados nao esta respondendo ou o conteiner 'whatsapp_banco_dados' esta desligado.
    echo Inicie o sistema antes de realizar o backup.
    pause
    exit /b 1
)

for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value') do set LDT=%%I
set TIMESTAMP=%LDT:~0,8%_%LDT:~8,6%
set BACKUP_FILE=backups_seguranca\backup_whatsapp_ai_%TIMESTAMP%.sql

echo [2/3] Gerando dump estrutural e de dados (pg_dump)...
docker exec whatsapp_banco_dados pg_dump -U postgres -d whatsapp_ai --clean --if-exists -f /tmp/backup_whatsapp_ai.sql
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERRO] Falha ao executar o pg_dump dentro do conteiner!
    pause
    exit /b 1
)

echo [3/3] Copiando backup para o disco local...
docker cp whatsapp_banco_dados:/tmp/backup_whatsapp_ai.sql "%BACKUP_FILE%"
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERRO] Falha ao transferir o arquivo de backup para o host!
    pause
    exit /b 1
)

color 0A
echo.
echo =====================================================================
echo                 BACKUP CONCLUIDO COM SUCESSO!
echo =====================================================================
echo  Arquivo salvo em:
echo   -^> %BACKUP_FILE%
echo.
echo Para restaurar este backup quando necessario, utilize:
echo   -^> 🛠️ INSTALL E MANUTENÇÃO\utilitarios\3_Logs_e_Backup\RESTAURAR_BACKUP.bat
echo =====================================================================
echo.
pause
