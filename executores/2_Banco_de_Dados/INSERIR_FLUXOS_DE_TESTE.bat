@echo off
chcp 65001 >nul
title Inserir Fluxos de Teste e Demonstração - WhatsApp AI
color 0b

echo.
echo ===============================================================================
echo                INSERIR FLUXOS DE TESTE E DEMONSTRAÇÃO
echo ===============================================================================
echo.
echo Este script adiciona ou reconfigura 3 fluxos de teste prontos no banco:
echo   1. Fluxo de Suporte Técnico & Triagem Inteligente
echo   2. Fluxo de Autoatendimento Comercial & Financeiro
echo   3. Fluxo de Pesquisa de Satisfação (CSAT)
echo.
echo Verificando container da API (whatsapp_teste_api)...

docker ps --filter "name=whatsapp_teste_api" --format "{{.Names}}" | findstr /i "whatsapp_teste_api" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [OK] Container de teste ativo. Inserindo fluxos...
    docker exec whatsapp_teste_api node dist/flows/test-flows.seeder.js
    goto SUCESSO
)

docker ps --filter "name=whatsapp_api_central" --format "{{.Names}}" | findstr /i "whatsapp_api_central" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [OK] Container de producao ativo. Inserindo fluxos...
    docker exec whatsapp_api_central node dist/flows/test-flows.seeder.js
    goto SUCESSO
)

echo [AVISO] Nenhum container da API encontrado em execucao.
echo Iniciando ambiente de teste ou execute este script com o Docker ativo.
pause
exit /b 1

:SUCESSO
echo.
echo ===============================================================================
echo    FLUXOS DE TESTE INSERIDOS COM SUCESSO NO BANCO DE DADOS!
echo ===============================================================================
echo Acesse o Motor de Fluxos no painel web para visualiza-los ou ativa-los:
echo http://localhost:8080/fluxos  ou  http://localhost:3705/fluxos
echo.
pause
