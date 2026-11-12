# DIRETRIZES DE DESENVOLVIMENTO - WHATSAPP AI (AMBIENTE CENTRALIZADO)

## 1. Regra de Arquitetura: Ambiente Único e Centralizado (Produção)
- Todo o sistema opera de forma unificada e centralizada diretamente na base oficial (**`.\prod\`**).
- Não há mais divisão entre ambiente de teste e produção.
- Todos os contêineres, bancos, rotas e componentes pertencem à stack unificada de produção.

## 2. Parâmetros do Ambiente Centralizado
- **Diretório Ativo**: `.\prod\`
- **Compose File**: `prod\docker-compose.yml`
- **Contêineres Principais**:
  - Banco de Dados: `whatsapp_banco_dados` (Porta: 5434, Banco: `whatsapp_ai`)
  - Cache Redis: `whatsapp_cache_redis` (Porta: 6379)
  - Backend API: `whatsapp_api_central` (Porta: 3001)
  - Painel Web: `whatsapp_painel_web` (Porta: 3700)
  - Proxy Reverso Nginx: `whatsapp_nginx_proxy` (Portas: 80 / 443)
  - WhatsApp Gateway: `whatsapp_conexao` (Porta: 3002)
  - IA Multimodal: `whatsapp_ia_imagens_video` (Porta: 9005)
  - IA de Texto Local: `whatsapp_ia_texto` (Porta: 11434 - Ollama)
  - App Mobile: `whatsapp_app_mobile` (Porta: 3800)

## 3. Fluxo de Trabalho do Antigravity
1. Alterações de banco: alterar `prod\prisma\schema.prisma` e aplicar com `docker exec whatsapp_api_central npx prisma db push`.
2. Alterações de código backend: salvar em `prod\backend_dist\` e reiniciar `docker compose -f prod\docker-compose.yml restart api_central`.
3. Alterações de frontend: salvar em `prod\frontend_custom\` e reiniciar `docker compose -f prod\docker-compose.yml restart painel_web`.
4. Validação: verificar em `http://localhost:3700` ou pelo proxy Nginx em `http://localhost`.
