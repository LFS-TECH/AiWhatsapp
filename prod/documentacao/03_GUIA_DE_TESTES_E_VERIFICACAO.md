# 🧪 Guia de Testes e Verificação Pós-Migração

Execute este roteiro de testes no novo computador assim que rodar o script de inicialização para certificar-se de que 100% dos serviços estão operando sem falhas.

---

## 1. Verificação de Saúde dos Contêineres

Abra o terminal e execute:

```bash
docker compose ps
```

**Resultado Esperado:** Todos os 8 contêineres devem reportar o status `Up` ou `Up (healthy)`.

```text
NAME                        STATUS
whatsapp_banco_dados        Up (healthy)
whatsapp_cache_redis        Up (healthy)
whatsapp_api_central        Up
whatsapp_painel_web         Up
whatsapp_app_mobile         Up
whatsapp_conexao            Up
whatsapp_ia_imagens_video   Up
whatsapp_ia_texto           Up
```

---

## 2. Teste do Banco de Dados PostgreSQL

Verifique se as tabelas e dados foram restaurados corretamente:

```bash
docker exec whatsapp_banco_dados psql -U postgres -d whatsapp_ai -c "\dt"
```

**Resultado Esperado:** Lista com 15 tabelas (`User`, `Contact`, `Conversation`, `Protocol`, `KnowledgeDocument`, `Message`, etc.).

---

## 3. Teste da Conexão do WhatsApp (Sem QR Code)

Verifique se a sessão restaurada reconectou automaticamente ao número da empresa:

```bash
# No Linux / macOS / PowerShell:
curl -s http://localhost:3002/status
```

**Resultado Esperado:**
```json
{
  "connected": true,
  "phone": "553291132245",
  "status": "CONNECTED"
}
```

> Se retornar `"connected": true`, a migração da sessão foi um sucesso absoluto e o WhatsApp não precisou ler QR code novamente!

---

## 4. Teste da API Central (Backend)

Verifique se o backend está respondendo normalmente:

```bash
curl -s http://localhost:3001/api/health
```

**Resultado Esperado:**
```json
{
  "status": "ok",
  "service": "whatsapp-ai-backend",
  "timestamp": "..."
}
```

---

## 5. Teste de Acesso ao Painel Web

1. No computador da fábrica, abra o navegador e acesse:
   ```text
   http://localhost:3700
   ```
   *(Ou se estiver acessando de outro computador da rede local / VPN: `http://<IP_DO_SERVIDOR>:3700`)*.
2. Faça login com suas credenciais:
   - **E-mail:** `admin@admin`
   - **Senha:** `123456` (ou a senha configurada no seu usuário)
3. Verifique se a Dashboard carrega as métricas e se a barra superior exibe:
   - 🟢 `WhatsApp Conectado (+5532...)`

---

## 6. Teste de Envio e Recebimento Real

1. Com um celular pessoal, envie uma mensagem de texto simples (ex: `"Olá, teste de migração"`) para o número de WhatsApp da empresa.
2. No Painel Web, verifique se a conversa surge imediatamente na aba **Atendimento (Chat)**.
3. Se o robô de IA estiver ativo, veja a resposta automática sendo enviada.
4. Clique em **"Assumir"**, digite uma resposta humana e envie.
5. Em seguida, clique em **"Finalizar"** e confirme o encerramento.
6. Vá até a aba **Protocolos & Histórico** (`/protocolos`) e confirme que o protocolo recém-finalizado está registrado com toda a transcrição.

---

## 7. Comandos Úteis de Diagnóstico e Logs

Se precisar inspecionar o que está acontecendo em tempo real em algum contêiner:

```bash
# Ver logs do WhatsApp Gateway:
docker logs -f whatsapp_conexao --tail 50

# Ver logs do Backend:
docker logs -f whatsapp_api_central --tail 50

# Ver logs do Frontend:
docker logs -f whatsapp_painel_web --tail 50

# Ver logs do Banco PostgreSQL:
docker logs -f whatsapp_banco_dados --tail 50
```
