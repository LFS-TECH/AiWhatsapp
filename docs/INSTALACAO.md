# 📖 Guia de Instalação e Implantação - WhatsApp AI

Este guia fornece o passo a passo completo para a instalação, configuração e implantação corporativa do **WhatsApp AI**, seja em ambiente **Windows** (com instalador web interativo em 1 clique) ou em servidores **Linux** (via Docker Engine e Docker Compose).

---

## 🖥️ 1. Requisitos do Sistema

Antes de iniciar a implantação, certifique-se de que a máquina servidora atende aos requisitos de hardware e software:

### ⚙️ Requisitos de Hardware

| Componente | Requisito Mínimo (Modo Nuvem / Sem IA Local) | Requisito Recomendado (IA Local Ollama + Whisper) | Requisito Alta Escala (Modelos Maiores / 50+ Atendentes) |
| :--- | :--- | :--- | :--- |
| **Processador (CPU)** | 4 Núcleos (Intel Core i5 / AMD Ryzen 5 / vCPU) | 8 Núcleos ou superior (suporte a instruções AVX2) | 16 Núcleos (Intel Xeon / AMD EPYC / Ryzen 9) |
| **Memória RAM** | **8 GB RAM** | **16 GB a 32 GB RAM** | **32 GB a 64 GB RAM** |
| **Armazenamento** | **20 GB livres** em SSD | **50 GB livres** em SSD NVMe | **100 GB+ livres** em SSD NVMe corporativo |
| **Rede** | Conexão Ethernet cabeada 100 Mbps | Conexão Ethernet cabeada 1 Gbps | Conexão redundante 1 Gbps / Link dedicado |
| **Placa de Vídeo (GPU)** | Opcional | Opcional (CPU suporta Qwen 2.5:3b com alta velocidade) | NVIDIA com 8 GB+ VRAM (CUDA para aceleração) |

> [!NOTE]
> Os modelos locais recomendados como **Qwen 2.5:3b** e **Llama 3.2 3b** foram otimizados para execução ultrarrápida diretamente em CPU moderna com instruções AVX2, dispensando obrigatoriedade de GPU dedicada.

---

### 📦 Pré-Requisitos de Software

#### No Windows (Windows 10, 11 ou Windows Server 2022):
1. **Docker Desktop** instalado e com backend **WSL2** habilitado:
   - Certifique-se de que o ícone da baleia verde (Docker Desktop) esteja com o status **"Engine running"**.
   - Em *Settings > General*, marque *"Use the WSL 2 based engine"*.
   - Em *Settings > Resources > WSL Integration*, habilite a sua distribuição Linux padrão.
2. **Git para Windows** (para versionamento e clonagem do repositório).
3. **Navegador Web Moderno** (Chrome, Edge, Firefox ou Brave).

#### No Linux (Ubuntu 22.04 LTS / 24.04 LTS, Debian 12 ou RHEL 9):
1. **Docker Engine** (versão 24.0 ou superior).
2. **Docker Compose Plugin** (versão 2.20 ou superior).
3. Permissões de execução para o usuário no grupo `docker`:
   ```bash
   sudo usermod -aG docker $USER
   newgrp docker
   ```

---

## 🚀 2. Instalação Facilitada em 1 Clique (Windows)

O sistema disponibiliza um **Assistente de Instalação Web Interativo** na porta `5000`, permitindo diagnosticar o computador, escolher o motor de IA, configurar credenciais e provisionar toda a infraestrutura visualmente.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  PASSO 1: DIAGNÓSTICO   ──►  PASSO 2: AMBIENTE   ──►  PASSO 3: BANCO DADOS  │
│  (CPU/RAM/Docker/Tar)       (Portas & Serviços)      (PostgreSQL & Cache)   │
│                                                                             │
│                    PASSO 4: MOTOR DE IA   ──►  PASSO 5: ADMIN & DEPLOY      │
│                    (Ollama/OpenAI/Claude)      (Senha Crítica + Execução)   │
│                                                                             │
│                    CONCLUÍDO: REDIRECIONA PARA http://localhost:3700         │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Passo a Passo de Execução:

