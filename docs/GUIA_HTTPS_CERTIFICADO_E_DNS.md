# 🔒 GUIA OFICIAL DE IMPLANTAÇÃO: HTTPS, CERTIFICADO DIGITAL E DNS CORPORATIVO

Este documento fornece o passo a passo completo para implantar o **WhatsApp AI** sob **HTTPS (TLS/SSL)** seguro, gerar certificados digitais corporativos e configurar o nome de domínio amigável (ex: `https://whatsapp.suaempresa.local`) no servidor DNS da sua empresa.

---

## 🏛️ 1. Arquitetura de Rede e Segurança

O WhatsApp AI utiliza o **Nginx** como *Reverse Proxy & SSL Termination*. Isso significa que toda a criptografia HTTPS é processada pelo Nginx, desonerando os microsserviços internos:

```
[ Navegador do Usuário / WhatsApp Web ]
                 │
                 │  HTTPS (Porta 443) / WSS (WebSocket Seguro)
                 ▼
     ┌───────────────────────┐
     │  Proxy Reverso Nginx  │  <─── Carrega ./ssl/server.crt e ./ssl/server.key
     └───────────────────────┘
         │               │
         │ HTTP (:3700)  │ HTTP/WS (:3001)
         ▼               ▼
 ┌──────────────┐ ┌──────────────┐
 │  Painel Web  │ │ API Central  │
 │   (Next.js)  │ │  (Node.js)   │
 └──────────────┘ └──────────────┘
```

### Principais Benefícios:
1. **Comunicação 100% Criptografada**: Protege senhas de atendentes, mensagens de clientes e mídias contra interceptação na rede corporativa (*sniffing*).
2. **WebSockets Seguros (WSS)**: Permite sincronização em tempo real das mensagens e notificações sonoras no navegador sem bloqueios de *mixed content*.
3. **Padrão Corporativo**: Permite que atendentes acessem através de um nome amigável e oficial, como `https://whatsapp.suaempresa.com.br` ou `https://atendimento.empresa.local`.

---

## 🔑 2. Criação do Certificado Digital

Existem **3 formas** principais de obter e utilizar um certificado digital no sistema:

### Opção A: Certificado Corporativo Automatizado (1 Clique - Incluído no Projeto)
O projeto agora inclui um gerador automatizado com suporte a **SAN (Subject Alternative Names)** para IP e DNS:
1. Abra a pasta `🛠️ INSTALL E MANUTENÇÃO\utilitarios\4_Rede_SSL\`.
2. Dê dois cliques em **`GERAR_CERTIFICADO_SSL.bat`**.
3. Digite o nome desejado (ex: `whatsapp.empresa.local`).
4. O script gerará automaticamente:
   - `ssl\server.crt`: Certificado público X.509 v3.
   - `ssl\server.key`: Chave privada RSA 2048-bit.
5. O script pergunta se você deseja registrar o certificado no Windows local para remover imediatamente avisos de segurança no Chrome/Edge.

### Opção B: Autoridade Certificadora Interna da Empresa (Active Directory AD CS)
Se a sua empresa já possui um servidor de domínio Windows Server com a função **Active Directory Certificate Services (AD CS)**:
1. Gere uma CSR (Certificate Signing Request) ou solicite ao Administrador de Rede um certificado Web Server emitido para o FQDN (ex: `whatsapp.empresa.local`).
2. Exporte o certificado emitido e sua chave privada em formato PEM:
   - Salve o certificado como: `ssl\server.crt`
   - Salve a chave privada como: `ssl\server.key`
3. Como a Autoridade Certificadora Raiz da sua empresa já é confiada por todas as estações de trabalho do domínio, **nenhum aviso de certificado aparecerá em nenhum computador da rede**.

### Opção C: Certificado Público Válido na Internet (Let's Encrypt / Certbot)
Se o servidor possui um IP público e domínio registrado na internet (ex: `atendimento.suaempresa.com.br`):
1. Utilize o utilitário oficial Certbot:
   ```powershell
   certbot certonly --standalone -d atendimento.suaempresa.com.br
   ```
2. Copie os arquivos gerados:
   - `fullchain.pem` -> copie para `ssl\server.crt`
   - `privkey.pem`   -> copie para `ssl\server.key`

---

## 🌐 3. Configuração de DNS (Nome Amigável do Sistema)

Para que os colaboradores acessem `https://whatsapp.suaempresa.local` em vez de digitar um endereço IP, configure o apontamento de DNS:

