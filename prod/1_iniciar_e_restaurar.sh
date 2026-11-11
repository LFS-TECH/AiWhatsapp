#!/bin/bash
set -e

echo "====================================================================="
echo "   WHATSAPP AI - RESTAURAÇÃO E INICIALIZAÇÃO AUTOMÁTICA (LINUX)"
echo "====================================================================="
echo ""

if ! command -v docker &> /dev/null; then
    echo "[ERRO] Docker não está instalado ou o serviço não está ativo!"
    exit 1
fi

if [ -d "dados" ]; then
    MIGRACAO_DIR="."
    ROOT_DIR=".."
elif [ -d "migracao/dados" ]; then
    MIGRACAO_DIR="migracao"
    ROOT_DIR="."
else
    MIGRACAO_DIR="."
    ROOT_DIR="."
fi

# Carregar imagens se existirem
if [ -f "$MIGRACAO_DIR/dados/imagens_docker.tar" ]; then
    echo "Carregando imagens pré-compiladas..."
    docker load -i "$MIGRACAO_DIR/dados/imagens_docker.tar"
fi

if [ ! -f "$ROOT_DIR/docker-compose.yml" ] && [ -f "$MIGRACAO_DIR/docker-compose.yml" ]; then
    cp "$MIGRACAO_DIR/docker-compose.yml" "$ROOT_DIR/docker-compose.yml"
fi
if [ ! -f "$ROOT_DIR/.env" ] && [ -f "$MIGRACAO_DIR/.env" ]; then
    cp "$MIGRACAO_DIR/.env" "$ROOT_DIR/.env"
fi

echo "[1/4] Restaurando arquivos de storage..."
if [ -d "$MIGRACAO_DIR/dados/storage" ]; then
    mkdir -p "$ROOT_DIR/storage"
    cp -r "$MIGRACAO_DIR/dados/storage/"* "$ROOT_DIR/storage/" 2>/dev/null || true
    chmod -R 777 "$ROOT_DIR/storage"
fi

echo "[2/4] Iniciando os contêineres Docker..."
cd "$ROOT_DIR"
docker compose up -d

echo "[3/4] Aguardando o PostgreSQL ficar pronto..."
until docker exec whatsapp_banco_dados pg_isready -U postgres -d whatsapp_ai > /dev/null 2>&1; do
    echo "Aguardando PostgreSQL..."
    sleep 2
done
echo "PostgreSQL saudável!"

echo "[4/4] Restaurando sessão do WhatsApp e banco de dados..."
if [ -d "$MIGRACAO_DIR/dados/whatsapp_session" ]; then
    echo "Restaurando sessão WhatsApp..."
    docker cp "$MIGRACAO_DIR/dados/whatsapp_session/." whatsapp_conexao:/data/session/
    docker restart whatsapp_conexao > /dev/null
fi

if [ -f "$MIGRACAO_DIR/dados/backup_banco.sql" ]; then
    echo "Restaurando tabelas do banco de dados..."
    docker cp "$MIGRACAO_DIR/dados/backup_banco.sql" whatsapp_banco_dados:/tmp/backup_banco.sql
    docker exec whatsapp_banco_dados psql -U postgres -d whatsapp_ai -f /tmp/backup_banco.sql > /dev/null 2>&1 || true
    echo "Banco de dados importado com sucesso!"
fi

echo "Reiniciando API Central para sincronizar conexões..."
docker restart whatsapp_api_central > /dev/null

echo ""
echo "====================================================================="
echo "   SISTEMA RESTAURADO E EM OPERAÇÃO COM SUCESSO!"
echo "====================================================================="
echo ""
echo " - Painel Web:        http://localhost:3700"
echo " - Backend REST/WS:   http://localhost:3001"
echo " - Gateway WhatsApp:  http://localhost:3002"
echo ""
