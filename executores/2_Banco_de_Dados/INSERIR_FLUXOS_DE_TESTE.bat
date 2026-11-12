@echo off
chcp 65001 >nul
title Inserir Fluxos de Teste e Demonstração - WhatsApp AI
color 0b

echo.
echo ===============================================================================
echo                INSERIR FLUXOS DE TESTE E DEMONSTRAÇÃO
echo ===============================================================================
echo.
echo Este script adiciona ou reconfigura os fluxos de demonstração no banco:
echo   1. Fluxo de Apresentação e Boas-Vindas (Prioridade 1)
echo   2. Fluxo de Suporte Técnico & Triagem Inteligente
echo   3. Fluxo de Autoatendimento Comercial & Financeiro
echo   4. Fluxo de Pesquisa de Satisfação (CSAT)
echo.
echo Verificando container da API (whatsapp_api_central)...

docker ps --filter "name=whatsapp_api_central" --format "{{.Names}}" | findstr /i "whatsapp_api_central" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [OK] Container da API Central ativo. Inserindo fluxos...
    docker exec whatsapp_api_central node dist/flows/test-flows.seeder.js
    goto SUCESSO
)

echo [AVISO] O container 'whatsapp_api_central' nao esta em execucao.
echo Inicie o sistema antes de executar este script.
pause
exit /b 1

:SUCESSO
echo.
echo ===============================================================================
echo    FLUXOS DE DEMONSTRACAO INSERIDOS COM SUCESSO NO BANCO DE DADOS!
echo ===============================================================================
echo Acesse o Motor de Fluxos no painel web para visualiza-los ou ativa-los:
echo http://localhost:3700/fluxos
echo.
pause
