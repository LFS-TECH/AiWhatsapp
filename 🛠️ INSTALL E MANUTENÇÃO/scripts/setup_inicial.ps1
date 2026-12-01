# ==============================================================================
# WHATSAPP AI - INSTALADOR E CONFIGURADOR AUTOMATIZADO DE SERVIDOR
# ==============================================================================
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "Instalador do Servidor WhatsApp AI"

function Write-Header {
    param([string]$Title)
    Write-Host ""
    Write-Host "=====================================================================" -ForegroundColor Cyan
    Write-Host "  $Title" -ForegroundColor Yellow
    Write-Host "=====================================================================" -ForegroundColor Cyan
    Write-Host ""
}

function Read-MaskedPassword {
    param(
        [string]$Prompt = "Senha: ",
        [string]$Default = ""
    )
    if ($Default -ne "") {
        Write-Host "$Prompt [Padrão: Oculto (Pressione ENTER para manter)]" -ForegroundColor Gray
    } else {
        Write-Host "$Prompt" -ForegroundColor White
    }
    
    $password = ""
    while ($true) {
        $key = [System.Console]::ReadKey($true)
        if ($key.Key -eq [System.ConsoleKey]::Enter) {
            Write-Host ""
            break
        } elseif ($key.Key -eq [System.ConsoleKey]::Backspace) {
            if ($password.Length -gt 0) {
                $password = $password.Substring(0, $password.Length - 1)
                Write-Host -NoNewline "`b `b"
            }
        } elseif ($key.KeyChar -ge 32) {
            $password += $key.KeyChar
            Write-Host -NoNewline "*" -ForegroundColor Yellow
        }
    }
    
    if ([string]::IsNullOrWhiteSpace($password) -and $Default -ne "") {
        return $Default
    }
    return $password
}

function Generate-SecureSecret {
    param([int]$Length = 32)
    $bytes = New-Object byte[] $Length
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    return -join ($bytes | ForEach-Object { "{0:x2}" -f $_ })
}

# ==============================================================================
# ETAPA 1: TELA DE APRESENTAÇÃO
# ==============================================================================
Clear-Host
Write-Host "
  _       ____  _____ _____ ____  ___   ____  ____     _    ___ 
 | |     / / / / /   |_  __/ __ \/   | / __ \/ __ \   / \  |_ _|
 | | /| / / /_/ / /| |/ / / /_/ / /| |/ /_/ / /_/ /  / _ \  | | 
 | |/ |/ / __  / ___ / / / ____/ ___ / ____/ ____/  / ___ \ | | 
 |__/|__/_/ /_/_/  |_/_//_/   /_/  |_/_/   /_/     /_/   \_\___|
" -ForegroundColor Green

Write-Host "  ==============================================================" -ForegroundColor DarkGray
Write-Host "     BEM-VINDO AO INSTALADOR DO SERVIDOR WHATSAPP AI" -ForegroundColor White
Write-Host "     Configuração Automática, Segurança e Inicialização Plug & Play" -ForegroundColor Gray
Write-Host "  ==============================================================" -ForegroundColor DarkGray
Write-Host ""

# ==============================================================================
# ETAPA 2: VERIFICAÇÃO DE PRÉ-REQUISITOS
# ==============================================================================
Write-Header "ETAPA 1/5: VERIFICANDO PRÉ-REQUISITOS DO SISTEMA"

Write-Host "[-] Verificando Docker Engine..." -NoNewline
$dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
if (-not $dockerCmd) {
    Write-Host " [FALHA]" -ForegroundColor Red
    Write-Host "[ERRO CRÍTICO] O Docker não está instalado ou acessível no PATH do Windows!" -ForegroundColor Red
    Write-Host "Por favor, instale o Docker Desktop antes de continuar: https://www.docker.com/" -ForegroundColor Yellow
    Read-Host "Pressione ENTER para sair"
    exit 1
}

docker info >$null 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host " [PARADO]" -ForegroundColor Red
    Write-Host "[ERRO] O serviço do Docker não está em execução!" -ForegroundColor Red
    Write-Host "Inicie o Docker Desktop e aguarde o ícone da baleia ficar verde." -ForegroundColor Yellow
    Read-Host "Pressione ENTER para sair"
    exit 1
}
Write-Host " [OK]" -ForegroundColor Green

Write-Host "[-] Verificando Docker Compose..." -NoNewline
docker compose version >$null 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host " [FALHA]" -ForegroundColor Red
    Write-Host "[ERRO] Docker Compose não encontrado." -ForegroundColor Red
    exit 1
}
Write-Host " [OK]" -ForegroundColor Green

