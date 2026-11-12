@echo off
chcp 65001 >nul
title TERMINAL DO BANCO DE TESTES (PostgreSQL 5435)
color 0B

cd /d "%~dp0..\.."

echo =====================================================================
echo    WHATSAPP AI - CONEXAO DIRETA COM O BANCO DE TESTE
echo =====================================================================
echo  Host: 127.0.0.1 | Porta: 5435 | Banco: whatsapp_ai_teste | User: postgres
echo.
echo Comandos uteis no PostgreSQL:
echo   \dt          -> Lista todas as tabelas
echo   \d "Tabela"  -> Detalhes de uma tabela
echo   \q           -> Sair
echo =====================================================================
echo.

docker exec -it whatsapp_teste_banco psql -U postgres -d whatsapp_ai_teste
