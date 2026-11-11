@echo off
chcp 65001 >nul
echo =====================================================================
echo    WHATSAPP AI - GERADOR DE BACKUP INSTANTANEO
echo =====================================================================
echo.
cd ..

if not exist "migracao\dados" mkdir "migracao\dados"

echo [1/3] Gerando dump do banco de dados PostgreSQL...
docker exec whatsapp_banco_dados pg_dump -U postgres -d whatsapp_ai --clean --if-exists -f /tmp/backup_banco.sql
docker cp whatsapp_banco_dados:/tmp/backup_banco.sql migracao\dados\backup_banco.sql
echo Backup do banco gerado com sucesso!

echo [2/3] Copiando sessao ativa do WhatsApp...
docker cp whatsapp_conexao:/data/session migracao\dados\whatsapp_session
echo Sessao do WhatsApp salva com sucesso!

echo [3/3] Copiando storage (audios, documentos e midias)...
xcopy /E /I /Y "storage" "migracao\dados\storage" >nul
echo Storage salvo com sucesso!

echo.
echo =====================================================================
echo    BACKUP COMPLETO GERADO NA PASTA 'migracao\dados'!
echo =====================================================================
pause