1. **Abra o Docker Desktop** e confirme que o serviço está ativo.
2. Na raiz da pasta do projeto, dê um duplo clique no arquivo:
   ```cmd
   1_INSTALAR_OU_ATUALIZAR.bat
   ```
   *(Ou execute `executores\1_Instaladores_e_Imagens\Instalar_Servidor_WhatsApp_AI.bat`)*.
3. O script iniciará um microserviço HTTP local e abrirá automaticamente seu navegador padrão em:
   👉 **`http://localhost:5000`**

### Etapas do Assistente Visual no Navegador:

<div align="center">
  <img src="screenshots/00_instalador_web_facilitado.png" alt="Assistente Web de Instalação com IA Autônoma" width="90%" />
</div>

#### 🩺 Passo 1: Diagnóstico de Hardware e Docker
* O assistente verifica automaticamente os núcleos de CPU, quantidade de memória RAM física disponível e o status de conexão com o daemon do Docker.
* Checa a presença do pacote de imagens pré-compiladas (`imagens_docker.tar` - 778 MB). Caso não esteja presente, você poderá informar um Token de Download ou baixar as imagens diretamente pela internet.

#### 🌐 Passo 2: Parâmetros de Rede e Portas
* Mapeamento das portas do sistema centralizado de produção (`prod/`):
  * **Painel Web (Frontend):** Porta `3700`
  * **API Central (Backend):** Porta `3001`
  * **Banco PostgreSQL:** Porta `5434`
  * **Cache Redis:** Porta `6379`
  * **Gateway WhatsApp:** Porta `3002` (interna)
  * **IA Multimodal (Whisper/OCR):** Porta `9005` (interna)
  * **IA de Texto Local (Ollama):** Porta `11434`
  * **App Mobile:** Porta `3800`

#### 🐘 Passo 3: Banco de Dados PostgreSQL & Cache
* Definição automática ou personalizada de usuário (`postgres`), banco (`whatsapp_ai`) e geração de senhas criptográficas seguras.
* Inicialização idempotente de roles e tabelas do sistema.

#### 🧠 Passo 4: Seleção do Motor de Inteligência Artificial
* Escolha o provedor de IA conforme a estratégia da sua organização:
  * **🏠 IA Local Autônoma (Ollama - Recomendado):**
    * Modelos pré-configurados: `qwen2.5:3b`, `llama3.2:3b` ou `deepseek-r1:1.5b`.
    * **Download e Configuração Autônoma:** O instalador agenda o download automático do modelo selecionado e configura a integração sem exigir comandos manuais.
    * **Zero Egress:** Total privacidade corporativa; os dados e mensagens nunca saem da sua infraestrutura local.
  * **☁️ Provedores em Nuvem (Opcionais):**
    * Google Gemini (`gemini-1.5-flash`, `gemini-1.5-pro`)
    * OpenAI (`gpt-4o-mini`, `gpt-4o`)
    * Anthropic Claude (`claude-3-5-haiku`, `claude-3-5-sonnet`)
  * **👤 Apenas Atendimento Humano (Sem IA):**
    * Desativa o bot autônomo e direciona todas as mensagens para as filas dos atendentes humanos.

#### 🔑 Passo 5: Criação do Administrador & Deploy Automatizado
* O instalador gera ou solicita o e-mail e senha do Administrador Geral do sistema.
* Exibe um **alerta em destaque com botão de cópia de senha** para garantia antes da inicialização.
* Ao clicar em **"🚀 Iniciar Instalação Automatizada Agora"**:
  1. Cria e valida o arquivo de configuração `prod\.env`.
  2. Executa a inicialização dos contêineres via Docker Compose.
  3. Aguarda a prontidão do PostgreSQL (`pg_isready`).
  4. Aplica os schemas do banco com `npx prisma db push`.
  5. Injeta o usuário administrador com hash criptográfico bcrypt (10 rounds).
  6. Instala o Fluxo Oficial de Apresentação e Boas-Vindas (5 nós interativos) com prioridade 1.
  7. Redireciona seu navegador para `http://localhost:3700/login` pronto para operação!