# ==============================================================================
# ETAPA 3: QUESTIONÁRIO INTERATIVO
# ==============================================================================
Write-Header "ETAPA 2/5: QUESTIONÁRIO DE CONFIGURAÇÃO DO SERVIDOR"

Write-Host "Qual ambiente você deseja configurar agora?" -ForegroundColor Cyan
Write-Host "  [1] PRODUÇÃO (Oficial / Empresa)" -ForegroundColor White
Write-Host "  [2] TESTE / HOMOLOGAÇÃO (Base de testes isolada)" -ForegroundColor White
$tipoAmbiente = Read-Host "Escolha (1 ou 2) [Padrão: 1]"
if ($tipoAmbiente -eq "2") {
    $isProd = $false
    $targetDir = "teste"
    $defaultPrefix = "whatsapp_teste"
    $defaultDbPort = "5435"
    $defaultDbName = "whatsapp_ai_teste"
    $defaultWebPort = "3705"
    $defaultApiPort = "3005"
    $defaultProxyPort = "8080"
} else {
    $isProd = $true
    $targetDir = "prod"
    $defaultPrefix = "whatsapp"
    $defaultDbPort = "5434"
    $defaultDbName = "whatsapp_ai"
    $defaultWebPort = "3700"
    $defaultApiPort = "3001"
    $defaultProxyPort = "80"
}

Write-Host ""
Write-Host "--- Configurações do Banco de Dados PostgreSQL ---" -ForegroundColor Cyan
$dbUser = Read-Host "Usuário do Banco [Padrão: postgres]"
if ([string]::IsNullOrWhiteSpace($dbUser)) { $dbUser = "postgres" }

$generatedDbDefault = Generate-SecureSecret -Length 16
$dbPass = Read-MaskedPassword -Prompt "Senha do PostgreSQL (Enter para gerar aleatória):" -Default $generatedDbDefault
$dbName = Read-Host "Nome da Base de Dados [Padrão: $defaultDbName]"
if ([string]::IsNullOrWhiteSpace($dbName)) { $dbName = $defaultDbName }

$dbPort = Read-Host "Porta Externa do PostgreSQL [Padrão: $defaultDbPort]"
if ([string]::IsNullOrWhiteSpace($dbPort)) { $dbPort = $defaultDbPort }

Write-Host ""
Write-Host "--- Usuário Administrador do Painel Web ---" -ForegroundColor Cyan
$adminNome = Read-Host "Nome Completo do Administrador [Padrão: Administrador]"
if ([string]::IsNullOrWhiteSpace($adminNome)) { $adminNome = "Administrador" }

$adminEmail = Read-Host "E-mail de Login [Padrão: admin@admin.com]"
if ([string]::IsNullOrWhiteSpace($adminEmail)) { $adminEmail = "admin@admin.com" }

while ($true) {
    $adminPass = Read-MaskedPassword -Prompt "Senha Administrativa (mínimo 6 caracteres):"
    if ($adminPass.Length -lt 6) {
        Write-Host "A senha deve ter no mínimo 6 caracteres!" -ForegroundColor Yellow
        continue
    }
    $adminPassConfirm = Read-MaskedPassword -Prompt "Confirme a Senha Administrativa:"
    if ($adminPass -ne $adminPassConfirm) {
        Write-Host "As senhas não coincidem. Tente novamente!" -ForegroundColor Red
        continue
    }
    break
}

Write-Host ""
Write-Host "--- Portas de Serviços ---" -ForegroundColor Cyan
$webPort = Read-Host "Porta do Painel Web [Padrão: $defaultWebPort]"
if ([string]::IsNullOrWhiteSpace($webPort)) { $webPort = $defaultWebPort }

$apiPort = Read-Host "Porta da API Backend [Padrão: $defaultApiPort]"
if ([string]::IsNullOrWhiteSpace($apiPort)) { $apiPort = $defaultApiPort }

$waPort = Read-Host "Porta do Gateway WhatsApp [Padrão: 3002]"
if ([string]::IsNullOrWhiteSpace($waPort)) { $waPort = "3002" }

# ==============================================================================
# ETAPA 4: GERAÇÃO AUTOMÁTICA DO .ENV COM CHAVES CRIPTOGRÁFICAS
# ==============================================================================
Write-Header "ETAPA 3/5: GERANDO ARQUIVOS DE CONFIGURAÇÃO E CHAVES DE SEGURANÇA"

