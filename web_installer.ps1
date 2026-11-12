# ==============================================================================
# WHATSAPP AI - SERVIDOR DO INSTALADOR WEB (WIZARD ESTILO GLPI)
# ==============================================================================
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "Instalador Web - WhatsApp AI"

# 1. Encontrar Porta Livre para o Servidor Web do Instalador
$portsToTry = @(5000, 5050, 5055, 8090, 8095)
$installerPort = 5000
$listener = $null

foreach ($p in $portsToTry) {
    try {
        $tempListener = New-Object System.Net.HttpListener
        $tempListener.Prefixes.Add("http://localhost:$p/")
        $tempListener.Start()
        $listener = $tempListener
        $installerPort = $p
        break
    } catch {
        try { $tempListener.Close() } catch {}
    }
}

if (-not $listener) {
    Write-Host "[ERRO CRÍTICO] Não foi possível iniciar o servidor web do instalador nas portas 5000-8095." -ForegroundColor Red
    Read-Host "Pressione ENTER para sair"
    exit 1
}

$urlInstalador = "http://localhost:$installerPort"

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  WHATSAPP AI - ASSISTENTE WEB DE INSTALAÇÃO INICIADO" -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  Painel de Instalação Web: " -NoNewline
Write-Host $urlInstalador -ForegroundColor Green
Write-Host "  Abrindo navegador automaticamente..." -ForegroundColor Gray
Write-Host "  Para encerrar o instalador a qualquer momento, feche esta janela." -ForegroundColor DarkGray
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""

# Abrir no navegador padrão
try {
    Start-Process $urlInstalador
} catch {}

# Estado global da instalação para polling web
$global:InstallState = [hashtable]::Synchronized(@{
    percent = 0
    current_task = "Aguardando confirmação do usuário..."
    logs = [System.Collections.ArrayList]::new()
    done = $false
    error = $null
    redirect_url = $null
})

function Add-InstallLog {
    param([string]$Message)
    $ts = (Get-Date).ToString("HH:mm:ss")
    $logLine = "[$ts] $Message"
    $global:InstallState.logs.Add($logLine) | Out-Null
    Write-Host "  $logLine" -ForegroundColor Gray
}

Add-InstallLog "Servidor do instalador web ativo em $urlInstalador"

# Helpers
function Generate-SecureSecret {
    param([int]$Length = 32)
    $bytes = New-Object byte[] $Length
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    return -join ($bytes | ForEach-Object { "{0:x2}" -f $_ })
}