---

## 🐧 3. Implantação em Servidores Linux

Para servidores dedicados Linux ou instâncias em nuvem (Ubuntu/Debian/RHEL), a implantação pode ser realizada diretamente via terminal em poucos minutos:

### 1. Clonar o Repositório
```bash
git clone https://github.com/SEU_USUARIO/whatsapp-ai.git
cd whatsapp-ai
```

### 2. Configurar o Arquivo de Ambiente (`prod/.env`)
Copie o modelo de exemplo e ajuste os parâmetros conforme necessário:
```bash
cp prod/.env.exemplo prod/.env
nano prod/.env
```
Certifique-se de configurar chaves seguras para `JWT_SECRET`, `DB_PASSWORD`, `REDIS_PASSWORD` e definir seu `AI_PROVIDER` (`LOCAL_OLLAMA`, `GEMINI`, `OPENAI`, `CLAUDE` ou `NONE`).

### 3. Iniciar os Microsserviços
```bash
cd prod
docker compose up -d
```

### 4. Sincronizar o Banco de Dados com Prisma
Aguarde o banco estar saudável e sincronize as tabelas:
```bash
docker exec -it whatsapp_api_central npx prisma db push
```

### 5. Criar o Administrador Inicial
Execute o comando Node para provisionar a conta administradora:
```bash
docker exec -it whatsapp_api_central node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();
async function run() {
  const hash = await bcrypt.hash('SuaSenhaForte@2026', 10);
  await prisma.user.upsert({
    where: { email: 'admin@admin.com' },
    update: { passwordHash: hash, role: 'ADMIN', active: true },
    create: { email: 'admin@admin.com', name: 'Administrador', passwordHash: hash, role: 'ADMIN', active: true }
  });
  console.log('Administrador configurado com sucesso!');
}
run().finally(() => prisma.\$disconnect());
"
```

### 6. Instalar o Fluxo de Boas-Vindas Padrão
```bash
docker exec -it whatsapp_api_central node -e "require('./dist/flows/test-flows.seeder').installWelcomeFlow().then(r => console.log('Fluxo OK:', r.success));"
```

### 7. Acessar o Sistema
Acesse pelo navegador:
👉 **`http://SEU_IP_OU_DOMINIO:3700`** (ou portas 80/443 se o proxy Nginx estiver ativo).

---

## 💾 4. Instalação Offline & Ambientes Isolados (Air-Gapped)

Em ambientes fabris ou redes corporativas restritas sem acesso direto à internet pública, utilize o pacote pré-empacotado:

### Como Funciona o Pacote `imagens_docker.tar`:
1. Em uma máquina com acesso à internet, execute o script:
   ```cmd
   executores\1_Instaladores_e_Imagens\EXPORTAR_PACOTE_NOVO_PC.bat
   ```
   * O script compilará e empacotará todas as imagens essenciais do sistema em um único arquivo compactado `imagens_docker.tar` (~778 MB).
2. Copie o arquivo `imagens_docker.tar` para a raiz do repositório no servidor isolado (via pendrive ou storage local de rede).
3. Ao executar `1_INSTALAR_OU_ATUALIZAR.bat` no servidor isolado:
   * O assistente detectará o arquivo `.tar` automaticamente no **Passo 1**.
   * Efetuará o carregamento automático (`docker load -i imagens_docker.tar`) sem necessidade de conexão externa com o Docker Hub.

### Pré-Carregamento de Modelos no Ollama Local:
Para utilizar a IA local de forma 100% offline:
1. Com o contêiner `whatsapp_ia_texto` em execução, realize o download inicial do modelo:
   ```cmd
   docker exec -it whatsapp_ia_texto ollama pull qwen2.5:3b
   ```
