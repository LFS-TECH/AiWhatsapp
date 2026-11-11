@echo off
chcp 65001 >nul
echo ========================================================
echo  INSTALANDO CERTIFICADO SSL DA TOCANTINS NO WINDOWS
echo ========================================================
echo.
echo Adicionando certificado ao repositorio de Autoridades Confiáveis...
certutil -addstore -f "Root" "%~dp0ssl\aiwatsapp.crt"
echo.
if %errorlevel% equ 0 (
    echo [SUCESSO] Certificado instalado com sucesso! O Chrome/Edge agora confiarão no HTTPS.
) else (
    echo [AVISO] Execute este arquivo clicando com botão direito e "Executar como administrador".
)
pause
