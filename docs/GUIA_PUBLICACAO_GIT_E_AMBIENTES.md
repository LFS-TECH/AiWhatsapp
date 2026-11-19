# Guia de Publicação no Git e Operação dos Ambientes

Este documento detalha o processo de versionamento Git do projeto **WhatsApp AI** e as boas práticas para publicação segura no GitHub/GitLab sem exceder limites de tamanho de arquivo nem expor dados sensíveis.

---

## 1. Por que o repositório é leve e seguro para o Git?

Muitos projetos Docker falham ao subir para o Git porque acidentalmente incluem:
- Arquivos `.tar` de imagens (ex: 800 MB).
- Dumps e backups de bancos (`.sql`).
- Arquivos de áudio e anexos de conversas reais (`storage/`).
- Sessões ativas do WhatsApp (`whatsapp_session/`).
- Arquivos `.env` contendo senhas e tokens reais de produção.

### Medidas Adotadas:
1. O arquivo `.gitignore` foi rigorosamente configurado para bloquear todos os itens acima.
2. O código-fonte real (backend compilado, customizações frontend, schemas Prisma e scripts) totaliza **apenas ~25 MB**.
3. Pastas essenciais de storage possuem arquivos `.gitkeep`, garantindo que a estrutura de diretórios exista ao clonar o repositório em um servidor novo.
4. O projeto foi padronizado na arquitetura centralizada e unificada de produção (**`prod\`**).

---

## 2. Passo a Passo para Enviar o Projeto ao Git (GitHub / GitLab)

Quando você utilizar o Git ou o GitHub Desktop:

### Passo 1: Inicializar o Repositório Local
Abra o terminal (PowerShell ou Prompt de Comando) na raiz do projeto:

```bash
git init
```

### Passo 2: Adicionar os Arquivos Higienizados
```bash
git add .
```

*Verifique que nenhum arquivo `.tar`, `.sql` ou `.env` foi incluído executando:*
```bash
git status
```

### Passo 3: Criar o Commit
```bash
git commit -m "feat: initial commit - WhatsApp AI Central Corporativa de Produção"
```

### Passo 4: Conectar e Publicar no Repositório Remoto (ex: GitHub)
No GitHub Desktop, basta clicar no botão azul **"Publish repository"**.
Ou via terminal:

```bash
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/whatsapp-ai.git
git push -u origin main
```

---

## 3. Como Inicializar um Servidor Novo a Partir do Git

Quando você clonar este repositório em outro servidor:
```bash
git clone https://github.com/SEU_USUARIO/whatsapp-ai.git
cd whatsapp-ai
```

Basta dar **dois cliques** no assistente web na raiz:
```
1_INSTALAR_OU_ATUALIZAR.bat
```
*(Ou execute `executores\1_Instaladores_e_Imagens\Instalar_Servidor_WhatsApp_AI.bat`)*

O assistente web interativo em `http://localhost:5000` cuidará de:
1. Verificar os pré-requisitos do Docker e diagnóstico de CPU/RAM.
2. Criar o arquivo `prod\.env` com novas senhas criptográficas seguras.
3. Subir todos os contêineres necessários da stack central (`prod\`).
4. Aplicar o schema do banco de dados via Prisma ORM.
5. Injetar o usuário Administrador com hash seguro bcrypt.
6. Pré-configurar e baixar o modelo de IA local (Ollama) ou provedor selecionado.