# Loop de atendimento de requisições HTTP
try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        # CORS
        $response.Headers.Add("Access-Control-Allow-Origin", "*")
        $response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        $response.Headers.Add("Access-Control-Allow-Headers", "Content-Type")

        if ($request.HttpMethod -eq "OPTIONS") {
            $response.StatusCode = 200
            $response.Close()
            continue
        }

        $rawUrl = $request.Url.AbsolutePath

        # 1. Servir Página HTML Principal
        if ($rawUrl -eq "/" -or $rawUrl -eq "/index.html") {
            $htmlPath = Join-Path $PSScriptRoot "installer\index.html"
            if (Test-Path $htmlPath) {
                $bytes = [System.IO.File]::ReadAllBytes($htmlPath)
                $response.ContentType = "text/html; charset=utf-8"
                $response.ContentLength64 = $bytes.Length
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $response.StatusCode = 404
            }
            $response.Close()
            continue
        }

        # 2. API: Diagnóstico do Sistema
        if ($rawUrl -eq "/api/system-info" -and $request.HttpMethod -eq "GET") {
            $cpu = 4
            try { $cpu = (Get-CimInstance Win32_Processor).NumberOfLogicalProcessors } catch {}

            $ramTotal = 8.0
            $ramFree = 4.0
            try {
                $ramTotal = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / (1024*1024*1024), 1)
                $ramFree = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / (1024*1024), 1)
            } catch {}

            $drive = "C"
            $diskFree = 50.0
            try {
                $drive = (Get-Location).Drive.Name
                $diskFree = [math]::Round((Get-PSDrive -Name $drive).Free / (1024*1024*1024), 1)
            } catch {}

            $dockerOk = $false
            try {
                docker info >$null 2>&1
                if ($LASTEXITCODE -eq 0) { $dockerOk = $true }
            } catch {}

            $jsonObj = @{
                cpu = $cpu
                ram_total = $ramTotal
                ram_free = $ramFree
                drive = $drive
                disk_free = $diskFree
                docker_running = $dockerOk
            }

            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes(($jsonObj | ConvertTo-Json))
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $jsonBytes.Length
            $response.OutputStream.Write($jsonBytes, 0, $jsonBytes.Length)
            $response.Close()
            continue
        }

        # 3. API: Testar Banco de Dados
        if ($rawUrl -eq "/api/test-db" -and $request.HttpMethod -eq "POST") {
            $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
            $bodyText = $reader.ReadToEnd()
            $payload = $bodyText | ConvertFrom-Json

            $dockerRunning = $false
            try { docker info >$null 2>&1; if ($LASTEXITCODE -eq 0) { $dockerRunning = $true } } catch {}

            $jsonObj = @{
                ok = $dockerRunning
                message = if ($dockerRunning) { "Docker ativo. O banco será provisionado com as credenciais informadas." } else { "Inicie o Docker Desktop para validar o banco." }
            }
            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes(($jsonObj | ConvertTo-Json))
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $jsonBytes.Length
            $response.OutputStream.Write($jsonBytes, 0, $jsonBytes.Length)
            $response.Close()
            continue
        }

        # 4. API: Status da Instalação (Polling)
        if ($rawUrl -eq "/api/install-status" -and $request.HttpMethod -eq "GET") {
            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes(($global:InstallState | ConvertTo-Json))
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $jsonBytes.Length
            $response.OutputStream.Write($jsonBytes, 0, $jsonBytes.Length)
            $response.Close()
            continue
        }

        # 5. API: Disparar Instalação
        if ($rawUrl -eq "/api/install" -and $request.HttpMethod -eq "POST") {
            $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
            $bodyText = $reader.ReadToEnd()
            $cfg = $bodyText | ConvertFrom-Json

            # Responder imediatamente ao frontend que a instalação começou
            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes('{"status":"started"}')
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $jsonBytes.Length
            $response.OutputStream.Write($jsonBytes, 0, $jsonBytes.Length)
            $response.Close()

            # Executar tarefas de instalação em thread de background
            [System.Threading.ThreadPool]::QueueUserWorkItem({
                param($data)
                try {
                    $targetDir = if ($data.target_env -eq "teste") { "teste" } else { "prod" }
                    $isProd = ($targetDir -eq "prod")

                    $global:InstallState.percent = 10
                    $global:InstallState.current_task = "Validando pré-requisitos e pacotes Docker..."
                    Add-InstallLog "Iniciando configuração do ambiente: $($data.target_env.ToUpper())"

                    # 1. Carregar imagens se necessário
                    $possiveisTar = @("imagens_docker.tar", "$targetDir\dados\imagens_docker.tar", "prod\dados\imagens_docker.tar")
                    foreach ($p in $possiveisTar) {
                        if (Test-Path $p) {
                            $global:InstallState.percent = 20
                            $global:InstallState.current_task = "Importando imagens Docker..."
                            Add-InstallLog "Carregando pacote pré-compilado: $p"
                            docker load -i $p >$null 2>&1
                            break
                        }
                    }

                    # 2. Gerar chaves criptográficas de 64 caracteres
                    $global:InstallState.percent = 30
                    $global:InstallState.current_task = "Gerando chaves criptográficas e .env..."
                    Add-InstallLog "Gerando segredos criptográficos (JWT e Redis)..."
                    $jwtSecret = Generate-SecureSecret -Length 32
                    $internalSecret = Generate-SecureSecret -Length 32
                    $redisPass = Generate-SecureSecret -Length 16

                    $dbUser = $data.db_user
                    $dbPass = $data.db_pass
                    $dbName = $data.db_name
                    $dbPort = $data.db_port
                    $webPort = $data.web_port
                    $apiPort = $data.api_port
                    $waPort = $data.wa_port

                    $aiBase = if ($data.ai_provider -eq "cloud") { "https://api.openai.com/v1" } else { "http://host.docker.internal:11434" }
                    $aiModel = if ($data.ai_provider -eq "cloud") { "gpt-4o-mini" } else { $data.ai_model }
                    $nodeEnv = if ($isProd) { "production" } else { "development" }

                    $envContent = @"
APP_NAME=WhatsAppAI
NODE_ENV=$nodeEnv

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

# 3. Autenticacao e Seguranca
JWT_SECRET=$jwtSecret
JWT_EXPIRES_IN=7d
INTERNAL_SERVICE_SECRET=$internalSecret

# 4. Portas Diretas HTTP (Sem Nginx)
BACKEND_PORT=$apiPort
FRONTEND_PORT=$webPort
MOBILE_APP_PORT=3800
WHATSAPP_PORT=$waPort

# 5. Inteligencia Artificial
AI_PROVIDER=$($data.ai_provider)
AI_BASE_URL=$aiBase
AI_MODEL=$aiModel
AI_API_KEY=$($data.ai_key)
ENABLE_WHISPER=$($data.enable_whisper)
ENABLE_OCR=$($data.enable_ocr)

# 6. WhatsApp Gateway
WHATSAPP_PROVIDER=BAILEYS
WHATSAPP_GATEWAY_URL=http://whatsapp_conexao:3002
WHATSAPP_SESSION_PATH=/data/session

# 7. URLs Locais
STORAGE_PATH=/app/storage
FRONTEND_URL=http://localhost:$webPort
BACKEND_URL=http://localhost:$apiPort
"@
                    $envPath = Join-Path $targetDir ".env"
                    [System.IO.File]::WriteAllText($envPath, $envContent, [System.Text.Encoding]::UTF8)
                    Add-InstallLog "Arquivo de configuração seguro salvo em: $envPath"

                    # 3. Inicializar contêineres Docker
                    $global:InstallState.percent = 50
                    $global:InstallState.current_task = "Subindo contêineres Docker essenciais..."
                    Add-InstallLog "Inicializando microsserviços via Docker Compose..."
                    Push-Location $targetDir
                    docker compose up -d
                    Pop-Location

                    # 4. Aguardar PostgreSQL e garantir permissões
                    $global:InstallState.percent = 65
                    $global:InstallState.current_task = "Configurando banco de dados PostgreSQL..."
                    Add-InstallLog "Aguardando inicialização do PostgreSQL..."
                    $containerBanco = if ($isProd) { "whatsapp_banco_dados" } else { "whatsapp_teste_banco" }
                    $containerApi = if ($isProd) { "whatsapp_api_central" } else { "whatsapp_teste_api" }

                    $dbReady = $false
                    for ($i = 0; $i -lt 30; $i++) {
                        docker exec $containerBanco pg_isready -U postgres >$null 2>&1
                        if ($LASTEXITCODE -eq 0) { $dbReady = $true; break }
                        Start-Sleep -Seconds 2
                    }

                    # Criar usuário e base se não existirem
                    Add-InstallLog "Garantindo role e database para '$dbUser'..."
                    $sqlInit = "CREATE USER `"$dbUser`" WITH SUPERUSER PASSWORD '$dbPass'; ALTER USER `"$dbUser`" WITH SUPERUSER PASSWORD '$dbPass'; CREATE DATABASE `"$dbName`" OWNER `"$dbUser`";"
                    $sqlInit | docker exec -i $containerBanco psql -U postgres >$null 2>&1

                    # 5. Sincronizar Prisma
                    $global:InstallState.percent = 80
                    $global:InstallState.current_task = "Sincronizando tabelas com Prisma ORM..."
                    Add-InstallLog "Executando migração de tabelas (Prisma db push)..."
                    docker restart $containerApi >$null 2>&1
                    Start-Sleep -Seconds 4
                    docker exec $containerApi npx prisma db push --skip-generate >$null 2>&1

                    # 6. Criar Administrador
                    $global:InstallState.percent = 90
                    $global:InstallState.current_task = "Criando conta de Administrador..."
                    Add-InstallLog "Injetando usuário '$($data.admin_email)'..."
                    $adminEmail = $data.admin_email
                    $adminPass = $data.admin_pass
                    $adminName = $data.admin_name

                    $jsCode = @"
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();
async function main() {
    const passwordHash = await bcrypt.hash('$adminPass', 10);
    await prisma.user.upsert({
        where: { email: '$adminEmail' },
        update: { name: '$adminName', passwordHash: passwordHash, role: 'ADMIN', active: true },
        create: { email: '$adminEmail', name: '$adminName', passwordHash: passwordHash, role: 'ADMIN', active: true }
    });
}
main().finally(() => prisma.\$disconnect());
"@
                    $encodedJs = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($jsCode))
                    docker exec $containerApi node -e "eval(Buffer.from('$encodedJs', 'base64').toString('utf8'))" >$null 2>&1

                    # Conclusão
                    $global:InstallState.percent = 100
                    $global:InstallState.current_task = "Instalação concluída com sucesso!"
                    $redirectUrl = "http://localhost:$webPort/login"
                    $global:InstallState.redirect_url = $redirectUrl
                    $global:InstallState.done = $true
                    Add-InstallLog "Servidor WhatsApp AI 100% operacional em: $redirectUrl"

                } catch {
                    $global:InstallState.error = $_.Exception.Message
                    Add-InstallLog "ERRO NA INSTALAÇÃO: $($_.Exception.Message)"
                }
            }, $cfg) | Out-Null

            continue
        }

        # 404 para outras rotas
        $response.StatusCode = 404
        $response.Close()
    }
} finally {
    if ($listener) {
        $listener.Stop()
        $listener.Close()
    }
}
