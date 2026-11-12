@echo off
chcp 65001 >nul
title LIMPEZA TOTAL - AIWHATSAPP DOCKER
color 0C

cd /d "%~dp0..\.."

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

if exist "prod\docker-compose.yml" (
    docker compose -f prod\docker-compose.yml down -v --remove-orphans >nul 2>&1
)
if exist "teste\docker-compose.yml" (
    docker compose -f teste\docker-compose.yml down -v --remove-orphans >nul 2>&1
)

set CONTAINERS_LIST=whatsapp_banco_dados whatsapp_cache_redis whatsapp_api_central whatsapp_painel_web whatsapp_nginx_proxy whatsapp_ia_media whatsapp_conexao whatsapp_mobile whatsapp_teste_banco whatsapp_teste_redis whatsapp_teste_api whatsapp_teste_painel whatsapp_teste_nginx whatsapp_teste_ia_media whatsapp_teste_conexao whatsapp_teste_mobile

for %%c in (%CONTAINERS_LIST%) do (
    docker rm -f %%c >nul 2>&1
)

echo [+] Containers e volumes associados removidos com sucesso.

echo.
echo =====================================================================
echo [ETAPA 2/4] Removendo volumes anonimos e orfaos do Docker...
echo =====================================================================

for /f "tokens=*" %%v in ('docker volume ls --filter "name=whatsapp" -q 2^>nul') do (
    docker volume rm -f %%v >nul 2>&1
)
for /f "tokens=*" %%v in ('docker volume ls --filter "name=prod" -q 2^>nul') do (
    docker volume rm -f %%v >nul 2>&1
)
for /f "tokens=*" %%v in ('docker volume ls --filter "name=teste" -q 2^>nul') do (
    docker volume rm -f %%v >nul 2>&1
)

echo [+] Volumes de banco e cache limpos.

echo.
echo =====================================================================
echo [ETAPA 3/4] Removendo redes virtuais do WhatsApp AI...
echo =====================================================================

for /f "tokens=*" %%n in ('docker network ls --filter "name=whatsapp" -q 2^>nul') do (
    docker network rm %%n >nul 2>&1
)
for /f "tokens=*" %%n in ('docker network ls --filter "name=teste" -q 2^>nul') do (
    docker network rm %%n >nul 2>&1
)
for /f "tokens=*" %%n in ('docker network ls --filter "name=prod" -q 2^>nul') do (
    docker network rm %%n >nul 2>&1
)

echo [+] Redes Docker limpas.

echo.
echo =====================================================================
echo [ETAPA 4/4] Removendo imagens Docker compiladas do AiWhatsApp...
echo =====================================================================

set IMAGES_LIST=aiwhatsapp-api_central aiwhatsapp-painel_web aiwhatsapp-whatsapp_conexao aiwhatsapp-app_atendimento_mobile aiwhatsapp-ia_imagens_video

for %%i in (%IMAGES_LIST%) do (
    for /f "tokens=*" %%img in ('docker images %%i -q 2^>nul') do (
        docker rmi -f %%img >nul 2>&1
    )
)

echo [+] Imagens compiladas do AiWhatsApp removidas com sucesso.

color 0A
echo.
echo =====================================================================
echo    LIMPEZA TOTAL CONCLUIDA COM SUCESSO!
echo =====================================================================
echo.
echo Seu Docker esta 100%% limpo.
echo Para iniciar uma nova instalacao do zero, execute:
echo   executores\1_Instaladores_e_Imagens\Instalar_Servidor_WhatsApp_AI.bat
echo.
pause
