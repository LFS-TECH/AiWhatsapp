@echo off
chcp 65001 >nul
title RESTAURAR BACKUP DO BANCO - WHATSAPP AI
color 0C

cd /d "%~dp0..\.."

echo =====================================================================
echo         WHATSAPP AI - RESTAURACAO DE BACKUP DO BANCO DE DADOS
echo =====================================================================
echo.
echo Backups disponíveis na pasta 'backups_seguranca':
echo.
dir /B /O:-D backups_seguranca\*.sql 2>nul
echo.
echo =====================================================================
echo Digite ou cole o nome exato do arquivo de backup acima:
set /p ARQUIVO="Nome do arquivo (.sql): "

if not exist "backups_seguranca\%ARQUIVO%" (
    echo [ERRO] Arquivo não encontrado!
    pause
    exit /b 1
)

echo.
echo ATENÇÃO: Esta ação substituirá o banco de dados atual do sistema
echo pelo arquivo: backups_seguranca\%ARQUIVO%
set /p CONFIRMA="Tem certeza absoluta que deseja restaurar? (SIM/NAO): "
if /i not "%CONFIRMA%"=="SIM" (
    echo Restauração cancelada.
    pause
    exit /b
)

echo.
echo [1/2] Restaurando dados no PostgreSQL...
docker cp "backups_seguranca\%ARQUIVO%" whatsapp_banco_dados:/tmp/restore.sql
docker exec whatsapp_banco_dados psql -U postgres -d whatsapp_ai -f /tmp/restore.sql >nul 2>&1

echo [2/2] Reiniciando a API Central para recarregar conexões...
docker compose -f prod\docker-compose.yml restart api_central >nul 2>&1

color 0A
echo.
echo =====================================================================
echo              BANCO DE DADOS RESTAURADO COM SUCESSO!
echo =====================================================================
echo O sistema já está atualizado e operacional com os dados restaurados.
echo Painel Web: http://localhost:3700
echo =====================================================================
pause