### Método 1: No Windows Server (Active Directory DNS) - Recomendado para Empresas
1. No seu servidor de domínio (Domain Controller), abra o **Gerenciador de DNS** (`dnsmgmt.msc`).
2. Expanda **Zonas de Pesquisa Direta** e clique na zona da sua empresa (ex: `suaempresa.local` ou crie uma zona dedicada).
3. Clique com o botão direito na área em branco e selecione **Novo Host (A ou AAAA)...**.
4. Preencha:
   - **Nome**: `whatsapp` (ou `atendimento`)
   - **Endereço IP**: O endereço IP fixo do servidor onde o Docker está rodando (ex: `192.168.1.50`).
5. Marque a opção *Criar registro de ponteiro (PTR) associado* (opcional).
6. Clique em **Adicionar Host**.

A partir deste momento, qualquer computador conectado à rede corporativa conseguirá resolver o nome `whatsapp.suaempresa.local`!

### Método 2: Em Redes Sem Active Directory (Arquivo Hosts) - Para Testes
Se você deseja testar em máquinas específicas antes de alterar o DNS da empresa:
1. No computador do colaborador, abra o **Bloco de Notas como Administrador**.
2. Abra o arquivo: `C:\Windows\System32\drivers\etc\hosts`.
3. Adicione ao final do arquivo uma linha com o IP do servidor e o nome:
   ```text
   192.168.1.50    whatsapp.suaempresa.local
   ```
4. Salve o arquivo.

---

## 🚀 4. Como Ativar o HTTPS no Nginx

Após gerar ou colar o certificado na pasta `ssl\`:
1. Execute o script:
   ```bat
   🛠️ INSTALL E MANUTENÇÃO\6_CONFIGURAR_NGINX_HTTPS.bat
   ```
2. Escolha o ambiente:
   - **[1] Produção**: O Nginx escutará na porta padrão **80** (HTTP) e **443** (HTTPS seguro).
   - **[2] Teste**: O Nginx escutará na porta **8080** (HTTP) e **8443** (HTTPS seguro).
3. Acesse no navegador:
   - `https://whatsapp.suaempresa.local` (ou `https://localhost:8443` em teste).

---

## 🛡️ 5. Distribuir Certificado via GPO (Sem Avisos de Segurança)

Para que o certificado autoassinado seja 100% aceito pelo Google Chrome, Microsoft Edge e Mozilla Firefox em todos os computadores da empresa sem exibir a tela "Sua conexão não é particular":

1. No Domain Controller, abra o **Gerenciamento de Diretiva de Grupo** (`gpmc.msc`).
2. Crie ou edite uma GPO vinculada aos computadores da empresa (ex: *Default Domain Policy*).
3. Navegue até:
   ```
   Configuração do Computador
     └── Diretivas
           └── Configurações do Windows
                 └── Configurações de Segurança
                       └── Diretivas de Chave Pública
                             └── Autoridades de Certificação Raiz Confiáveis
   ```
4. Clique com o botão direito em **Autoridades de Certificação Raiz Confiáveis** -> **Importar...**.
5. Selecione o arquivo `ssl\server.crt` gerado pelo sistema.
6. Conclua o assistente.
7. Em poucos minutos (ou após um `gpupdate /force` nas estações), todos os computadores da empresa confiarão no certificado com o cadeado verde/seguro!