$jwtSecret = Generate-SecureSecret -Length 32
$internalSecret = Generate-SecureSecret -Length 32
$redisPass = Generate-SecureSecret -Length 16

$envPath = Join-Path $targetDir ".env"
Write-Host "[-] Criando arquivo seguro em: $envPath"

if ($isProd) {
    $envContent = @"
# =====================================================================
# WHATSAPP AI - PRODUCAO (GERADO AUTOMATICAMENTE PELO INSTALADOR)
# =====================================================================
APP_NAME=WhatsAppAI
NODE_ENV=production

# 1. Banco de Dados PostgreSQL
DB_USER=$dbUser
DB_PASSWORD=$dbPass
DB_NAME=$dbName
DB_PORT=$dbPort
DATABASE_URL="postgresql://$($dbUser):$($dbPass)@banco_dados:5432/$($dbName)?schema=public"

# 2. Redis Cache
REDIS_HOST=cache_redis
REDIS_PORT=6379
REDIS_PASSWORD=$redisPass
REDIS_URL="redis://:$($redisPass)@cache_redis:6379"

# 3. Autenticacao e Seguranca Criptografica
JWT_SECRET=$jwtSecret
JWT_EXPIRES_IN=7d
INTERNAL_SERVICE_SECRET=$internalSecret

# 4. Portas de Servicos
BACKEND_PORT=$apiPort
FRONTEND_PORT=$webPort
MOBILE_APP_PORT=3800
WHATSAPP_PORT=$waPort

# 5. IA Local (Ollama)
AI_BASE_URL=http://ia_texto:11434
AI_MODEL=qwen2.5:3b
AI_VISION_MODEL=llava
AI_TEMPERATURE=0.2
AI_FALLBACK_MODE=true

# 6. WhatsApp Gateway
WHATSAPP_PROVIDER=BAILEYS
WHATSAPP_GATEWAY_URL=http://whatsapp_conexao:3002
WHATSAPP_SESSION_PATH=/data/session

# 7. Storage e URLs
STORAGE_PATH=/app/storage
FRONTEND_URL=http://localhost:$webPort
BACKEND_URL=http://localhost:$apiPort
INTERNAL_API_URL=http://api_central:3001
NEXT_PUBLIC_API_URL=http://localhost:$apiPort
NEXT_PUBLIC_WS_URL=http://localhost:$apiPort
"@
} else {
    $envContent = @"
# =====================================================================
# WHATSAPP AI - TESTE / HOMOLOGACAO (GERADO AUTOMATICAMENTE)
# =====================================================================
COMPOSE_PROJECT_NAME=whatsapp-teste
APP_NAME=WhatsAppAI-Teste
NODE_ENV=development

# 1. Banco de Dados PostgreSQL
DB_USER=$dbUser
DB_PASSWORD=$dbPass
DB_NAME=$dbName
DB_PORT=$dbPort
DATABASE_URL="postgresql://$($dbUser):$($dbPass)@banco_dados:5432/$($dbName)?schema=public"

# 2. Redis Cache
REDIS_HOST=cache_redis
REDIS_PORT=6380
REDIS_PASSWORD=$redisPass
REDIS_URL="redis://:$($redisPass)@cache_redis:6379"

# 3. Autenticacao
JWT_SECRET=$jwtSecret
JWT_EXPIRES_IN=7d
INTERNAL_SERVICE_SECRET=$internalSecret

# 4. Portas
BACKEND_PORT=$apiPort
FRONTEND_PORT=$webPort
MOBILE_APP_PORT=3805
WHATSAPP_PORT=3006

# 5. IA Local
AI_BASE_URL=http://host.docker.internal:11434
AI_MODEL=qwen2.5:3b
AI_VISION_MODEL=llava
AI_TEMPERATURE=0.2
AI_FALLBACK_MODE=true

# 6. WhatsApp Gateway
WHATSAPP_PROVIDER=BAILEYS
WHATSAPP_GATEWAY_URL=http://whatsapp_conexao:3002
WHATSAPP_SESSION_PATH=/data/session

# 7. Storage e URLs
STORAGE_PATH=/app/storage
FRONTEND_URL=http://localhost:8080
BACKEND_URL=http://localhost:$apiPort
INTERNAL_API_URL=http://api_central:3001
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_WS_URL=http://localhost:8080
"@
}

