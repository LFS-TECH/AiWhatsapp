@echo off
chcp 65001 >nul
title LIMPEZA TOTAL - AIWHATSAPP DOCKER
color 0C

echo =====================================================================
echo       WHATSAPP AI - LIMPEZA TOTAL DE CONTAINERS E IMAGENS
echo =====================================================================
echo.
echo  ATENCAO: Este script ira PARAR e REMOVER COMPLETAMENTE:
echo.
echo    [1] Todos os conteineres do WhatsApp AI (Producao e Teste)
echo    [2] Todos os volumes de dados locais (Bancos PostgreSQL e Redis)
echo    [3] Todas as imagens Docker compiladas do AiWhatsApp
echo    [4] Todas as redes virtuais criadas pelo docker compose
echo.
echo  Isso deixara o Docker 100%% limpo para uma NOVA instalacao do zero!
echo =====================================================================
echo.

set /p CONFIRMA="Deseja realmente REMOVER TUDO do AiWhatsApp? (S/N): "
if /i not "%CONFIRMA%"=="S" (
    color 0E
    echo.
    echo Operacao cancelada pelo usuario. Nada foi alterado.
    echo.
    pause
    exit /b 0
)

echo.
echo =====================================================================
echo [ETAPA 1/4] Parando e removendo containers do WhatsApp AI...
echo =====================================================================

:: Parar containers via docker compose se arquivos existirem
if exist "prod\docker-compose.yml" (
    docker compose -f prod\docker-compose.yml down -v --remove-orphans >nul 2>&1
)
if exist "teste\docker-compose.yml" (
    docker compose -f teste\docker-compose.yml down -v --remove-orphans >nul 2>&1
)

:: Forcar remocao por nome de container
set CONTAINERS_LIST=whatsapp_banco_dados whatsapp_cache_redis whatsapp_api_central whatsapp_painel_web whatsapp_nginx_proxy whatsapp_ia_media whatsapp_conexao whatsapp_mobile whatsapp_teste_banco whatsapp_teste_redis whatsapp_teste_api whatsapp_teste_painel whatsapp_teste_nginx whatsapp_teste_ia_media whatsapp_teste_conexao whatsapp_teste_mobile

for %%c in (%CONTAINERS_LIST%) do (
    docker rm -f %%c >nul 2>&1
)

:: Remover qualquer container restante que contenha whatsapp ou aiwhatsapp no nome
for /f "tokens=*" %%i in ('docker ps -a --filter "name=whatsapp" --format "{{.ID}}" 2^>nul') do (
    docker rm -f %%i >nul 2>&1
)
for /f "tokens=*" %%i in ('docker ps -a --filter "name=aiwhatsapp" --format "{{.ID}}" 2^>nul') do (
    docker rm -f %%i >nul 2>&1
)

echo [OK] Todos os conteineres foram parados e removidos.
echo.

echo =====================================================================
echo [ETAPA 2/4] Removendo volumes de dados do WhatsApp...
echo =====================================================================

for /f "tokens=*" %%i in ('docker volume ls --filter "name=whatsapp" --format "{{.Name}}" 2^>nul') do (
    docker volume rm -f %%i >nul 2>&1
)
for /f "tokens=*" %%i in ('docker volume ls --filter "name=migracao" --format "{{.Name}}" 2^>nul') do (
    docker volume rm -f %%i >nul 2>&1
)

echo [OK] Volumes de dados limpos.
echo.

echo =====================================================================
echo [ETAPA 3/4] Removendo imagens Docker do AiWhatsApp...
echo =====================================================================

:: Remover imagens pelo nome exato
set IMAGES_LIST=aiwhatsapp-api_central aiwhatsapp-painel_web aiwhatsapp-whatsapp_conexao aiwhatsapp-app_atendimento_mobile aiwhatsapp-ia_imagens_video aiwhatsapp-ia_multimodal

for %%m in (%IMAGES_LIST%) do (
    docker rmi -f %%m:latest >nul 2>&1
    docker rmi -f %%m >nul 2>&1
)

:: Remover qualquer imagem restante que faca referencia a aiwhatsapp
for /f "tokens=*" %%i in ('docker images --filter "reference=*aiwhatsapp*" --format "{{.ID}}" 2^>nul') do (
    docker rmi -f %%i >nul 2>&1
)

echo [OK] Imagens Docker do AiWhatsApp removidas.
echo.

echo =====================================================================
echo [ETAPA 4/4] Removendo redes virtuais do WhatsApp...
echo =====================================================================

for /f "tokens=*" %%i in ('docker network ls --filter "name=whatsapp" --format "{{.Name}}" 2^>nul') do (
    docker network rm %%i >nul 2>&1
)

echo [OK] Redes virtuais limpas.
echo.

color 0A
echo =====================================================================
echo            LIMPEZA CONCLUIDA COM SUCESSO TOTAL!
echo =====================================================================
echo.
echo O ambiente Docker foi 100%% limpo de residuos do WhatsApp AI.
echo.
echo Agora voce pode:
echo   1. Executar "Instalar_Servidor_WhatsApp_AI.bat"
echo   2. O instalador web abrira do zero absoluto, sem conflitos.
echo =====================================================================
echo.
pause
