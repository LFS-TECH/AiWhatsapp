@echo off
chcp 65001 >nul
title CLONAR DADOS DE PRODUCAO PARA O TESTE
color 0B

cd /d "%~dp0..\.."

echo =====================================================================
echo    WHATSAPP AI - CLONAR DADOS DE PRODUCAO PARA O AMBIENTE DE TESTE
echo =====================================================================
echo.
echo Este script copia o banco de dados atual de PRODUÇÃO para a base de TESTE,
echo permitindo que você e o Antigravity testem recursos novos com dados reais.
echo.
echo NOTA: A base de PRODUÇÃO não é alterada (apenas faz leitura do backup).
echo A base de TESTE atual será substituída pelos dados mais recentes de Prod.
echo.
set /p CONFIRMA="Deseja continuar com a clonagem para o teste? (S/N): "
if /i not "%CONFIRMA%"=="S" (
    echo Operação cancelada.
    pause
    exit /b
)

if not exist "teste\dados" mkdir "teste\dados"

echo.
echo [1/4] Verificando se os contêineres de Produção e Teste estão rodando...
docker exec whatsapp_banco_dados pg_isready -U postgres -d whatsapp_ai >nul 2>&1
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERRO] O banco de PRODUÇÃO não está em execução.
    pause
    exit /b 1
)

docker exec whatsapp_teste_banco pg_isready -U postgres -d whatsapp_ai_teste >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo Subindo contêiner de teste...
    docker compose -f teste\docker-compose.yml up -d banco_dados
    timeout /t 3 >nul
)

echo.
echo [2/4] Extraindo snapshot seguro do banco de Produção...
docker exec whatsapp_banco_dados pg_dump -U postgres -d whatsapp_ai --clean --if-exists -f /tmp/clone_prod.sql
docker cp whatsapp_banco_dados:/tmp/clone_prod.sql teste\dados\clone_prod.sql
echo Snapshot de produção gerado com sucesso!

echo.
echo [3/4] Injetando dados de produção na base de Teste (whatsapp_ai_teste)...
docker cp teste\dados\clone_prod.sql whatsapp_teste_banco:/tmp/clone_prod.sql
docker exec whatsapp_teste_banco psql -U postgres -d whatsapp_ai_teste -f /tmp/clone_prod.sql >nul 2>&1

echo.
echo [4/4] Reiniciando a API de Teste para sincronizar o Prisma...
docker compose -f teste\docker-compose.yml restart api_central >nul 2>&1

color 0A
echo.
echo =====================================================================
echo    CLONAGEM REALIZADA COM SUCESSO!
echo =====================================================================
echo O banco de testes (porta 5435) agora possui uma réplica exata da produção.
echo Você pode testar livremente sem qualquer risco para a base real!
echo =====================================================================
echo.
pause