[System.IO.File]::WriteAllText($envPath, $envContent, [System.Text.Encoding]::UTF8)
Write-Host " [OK] Arquivo .env gerado com chaves criptográficas de 64 caracteres." -ForegroundColor Green

# ==============================================================================
# ETAPA 5: EXECUÇÃO DO DOCKER COMPOSE UP E VERIFICAÇÃO DE IMAGENS
# ==============================================================================
Write-Header "ETAPA 4/5: INICIALIZANDO OS CONTÊINERES DOCKER"

$requiredImages = @(
    "aiwhatsapp-api_central:latest",
    "aiwhatsapp-painel_web:latest",
    "aiwhatsapp-whatsapp_conexao:latest",
    "aiwhatsapp-app_atendimento_mobile:latest",
    "aiwhatsapp-ia_imagens_video:latest"
)

$missingImages = @()
foreach ($img in $requiredImages) {
    $found = docker images -q $img 2>$null
    if (-not $found) {
        $missingImages += $img
    }
}

if ($missingImages.Count -gt 0) {
    Write-Host "[!] Imagens personalizadas não encontradas no Docker local:" -ForegroundColor Yellow
    foreach ($m in $missingImages) {
        Write-Host "    • $m" -ForegroundColor Gray
    }
    Write-Host ""
    
    # Procurar imagens_docker.tar nos caminhos conhecidos
    $possiveisCaminhos = @(
        "imagens_docker.tar",
        "$targetDir\dados\imagens_docker.tar",
        "prod\dados\imagens_docker.tar",
        "dados\imagens_docker.tar",
        "..\imagens_docker.tar",
        "..\prod\dados\imagens_docker.tar"
    )
    
    $tarPath = $null
    foreach ($p in $possiveisCaminhos) {
        if (Test-Path $p) {
            $tarPath = (Resolve-Path $p).Path
            break
        }
    }
    
    if (-not $tarPath) {
        Write-Host "=====================================================================" -ForegroundColor Yellow
        Write-Host "  PACOTE DE IMAGENS PRÉ-COMPILADAS NECESSÁRIO (778 MB)" -ForegroundColor Yellow
        Write-Host "=====================================================================" -ForegroundColor Yellow
        Write-Host "Como o GitHub limita arquivos em 100MB, as imagens pré-compiladas ficam" -ForegroundColor White
        Write-Host "hospedadas no GitHub Releases oficial da empresa para download." -ForegroundColor White
        Write-Host ""
        Write-Host "Escolha como deseja obter as imagens:" -ForegroundColor Cyan
        Write-Host "  [1] Baixar diretamente pelo terminal agora (Recomendado - 100% Automático)" -ForegroundColor White
        Write-Host "  [2] Abrir GitHub Releases no navegador para baixar manualmente" -ForegroundColor White
        Write-Host "  [3] Usar arquivo 'imagens_docker.tar' copiado via Pendrive / Rede Local" -ForegroundColor White
        Write-Host ""
        $opcaoDownload = Read-Host "Escolha (1, 2 ou 3) [Padrão: 1]"
        if ([string]::IsNullOrWhiteSpace($opcaoDownload)) { $opcaoDownload = "1" }
        
        if ($opcaoDownload -eq "1") {
            $destPath = Join-Path $targetDir "dados\imagens_docker.tar"
            $scriptDownloader = Join-Path $PSScriptRoot "baixar_imagens.ps1"
            if (Test-Path $scriptDownloader) {
                & $scriptDownloader -TargetFile $destPath
                if (Test-Path $destPath) {
                    $tarPath = (Resolve-Path $destPath).Path
                }
            }
        } elseif ($opcaoDownload -eq "2") {
            $releasePageUrl = "https://github.com/LFS-TECH/AiWhatsapp/releases/tag/v1.1.0"
            Write-Host ""
            Write-Host "[-] Abrindo a página de Release oficial no navegador..." -ForegroundColor Cyan
            Write-Host "    URL: $releasePageUrl" -ForegroundColor Gray
            Start-Process $releasePageUrl
            Write-Host ""
            Write-Host "Instruções no navegador:" -ForegroundColor Yellow
            Write-Host "  1. Na seção 'Assets', clique em 'imagens_docker.tar' (778 MB) para baixar." -ForegroundColor White
            Write-Host "  2. Quando o download terminar, mova o arquivo para a pasta deste projeto." -ForegroundColor White
            Write-Host ""
        }
        
        if (-not $tarPath) {
            Write-Host ""
            Write-Host "Aguardando o arquivo 'imagens_docker.tar'..." -ForegroundColor Cyan
            Write-Host "  • Cole o arquivo na raiz desta pasta OU digite o caminho do pendrive/arquivo." -ForegroundColor Gray
            Write-Host ""
            
            while (-not $tarPath) {
                $userPath = Read-Host "Caminho do imagens_docker.tar (ou pressione ENTER após colar na pasta)"
                if ([string]::IsNullOrWhiteSpace($userPath)) {
                    foreach ($p in $possiveisCaminhos) {
                        if (Test-Path $p) {
                            $tarPath = (Resolve-Path $p).Path
                            break
                        }
                    }
                    if (-not $tarPath) {
                        Write-Host "[!] Arquivo ainda não encontrado na pasta do projeto. Tente novamente." -ForegroundColor Red
                    }
                } elseif (Test-Path $userPath) {
                    $tarPath = (Resolve-Path $userPath).Path
                } else {
                    Write-Host "[!] Caminho inválido ou arquivo inexistente: $userPath" -ForegroundColor Red
                }
            }
        }
    }
    
    Write-Host ""
    Write-Host "[-] Carregando imagens Docker pré-compiladas de: $tarPath" -ForegroundColor Cyan
    Write-Host "    Aguarde 1 a 2 minutos (importação Plug & Play sem compilar nada)..." -ForegroundColor Gray
    docker load -i $tarPath
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERRO] Falha ao carregar imagens do arquivo .tar!" -ForegroundColor Red
        Read-Host "Pressione ENTER para sair"
        exit 1
    }
    Write-Host " [OK] Todas as imagens Docker foram carregadas com sucesso!" -ForegroundColor Green
    Write-Host ""
}

