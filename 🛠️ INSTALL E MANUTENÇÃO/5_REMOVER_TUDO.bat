@echo off
chcp 65001 >nul
title REMOVER TUDO - WHATSAPP AI
cd /d "%~dp0.."

echo ============================================================================
echo   REMOVER TUDO DO PROJETO WHATSAPP AI (CONTAINERS, VOLUMES, REDES E IMAGENS)
echo ============================================================================
echo.
echo ATENCAO: Isso ira parar e excluir apenas os recursos deste projeto
echo (definidos em prod\docker-compose.yml e imagens "aiwhatsapp*").
echo Outros projetos no Docker NAO serao afetados.
echo.
set /p CONFIRMA="Deseja continuar? (S/N): "
if /i not "%CONFIRMA%"=="S" (
    echo Operacao cancelada.
    pause
    exit /b 0
)

echo.
echo [1/2] Removendo containers, redes, volumes e imagens do compose...
docker compose -f prod\docker-compose.yml down -v --rmi all

echo.
echo [2/2] Removendo eventuais imagens antigas "aiwhatsapp*"...
powershell -NoProfile -Command "docker images --format '{{.Repository}}:{{.Tag}}' | Select-String -Pattern '^aiwhatsapp' | ForEach-Object { docker rmi -f $_ }"

echo.
echo Concluido!
pause
