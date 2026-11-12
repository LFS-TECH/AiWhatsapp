@echo off
chcp 65001 >nul
title ATIVAR HTTPS NO PROXY NGINX - WHATSAPP AI
color 0B

cd /d "%~dp0..\.."

echo =====================================================================
echo    WHATSAPP AI - HABILITAR HTTPS COM SSL NO REVERSE PROXY NGINX
echo =====================================================================
echo.

if not exist "ssl\server.crt" (
    echo [AVISO] O certificado 'ssl\server.crt' nao foi encontrado!
    echo.
    echo Deseja gerar um certificado digital corporativo agora?
    set /p GERAR="Gerar certificado agora? (S/N) [Padrao: S]: "
    if /i "%GERAR%"=="" set GERAR=S
    if /i "%GERAR%"=="S" (
        call "executores\5_Rede_e_Seguranca_SSL\GERAR_CERTIFICADO_SSL.bat"
    ) else (
        echo Operacao abortada. Coloque seu certificado em 'ssl\server.crt' e 'ssl\server.key'.
        pause
        exit /b 1
    )
)

if not exist "ssl\server.crt" (
    echo [ERRO] Certificado ausente. Abortando.
    pause
    exit /b 1
)

echo.
echo [+] Habilitando Proxy Reverso Nginx com perfil with-nginx nas portas 80 e 443...
docker compose -f prod\docker-compose.yml --profile with-nginx up -d nginx_proxy

echo.
echo =====================================================================
echo                HTTPS ATIVADO COM SUCESSO!
echo =====================================================================
echo   HTTP:  http://localhost (porta padrao 80)
echo   HTTPS: https://localhost (porta padrao 443)
echo =====================================================================
echo.
pause