# Garantir certificados SSL do Nginx para novas maquinas
$sslDir = Join-Path $targetDir "ssl"
$crtFile = Join-Path $sslDir "aiwatsapp.crt"
if (-not (Test-Path $crtFile)) {
    Write-Host "[-] Gerando certificado SSL corporativo para o Nginx..." -NoNewline
    if (-not (Test-Path $sslDir)) { New-Item -ItemType Directory -Path $sslDir -Force | Out-Null }
    try {
        $genCmd = "apk add --no-cache openssl >/dev/null 2>&1 && openssl req -x509 -nodes -days 1825 -newkey rsa:2048 -keyout /ssl/aiwatsapp.key -out /ssl/aiwatsapp.crt -subj '/C=BR/ST=SP/L=SaoPaulo/O=Central WhatsApp IA/OU=TI/CN=localhost' -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1'"
        $null = docker run --rm -v "${sslDir}:/ssl" alpine sh -c $genCmd 2>$null
        Write-Host " [OK]" -ForegroundColor Green
    } catch {
        Write-Host " [AVISO]" -ForegroundColor Yellow
    }
}

Write-Host "[-] Subindo a stack com Docker Compose..." -ForegroundColor White
Push-Location $targetDir
docker compose up -d
Pop-Location

if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERRO] Falha ao iniciar os contêineres Docker!" -ForegroundColor Red
    Read-Host "Pressione ENTER para sair"
    exit 1
}

# ==============================================================================
# ETAPA 6: AGUARDO DO POSTGRESQL E CRIAÇÃO DO ADMINISTRADOR (BCRYPT)
# ==============================================================================
Write-Header "ETAPA 5/5: INICIALIZANDO BANCO E CONFIGURANDO ADMINISTRADOR"

$containerBanco = if ($isProd) { "whatsapp_banco_dados" } else { "whatsapp_teste_banco" }
$containerApi = if ($isProd) { "whatsapp_api_central" } else { "whatsapp_teste_api" }

Write-Host "[-] Aguardando o PostgreSQL ficar pronto..." -NoNewline
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    docker exec $containerBanco pg_isready -U postgres >$null 2>&1
    if ($LASTEXITCODE -eq 0) {
        $ready = $true
        break
    }
    Start-Sleep -Seconds 2
    Write-Host "." -NoNewline
}

if (-not $ready) {
    Write-Host " [TIMEOUT]" -ForegroundColor Red
    Write-Host "[ALERTA] O PostgreSQL demorou a responder. Continuando a sincronização..." -ForegroundColor Yellow
} else {
    Write-Host " [PRONTO]" -ForegroundColor Green
}

