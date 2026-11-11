#!/bin/bash
set -e

echo "====================================================================="
echo "   WHATSAPP AI - GERADOR DE BACKUP INSTANTÂNEO (LINUX)"
echo "====================================================================="
echo ""
cd ..

mkdir -p migracao/dados

echo "[1/3] Gerando dump do banco PostgreSQL..."
docker exec whatsapp_banco_dados pg_dump -U postgres -d whatsapp_ai --clean --if-exists -f /tmp/backup_banco.sql
docker cp whatsapp_banco_dados:/tmp/backup_banco.sql migracao/dados/backup_banco.sql

echo "[2/3] Copiando sessão do WhatsApp..."
docker cp whatsapp_conexao:/data/session migracao/dados/whatsapp_session

echo "[3/3] Copiando storage..."
if [ -d "storage" ]; then
    mkdir -p migracao/dados/storage
    cp -r storage/* migracao/dados/storage/ 2>/dev/null || true
fi

echo ""
echo "====================================================================="
echo "   BACKUP COMPLETO ATUALIZADO EM 'migracao/dados'!"
echo "====================================================================="