2. Caso a máquina destino não possua internet, você pode copiar os pesos do diretório `/root/.ollama` (volume Docker `migracao_ollama_data`) de uma máquina de referência para o servidor de destino.

---

## 🛠️ 5. Procedimentos Operacionais e de Manutenção

### Controle dos Serviços no Dia a Dia

Para facilitar a rotina dos administradores, scripts rápidos estão posicionados na raiz do projeto:

| Arquivo `.bat` na Raiz | Descrição |
| :--- | :--- |
| **`1_INSTALAR_OU_ATUALIZAR.bat`** | Abre o assistente web de instalação/reconfiguração (`http://localhost:5000`). |
| **`2_INICIAR_SISTEMA.bat`** | Inicializa toda a pilha de microsserviços em segundo plano. |
| **`3_PARAR_SISTEMA.bat`** | Pausa com segurança todos os contêineres, mantendo a integridade dos volumes. |
| **`4_STATUS_E_LOGS.bat`** | Exibe o status operacional dos contêineres e abre o monitor de logs em tempo real. |

---

### Recuperação e Reset de Credenciais de Administrador

Caso esqueça a senha de acesso ao painel:
1. Navegue até a pasta `executores\2_Banco_de_Dados\`.
2. Para trocar interativamente a senha de qualquer usuário:
   ```cmd
   RESETAR_SENHA_ADMIN.bat
   ```
3. Para restabelecer o usuário de emergência padrão (`admin@admin.com` / `Admin@2026`) com 1 clique:
   ```cmd
   CRIAR_ADMIN_EMERGENCIAL.bat
   ```

---

### Rotina de Backup e Restauração de Dados

> [!IMPORTANT]
> Mantenha cópias regulares dos backups fora do servidor principal para proteção contra desastres.

#### Gerar Backup Imediato:
Execute o script:
```cmd
executores\4_Deploy_e_Manutencao\FAZER_BACKUP.bat
```
* O script utiliza o utilitário nativo `pg_dump` do PostgreSQL no contêiner `whatsapp_banco_dados`.
* Gera um arquivo `.sql` consistente e carimbado com data e hora dentro da pasta `backups_seguranca/`.
* Preserva integralmente usuários, conversas, mídias indexadas, bases RAG, diretrizes de prompt e configurações.

#### Restaurar Backup Existente:
Para restaurar a base de dados a partir de um arquivo `.sql`:
```cmd
executores\4_Deploy_e_Manutencao\RESTAURAR_BACKUP.bat
```
* O script lista os backups disponíveis, solicita a confirmação do administrador e aplica a restauração garantindo a consistência relacional.

---

### Ativação de HTTPS e Certificados Digitais

Para operar em ambiente de produção com criptografia de ponta a ponta:
1. Acesse `executores\5_Rede_e_Seguranca_SSL\`.
2. Execute:
   ```cmd
   GERAR_CERTIFICADO_SSL.bat
   ```
   * O utilitário gera automaticamente certificados X.509 v3 com extensões SAN (Subject Alternative Names) para o IP do servidor e nomes de domínio corporativos (ex: `whatsapp.suaempresa.local`).
3. Execute:
   ```cmd
   CONFIGURAR_HTTPS_NGINX.bat
   ```
   * Carrega os certificados no proxy Nginx e habilita as portas **80 (HTTP redirecionando para HTTPS)** e **443 (HTTPS seguro com WebSockets WSS)**.
4. Para orientações avançadas sobre integração com autoridades certificadoras corporativas (Active Directory Certificate Services, Let's Encrypt ou Certificados Wildcard), consulte o manual técnico:
   👉 [GUIA_HTTPS_CERTIFICADO_E_DNS.md](file:///c:/Users/SRV-APP-IA/Documents/Whatsapp%20AI/docs/GUIA_HTTPS_CERTIFICADO_E_DNS.md).
