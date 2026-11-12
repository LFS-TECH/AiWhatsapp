# DIRETRIZES DE DESENVOLVIMENTO - WHATSAPP AI

## 1. Regra de Ouro: Isolamento Total
- **TODO e QUALQUER desenvolvimento, teste, modificação de código, criação de tabelas, endpoints ou ferramentas deve ser feito EXCLUSIVAMENTE no ambiente de TESTE (`.\teste\`)**.
- **NUNCA** altere ou execute comandos destrutivos diretamente na pasta de Produção (`.\prod\`).
- A pasta `.\prod\` é estritamente o ambiente de Produção e só deve ser atualizada via o script automatizado `executores\4_Deploy_e_Manutencao\PUBLICAR_TESTE_EM_PRODUCAO.bat`.

## 2. Parâmetros do Ambiente de Teste
- **Diretório Ativo**: `.\teste\`
- **Compose File**: `teste\docker-compose.yml`
- **Contêineres de Teste**:
  - Banco de Dados: `whatsapp_teste_banco` (Porta: 5435, Banco: `whatsapp_ai_teste`)
  - Redis: `whatsapp_teste_redis` (Porta: 6380)
  - Backend API: `whatsapp_teste_api` (Porta: 3005)
  - Painel Web: `whatsapp_teste_painel` (Porta: 3705)
  - Proxy Nginx: `whatsapp_teste_nginx` (Porta: 8080)
  - WhatsApp Gateway: `whatsapp_teste_conexao` (Porta: 3006)
  - IA Multimodal: `whatsapp_teste_ia_media` (Porta: 9005)

## 3. Fluxo de Trabalho do Antigravity
1. Alterações de banco: alterar `teste\prisma\schema.prisma` e aplicar com `docker exec whatsapp_teste_api npx prisma db push` ou `npx prisma migrate dev`.
2. Alterações de código backend: salvar em `teste\backend_dist\` e reiniciar `docker compose -f teste\docker-compose.yml restart api_central`.
3. Alterações de frontend: salvar em `teste\frontend_custom\` e reiniciar `docker compose -f teste\docker-compose.yml restart painel_web`.
4. Novos contêineres: adicionar em `teste\docker-compose.yml` e subir com `docker compose -f teste\docker-compose.yml up -d`.
5. Validação: verificar em `http://localhost:8080/api/health` ou `http://localhost:8080`.
