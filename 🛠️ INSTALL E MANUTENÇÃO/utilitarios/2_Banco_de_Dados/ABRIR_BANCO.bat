@echo off
chcp 65001 >nul
title TERMINAL DO BANCO DE DADOS (PostgreSQL 5434)
color 0B

cd /d "%~dp0..\..\.."

echo =====================================================================
echo         WHATSAPP AI - CONEXAO DIRETA COM O BANCO DE DADOS
echo =====================================================================
echo  Host: 127.0.0.1 | Porta: 5434 | Banco: whatsapp_ai | User: postgres
echo.
echo Comandos úteis no PostgreSQL:
echo   \dt          -^> Lista todas as tabelas
echo   \d "Tabela"  -^> Detalhes de uma tabela
echo   \q           -^> Sair
echo =====================================================================
echo.

docker exec -it whatsapp_banco_dados psql -U postgres -d whatsapp_ai