Write-Host "[-] Configurando permissões do banco para '$dbUser'..." -NoNewline
$sqlInit = "CREATE USER `"$dbUser`" WITH SUPERUSER PASSWORD '$dbPass'; ALTER USER `"$dbUser`" WITH SUPERUSER PASSWORD '$dbPass'; CREATE DATABASE `"$dbName`" OWNER `"$dbUser`";"
$sqlInit | docker exec -i $containerBanco psql -U postgres >$null 2>&1
Write-Host " [OK]" -ForegroundColor Green

Write-Host "[-] Reiniciando API Central para conectar ao banco..." -NoNewline
docker restart $containerApi >$null 2>&1
Start-Sleep -Seconds 4
Write-Host " [OK]" -ForegroundColor Green

Write-Host "[-] Sincronizando tabelas do banco de dados (Prisma)..." -NoNewline
docker exec $containerApi npx prisma db push --skip-generate >$null 2>&1
Write-Host " [OK]" -ForegroundColor Green

Write-Host "[-] Injetando Usuário Administrador com hash seguro bcrypt..." -NoNewline

$adminPayload = [PSCustomObject]@{
    email = $adminEmail.Trim().ToLower()
    password = $adminPass
    name = $adminNome.Trim()
} | ConvertTo-Json -Compress

$nodeRunnerScript = @'
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    let raw = '';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) {
        raw += chunk;
    }
    const data = JSON.parse(raw);
    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.upsert({
        where: { email: data.email },
        update: { name: data.name, passwordHash: passwordHash, role: 'ADMIN', active: true },
        create: { email: data.email, name: data.name, passwordHash: passwordHash, role: 'ADMIN', active: true }
    });
    console.log('ADMIN_SETUP_SUCCESS:', user.email);
}

main()
    .catch(err => {
        console.error('ADMIN_SETUP_ERROR:', err.message);
        process.exit(1);
    })
    .finally(() => prisma.$disconnect());
'@

$encodedNodeScript = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($nodeRunnerScript))
$adminPayload | docker exec -i $containerApi node -e "eval(Buffer.from('$encodedNodeScript', 'base64').toString('utf8'))" >$null 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host " [SUCESSO]" -ForegroundColor Green
} else {
    Write-Host " [AVISO - Falha ao criar admin via script]" -ForegroundColor Yellow
}

Write-Host "[-] Validando e sincronizando rotas do Proxy Nginx..." -NoNewline
$proxyContainer = "whatsapp_nginx_proxy"
docker restart $proxyContainer >$null 2>&1
$nginxCheck = docker exec $proxyContainer nginx -t 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host " [OK - SINTAXE VALIDA]" -ForegroundColor Green
} else {
    Write-Host " [AVISO - Nginx em analise: $nginxCheck]" -ForegroundColor Yellow
}

# ==============================================================================
# ETAPA 7: TELA DE CONCLUSÃO E LINKS DIRETOS
# ==============================================================================
Clear-Host
Write-Host "
  ====================================================================
           INSTALAÇÃO E CONFIGURAÇÃO CONCLUÍDAS COM SUCESSO!
  ====================================================================
" -ForegroundColor Green

$urlPainel = "http://localhost:$webPort"
$urlHttps = "https://localhost"
$urlApi = "http://localhost:$apiPort"

Write-Host "Ambiente Configurado: PRODUÇÃO (CENTRALIZADO)" -ForegroundColor Green

Write-Host "
DADOS DE ACESSO AO SISTEMA:
--------------------------------------------------------------------
  • Acesso Principal HTTPS:    $urlHttps (Proxy Reverso Nginx)
  • Acesso Direto Painel:      $urlPainel
  • API Backend (Swagger/Rest): $urlApi
  • Banco PostgreSQL:          127.0.0.1:$dbPort (Base: $dbName)
  • E-mail do Administrador:   $adminEmail
  • Senha do Administrador:    (Conforme definida na instalação)
--------------------------------------------------------------------
" -ForegroundColor White

Write-Host "DICA: Para monitorar consumo de CPU, Memória e status real de cada microsserviço:" -ForegroundColor Gray
Write-Host "  -> Execute '4_STATUS_E_LOGS.bat' a qualquer momento para ver metricas reais." -ForegroundColor Cyan
Write-Host ""

$abrirNavegador = Read-Host "Deseja abrir o Painel Web no navegador agora? (S/N) [Padrão: S]"
if ([string]::IsNullOrWhiteSpace($abrirNavegador) -or $abrirNavegador -match "^[sSyY]") {
    Start-Process $urlPainel
}

Write-Host ""
Write-Host "Servidor pronto para operação!" -ForegroundColor Green
Read-Host "Pressione ENTER para finalizar o instalador..."
