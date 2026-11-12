@echo off
chcp 65001 >nul
title Exportar Pacote WhatsApp AI para Novo Computador
color 0B

cd /d "%~dp0..\.."

echo =====================================================================
echo    WHATSAPP AI - EXPORTADOR DE IMAGENS PARA NOVO COMPUTADOR
echo =====================================================================
echo.
echo Este script prepara o pacote de imagens pré-compiladas (imagens_docker.tar)
echo para você levar via Pendrive, Rede Local ou Nuvem para outro computador.
echo.

set "TAR_ORIGEM="
if exist "prod\dados\imagens_docker.tar" (
    set "TAR_ORIGEM=prod\dados\imagens_docker.tar"
) else if exist "dados\imagens_docker.tar" (
    set "TAR_ORIGEM=dados\imagens_docker.tar"
) else if exist "imagens_docker.tar" (
    set "TAR_ORIGEM=imagens_docker.tar"
)

if not "%TAR_ORIGEM%"=="" (
    echo [OK] Pacote já existente encontrado em: %TAR_ORIGEM%
) else (
    echo [-] Gerando novo pacote de imagens Docker direto do Docker local...
    echo Isso pode levar de 1 a 2 minutos...
    if not exist "dados" mkdir "dados"
    docker save -o "dados\imagens_docker.tar" ^
        aiwhatsapp-api_central:latest ^
        aiwhatsapp-painel_web:latest ^
        aiwhatsapp-whatsapp_conexao:latest ^
        aiwhatsapp-app_atendimento_mobile:latest ^
        aiwhatsapp-ia_imagens_video:latest ^
        postgres:16-alpine ^
        redis:7-alpine
    set "TAR_ORIGEM=dados\imagens_docker.tar"
)

echo.
echo Onde você deseja salvar uma cópia do 'imagens_docker.tar' (778 MB)?
echo   [1] Área de Trabalho (Desktop)
echo   [2] Informar letra do Pendrive ou Pasta (ex: D:\ ou E:\)
echo   [3] Manter na pasta atual (já está pronto)
echo.
set /p DEST_OPT="Escolha (1, 2 ou 3) [Padrão: 1]: "

if "%DEST_OPT%"=="2" (
    set /p DEST_PATH="Digite a letra da unidade ou pasta de destino: "
    echo Copiando para %DEST_PATH%...
    copy "%TAR_ORIGEM%" "%DEST_PATH%"
) else if "%DEST_OPT%"=="3" (
    echo Mantido em %TAR_ORIGEM%.
) else (
    echo Copiando para a Área de Trabalho...
    copy "%TAR_ORIGEM%" "%USERPROFILE%\Desktop\imagens_docker.tar"
)

echo.
echo =====================================================================
echo    PACOTE EXPORTADO COM SUCESSO!
echo =====================================================================
echo.
echo Como instalar no outro computador:
echo   1. Copie toda a pasta do projeto (ou o repositório git) para o novo PC.
echo   2. Cole o arquivo 'imagens_docker.tar' na raiz da pasta do projeto.
echo   3. Execute o instalador 'executores\1_Instaladores_e_Imagens\Instalar_Servidor_WhatsApp_AI.bat'.
echo.
pause
