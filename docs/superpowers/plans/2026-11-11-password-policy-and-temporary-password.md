# Política de Senhas Fortes e Senha Provisória Obrigatória - Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar políticas de segurança de senha rígidas (mínimo 8 caracteres, maiúsculas, minúsculas, números e caracteres especiais) e o fluxo de senha provisória com obrigatoriedade de troca no primeiro login do colaborador.

**Architecture:** 
1. Adicionar o campo `mustChangePassword` no modelo `User` do banco de dados PostgreSQL via Prisma.
2. Criar validador centralizado de senha forte no backend aplicado nos endpoints de criação de colaborador, redefinição de senha e alteração de senha.
3. Disponibilizar o endpoint autenticado `POST /api/auth/change-password` para troca obrigatória de senha.
4. Customizar o painel de atendentes (`atendentes-page.js`) com validações visuais de senha forte e opção/checkbox de "Senha Provisória".
5. Customizar o layout do dashboard (`layout-f3ffad2e943c6aff.js`) para detectar se o colaborador logado possui `mustChangePassword: true` e exibir modal bloqueante de troca obrigatória de senha até a conclusão.

**Tech Stack:** Node.js, Express, Prisma, PostgreSQL, React, Next.js 14, bcryptjs.

---

## Global Constraints
- Requisitos da senha forte:
  1. Mínimo de 8 caracteres (`length >= 8`)
  2. Pelo menos uma letra maiúscula (`/[A-Z]/`)
  3. Pelo menos uma letra minúscula (`/[a-z]/`)
  4. Pelo menos um número (`/[0-9]/`)
  5. Pelo menos um caractere especial (`/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/`)
- Senha Provisória:
  - Pode ser ativada na criação ou redefinição de senha do atendente.
  - Colaborador com senha provisória NÃO pode navegar no sistema sem antes redefinir sua senha definitiva.

---

## Tasks

### Task 1: Atualização do Schema do Banco de Dados (PostgreSQL + Prisma)
**Files:**
- Modify: `migracao/prisma/schema.prisma`
- Modify: `migracao/docker-compose.yml`

- [ ] Adicionar `mustChangePassword Boolean @default(false)` no model `User` em `migracao/prisma/schema.prisma`.
- [ ] Mapear o volume `./prisma:/app/prisma` no serviço `api_central` do `docker-compose.yml`.
- [ ] Aplicar a migração no PostgreSQL via `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mustChangePassword" BOOLEAN NOT NULL DEFAULT false;`.
- [ ] Executar `npx prisma generate` e sincronizar no container `whatsapp_api_central`.

---

### Task 2: Validador Centralizado de Senha e Atualização dos Serviços Backend
**Files:**
- Create: `migracao/backend_dist/common/password-policy.js`
- Modify: `migracao/backend_dist/users/users.service.js`
- Modify: `migracao/backend_dist/users/users.controller.js`
- Modify: `migracao/backend_dist/auth/auth.service.js`
- Modify: `migracao/backend_dist/auth/auth.controller.js`

- [ ] Criar `password-policy.js` com a função `validatePassword(password)` validando todos os 5 critérios.
- [ ] Atualizar `createUser` e `resetPassword` em `users.service.js` para exigir `validatePassword` e aceitar `mustChangePassword`.
- [ ] Atualizar `POST /api/users` e `POST /api/users/:id/reset-password` em `users.controller.js`.
- [ ] Atualizar `auth.service.js` para retornar `mustChangePassword` no login e no token JWT.
- [ ] Criar endpoint `POST /api/auth/change-password` em `auth.controller.js` para que colaboradores troquem suas senhas provisórias por definitivas.

---

### Task 3: Customização do Painel de Atendentes (Frontend)
**Files:**
- Modify: `migracao/frontend_custom/chunks/atendentes-page.js`
- Modify: `migracao/frontend_custom/server/atendentes-page.js`
- Modify: `migracao/docker-compose.yml`

- [ ] Adicionar volume de montagem de `atendentes-page.js` em `painel_web` no `docker-compose.yml`.
- [ ] Atualizar o modal "Novo Atendente": validação de senha forte e checkbox "Definir como Senha Provisória".
- [ ] Atualizar o modal "Redefinir Senha": validação de senha forte e checkbox "Senha Provisória (exigir troca no próximo login)".
- [ ] Adicionar indicador/badge na listagem de atendentes quando o usuário estiver com senha provisória pendente.

---

### Task 4: Modal Bloqueante de Troca Obrigatória no Primeiro Acesso
**Files:**
- Modify: `migracao/frontend_custom/chunks/layout-f3ffad2e943c6aff.js`

- [ ] No layout do dashboard, verificar se o usuário logado tem `mustChangePassword === true`.
- [ ] Se ativo, renderizar modal obrigatório (bloqueante) de "Definir Nova Senha Definitiva".
- [ ] Exibir checklist dinâmico em tempo real dos 5 critérios de segurança da senha.
- [ ] Chamar `POST /api/auth/change-password`, atualizar o usuário no `localStorage` e liberar o acesso com mensagem de sucesso.

---

### Task 5: Testes e Verificação Ponta a Ponta
**Files:**
- Test scripts em `migracao/storage`

- [ ] Testar rejeição de senhas fracas no backend (`123456`, `admin123`, `SemEspecial1`).
- [ ] Testar aceitação de senha forte (`Senha@2026`).
- [ ] Testar criação de atendente com senha provisória.
- [ ] Testar redefinição de senha com flag provisória.
- [ ] Testar login do atendente com senha provisória e conferir o bloqueio / modal de troca obrigatória.
- [ ] Trocar a senha pelo modal obrigatório e verificar liberação do sistema e persistência no banco.
