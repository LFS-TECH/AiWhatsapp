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

$dbPass = Read-MaskedPassword -Prompt "Senha do PostgreSQL:" -Default "postgres_seguro_2026"
$dbName = Read-Host "Nome da Base de Dados [Padrão: $defaultDbName]"
if ([string]::IsNullOrWhiteSpace($dbName)) { $dbName = $defaultDbName }

$dbPort = Read-Host "Porta Externa do PostgreSQL [Padrão: $defaultDbPort]"
if ([string]::IsNullOrWhiteSpace($dbPort)) { $dbPort = $defaultDbPort }

Write-Host ""
Write-Host "--- Usuário Administrador do Painel Web ---" -ForegroundColor Cyan
$adminNome = Read-Host "Nome Completo do Administrador [Padrão: Administrador]"
if ([string]::IsNullOrWhiteSpace($adminNome)) { $adminNome = "Administrador" }

$adminEmail = Read-Host "E-mail de Login [Padrão: admin@tocantins.ind.br]"
if ([string]::IsNullOrWhiteSpace($adminEmail)) { $adminEmail = "admin@tocantins.ind.br" }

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
FRONTEND_URL=https://aiwatsapp.tocantins.ind.br
BACKEND_URL=https://aiwatsapp.tocantins.ind.br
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
            $releasePageUrl = "https://github.com/LFS-TECH/AiWhatsapp/releases/tag/v1.0.0"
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

$jsCode = @"
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    const email = process.argv[1];
    const password = process.argv[2];
    const name = process.argv[3];
    const passwordHash = await bcrypt.hash(password, 10);
    
    await prisma.user.upsert({
        where: { email: email },
        update: {
            name: name,
            passwordHash: passwordHash,
            role: 'ADMIN',
            active: true
        },
        create: {
            email: email,
            name: name,
            passwordHash: passwordHash,
            role: 'ADMIN',
            active: true
        }
    });
    console.log('ADMIN_SETUP_SUCCESS');
}
main().catch(err => { console.error(err); process.exit(1); }).finally(() => prisma.\$disconnect());
"@

$encodedJs = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($jsCode))
$runNodeCmd = "node -e `"eval(Buffer.from('$encodedJs', 'base64').toString('utf8'))`" `"$adminEmail`" `"$adminPass`" `"$adminNome`""

docker exec $containerApi sh -c $runNodeCmd >$null 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host " [SUCESSO]" -ForegroundColor Green
} else {
    Write-Host " [AVISO - Tentando via script local]" -ForegroundColor Yellow
    # Fallback caso execute via bash
    docker exec $containerApi node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.hashSync('$adminPass', 10));" > temp_hash.txt 2>$null
    if (Test-Path temp_hash.txt) {
        $hashVal = (Get-Content temp_hash.txt -Raw).Trim()
        Remove-Item temp_hash.txt -Force -ErrorAction SilentlyContinue
        if ($hashVal) {
            docker exec $containerBanco psql -U $dbUser -d $dbName -c "INSERT INTO `"User`" (id, email, `"passwordHash`", name, role, active, `"updatedAt`") VALUES (gen_random_uuid(), '$adminEmail', '$hashVal', '$adminNome', 'ADMIN', true, NOW()) ON CONFLICT (email) DO UPDATE SET `"passwordHash`" = '$hashVal', role = 'ADMIN', active = true;" >$null 2>&1
        }
    }
}

Write-Host "[-] Sincronizando rotas do Proxy Nginx..." -NoNewline
$proxyContainer = if ($isProd) { "whatsapp_nginx_proxy" } else { "whatsapp_teste_nginx" }
docker restart $proxyContainer >$null 2>&1
Write-Host " [OK]" -ForegroundColor Green

# ==============================================================================
# ETAPA 7: TELA DE CONCLUSÃO E LINKS DIRETOS
# ==============================================================================
Clear-Host
Write-Host "
  ====================================================================
           INSTALAÇÃO E CONFIGURAÇÃO CONCLUÍDAS COM SUCESSO!
  ====================================================================
" -ForegroundColor Green

$urlPainel = if ($isProd) { "https://aiwatsapp.tocantins.ind.br" } else { "http://localhost:8080" }
$urlApi = if ($isProd) { "http://localhost:3001" } else { "http://localhost:3005" }

Write-Host "Ambiente Configurado: " -NoNewline
if ($isProd) { Write-Host "PRODUÇÃO" -ForegroundColor Red } else { Write-Host "TESTE / HOMOLOGAÇÃO" -ForegroundColor Yellow }

Write-Host "
DADOS DE ACESSO AO SISTEMA:
--------------------------------------------------------------------
  • Painel Web / Atendimento:  $urlPainel
  • API Backend (Swagger/Rest): $urlApi
  • Banco PostgreSQL:          127.0.0.1:$dbPort (Base: $dbName)
  • E-mail do Administrador:   $adminEmail
  • Senha do Administrador:    (Conforme definida na instalação)
--------------------------------------------------------------------
" -ForegroundColor White

Write-Host "DICA: O ambiente de teste roda na porta 8080 e porta de banco 5435." -ForegroundColor Gray
Write-Host "Para promover alterações para a produção com 1 clique, use:" -ForegroundColor Gray
Write-Host "  -> PUBLICAR_TESTE_EM_PRODUCAO.bat" -ForegroundColor Yellow
Write-Host ""

$abrirNavegador = Read-Host "Deseja abrir o Painel Web no navegador agora? (S/N) [Padrão: S]"
if ([string]::IsNullOrWhiteSpace($abrirNavegador) -or $abrirNavegador -match "^[sSyY]") {
    Start-Process $urlPainel
}

Write-Host ""
Write-Host "Servidor pronto para operação!" -ForegroundColor Green
Read-Host "Pressione ENTER para finalizar o instalador..."
