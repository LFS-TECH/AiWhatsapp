@echo off
chcp 65001 >nul
echo =====================================================================
echo    WHATSAPP AI - EXPORTADOR DE IMAGENS DOCKER PRÉ-COMPILADAS
echo =====================================================================
echo.
echo Salvando imagens prontas para migracao sem necessidade de compilar na maquina de destino...
echo Isso pode levar de 1 a 2 minutos...
echo.

if not exist "migracao\dados" mkdir "migracao\dados"

docker save -o "migracao\dados\imagens_docker.tar" ^
    aiwhatsapp-api_central:latest ^
    aiwhatsapp-painel_web:latest ^
    aiwhatsapp-whatsapp_conexao:latest ^
    aiwhatsapp-app_atendimento_mobile:latest ^
    aiwhatsapp-ia_imagens_video:latest ^
    postgres:16-alpine ^
    redis:7-alpine

if %ERRORLEVEL% EQU 0 (
    echo.
    echo =====================================================================
    echo    IMAGENS EXPORTADAS COM SUCESSO EM 'migracao\dados\imagens_docker.tar'!
    echo =====================================================================
) else (
    echo.
    echo [ERRO] Ocorreu uma falha ao exportar as imagens Docker.
)
