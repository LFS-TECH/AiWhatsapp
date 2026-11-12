@echo off
chcp 65001 >nul
title RESTAURAR BACKUP DE PRODUCAO - WHATSAPP AI
color 0C

cd /d "%~dp0..\.."

echo =====================================================================
echo    WHATSAPP AI - RESTAURACAO DE BACKUP EM PRODUCAO (EMERGENCIA)
echo =====================================================================
echo.
echo Backups disponiveis na pasta 'backups_seguranca':
echo.
dir /B /O:-D backups_seguranca\*.sql 2>nul
echo.
echo =====================================================================
echo Digite ou cole o nome exato do arquivo de backup acima:
set /p ARQUIVO="Nome do arquivo (.sql): "

if not exist "backups_seguranca\%ARQUIVO%" (
    echo [ERRO] Arquivo nao encontrado!
    pause
    exit /b 1
)

echo.
echo ATENCAO: Esta acao substituira o banco de dados atual de PRODUCAO
echo pelo arquivo: backups_seguranca\%ARQUIVO%
set /p CONFIRMA="Tem certeza absoluta que deseja restaurar? (SIM/NAO): "
if /i not "%CONFIRMA%"=="SIM" (
    echo Restauracao cancelada.
    pause
    exit /b
)

echo.
echo Restaurando banco de producao...
docker cp "backups_seguranca\%ARQUIVO%" whatsapp_banco_dados:/tmp/restore.sql
docker exec whatsapp_banco_dados psql -U postgres -d whatsapp_ai -f /tmp/restore.sql >nul 2>&1

echo Reiniciando API Central...
docker compose -f prod\docker-compose.yml restart api_central >nul 2>&1

color 0A
echo.
echo =====================================================================
echo    BANCO DE PRODUCAO RESTAURADO COM SUCESSO!
echo =====================================================================
pause
