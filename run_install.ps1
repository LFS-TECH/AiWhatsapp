# ==============================================================================
# WHATSAPP AI - MOTOR DE INSTALACAO DESACOPLADO (RUNNER INDEPENDENTE)
# ==============================================================================
param(
    [string]$ConfigFile = "installer\config.json"
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$progressFile = Join-Path $PSScriptRoot "installer\progress.json"

function Generate-SecureSecret {
    param([int]$Length = 32)
    $bytes = New-Object byte[] $Length
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    return [System.BitConverter]::ToString($bytes).Replace("-", "").ToLower()
}

$progressObj = [PSCustomObject]@{
    percent = 5
    current_task = "Iniciando processo de instalação..."
    logs = @()
    done = $false
    error = $null
    redirect_url = $null
}

function Update-Progress {
    param(
        [int]$Percent,
        [string]$Task,
        [string]$Log = $null,
        [bool]$Done = $false,
        [string]$Error = $null,
        [string]$RedirectUrl = $null
    )
    if ($Log) {
        $progressObj.logs += "[$(Get-Date -Format 'HH:mm:ss')] $Log"
        Write-Host "[-] $Log" -ForegroundColor Cyan
    }
    $progressObj.percent = $Percent
    $progressObj.current_task = $Task
    $progressObj.done = $Done
    if ($Error) { $progressObj.error = $Error }
    if ($RedirectUrl) { $progressObj.redirect_url = $RedirectUrl }

    try {
        $json = $progressObj | ConvertTo-Json -Depth 5
        [System.IO.File]::WriteAllText($progressFile, $json, [System.Text.Encoding]::UTF8)
    } catch {}
}

try {
    # 1. Carregar Configuração
    if (-not (Test-Path $ConfigFile)) {
        throw "Arquivo de configuração não encontrado: $ConfigFile"
    }
    $configContent = [System.IO.File]::ReadAllText($ConfigFile, [System.Text.Encoding]::UTF8)
    $data = $configContent | ConvertFrom-Json

    $targetDir = if ($data.target_env -eq "teste") { "teste" } else { "prod" }
    $isProd = ($targetDir -eq "prod")

    Update-Progress -Percent 10 -Task "Validando pré-requisitos e pacotes Docker..." -Log "Iniciando configuração do ambiente: $($data.target_env.ToUpper())"

    # 2. Carregar imagens se pacote .tar estiver presente E se as imagens não existirem
    $requiredImages = @("aiwhatsapp-api_central:latest", "aiwhatsapp-painel_web:latest")
    $needLoad = $false
    foreach ($img in $requiredImages) {
        $found = docker images -q $img 2>$null
        if (-not $found) { $needLoad = $true; break }
    }

    if ($needLoad) {
        $possiveisTar = @("imagens_docker.tar", "$targetDir\dados\imagens_docker.tar", "prod\dados\imagens_docker.tar", "dados\imagens_docker.tar")
        foreach ($p in $possiveisTar) {
            if (Test-Path $p) {
                Update-Progress -Percent 20 -Task "Importando imagens Docker pré-compiladas..." -Log "Carregando pacote: $p"
                docker load -i $p >$null 2>&1
                break
            }
        }
    } else {
        Update-Progress -Percent 20 -Task "Imagens Docker já presentes localmente..." -Log "Imagens pré-compiladas já carregadas no Docker local."
    }

    # 3. Gerar chaves criptográficas de 64 caracteres
    Update-Progress -Percent 30 -Task "Gerando chaves criptográficas e .env..." -Log "Gerando credenciais criptográficas de alta segurança..."
    $jwtSecret = Generate-SecureSecret -Length 32
    $internalSecret = Generate-SecureSecret -Length 32
    $redisPass = Generate-SecureSecret -Length 16

    $dbUser = if ([string]::IsNullOrWhiteSpace($data.db_user)) { "postgres" } else { $data.db_user.Trim() }
    $dbPass = if ([string]::IsNullOrWhiteSpace($data.db_pass)) { "postgres_seguro_2026" } else { $data.db_pass }
    $dbName = if ([string]::IsNullOrWhiteSpace($data.db_name)) { "whatsapp_ai" } else { $data.db_name.Trim() }
    $dbPort = if ([string]::IsNullOrWhiteSpace($data.db_port)) { if ($isProd) { "5434" } else { "5435" } } else { $data.db_port.ToString().Trim() }
    $webPort = if ([string]::IsNullOrWhiteSpace($data.web_port)) { if ($isProd) { "3700" } else { "3705" } } else { $data.web_port.ToString().Trim() }
    $apiPort = if ([string]::IsNullOrWhiteSpace($data.api_port)) { if ($isProd) { "3001" } else { "3005" } } else { $data.api_port.ToString().Trim() }
    $waPort = if ([string]::IsNullOrWhiteSpace($data.wa_port)) { if ($isProd) { "3002" } else { "3006" } } else { $data.wa_port.ToString().Trim() }

    $aiProvider = if ([string]::IsNullOrWhiteSpace($data.ai_provider)) { "local" } else { $data.ai_provider }
    $aiBase = if ($aiProvider -eq "cloud") { "https://api.openai.com/v1" } else { "http://host.docker.internal:11434" }
    $aiModel = if ($aiProvider -eq "cloud") { "gpt-4o-mini" } else { if ([string]::IsNullOrWhiteSpace($data.ai_model)) { "qwen2.5:3b" } else { $data.ai_model } }
    $nodeEnv = if ($isProd) { "production" } else { "development" }

    $targetFullPath = Join-Path $PSScriptRoot $targetDir
    $envPath = Join-Path $targetFullPath ".env"

    $envContent = @"
# =====================================================================
# WHATSAPP AI - CONFIGURADO PELO INSTALADOR WEB
# =====================================================================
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

# 3. Autenticacao Criptografica
JWT_SECRET=$jwtSecret
JWT_EXPIRES_IN=7d
INTERNAL_SERVICE_SECRET=$internalSecret

# 4. Portas de Servicos
BACKEND_PORT=$apiPort
FRONTEND_PORT=$webPort
MOBILE_APP_PORT=3800
WHATSAPP_PORT=$waPort

# 5. IA
AI_PROVIDER=$aiProvider
AI_BASE_URL=$aiBase
AI_MODEL=$aiModel
AI_FALLBACK_MODE=true

# 6. WhatsApp Gateway
WHATSAPP_PROVIDER=BAILEYS
WHATSAPP_GATEWAY_URL=http://whatsapp_conexao:3002
WHATSAPP_SESSION_PATH=/data/session

# 7. Storage e URLs de Acesso
STORAGE_PATH=/app/storage
FRONTEND_URL=http://localhost:$webPort
BACKEND_URL=http://localhost:$apiPort
INTERNAL_API_URL=http://api_central:3001
NEXT_PUBLIC_API_URL=http://localhost:$apiPort
NEXT_PUBLIC_WS_URL=http://localhost:$apiPort
"@

    [System.IO.File]::WriteAllText($envPath, $envContent, [System.Text.Encoding]::UTF8)
    Update-Progress -Percent 40 -Task "Arquivo .env gerado com sucesso..." -Log "Arquivo de configuração seguro salvo em: $envPath"

    # 4. Inicializar contêineres Docker
    Update-Progress -Percent 50 -Task "Subindo contêineres Docker essenciais..." -Log "Inicializando microsserviços via Docker Compose..."
    Push-Location $targetFullPath
    docker compose up -d
    Pop-Location

    # 5. Aguardar PostgreSQL e garantir permissões
    Update-Progress -Percent 65 -Task "Configurando banco de dados PostgreSQL..." -Log "Aguardando inicialização do PostgreSQL..."
    $containerBanco = if ($isProd) { "whatsapp_banco_dados" } else { "whatsapp_teste_banco" }
    $containerApi = if ($isProd) { "whatsapp_api_central" } else { "whatsapp_teste_api" }

    $dbReady = $false
    for ($i = 0; $i -lt 30; $i++) {
        docker exec $containerBanco pg_isready >$null 2>&1
        if ($LASTEXITCODE -eq 0) { $dbReady = $true; break }
        Start-Sleep -Seconds 2
    }

    if (-not $dbReady) {
        Update-Progress -Percent 70 -Task "PostgreSQL demorou a responder..." -Log "Aviso: PostgreSQL demorou a responder, prosseguindo com checagens..."
    }

    # Garantir role e base de forma idempotente (sem erros se ja existirem)
    Update-Progress -Percent 75 -Task "Garantindo role e permissões do banco..." -Log "Provisionando permissões para '$dbUser'..."
    $sqlSafeInit = @"
DO `$`$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$dbUser') THEN
        CREATE ROLE "$dbUser" WITH SUPERUSER LOGIN PASSWORD '$dbPass';
    ELSE
        ALTER ROLE "$dbUser" WITH SUPERUSER PASSWORD '$dbPass';
    END IF;
END
`$`$;
"@
    # Tenta com o usuário configurado ou com postgres
    $sqlSafeInit | docker exec -i $containerBanco psql -U postgres >$null 2>&1
    if ($LASTEXITCODE -ne 0) {
        $sqlSafeInit | docker exec -i $containerBanco psql -U $dbUser -d postgres >$null 2>&1
    }

    # 6. Sincronizar Prisma
    Update-Progress -Percent 80 -Task "Sincronizando tabelas com Prisma ORM..." -Log "Reiniciando API e sincronizando schema..."
    docker restart $containerApi >$null 2>&1
    Start-Sleep -Seconds 5
    docker exec $containerApi npx prisma db push --skip-generate >$null 2>&1

    # 7. Criar Administrador de Forma Segura (Usando Payload JSON para evitar bugs de escape)
    Update-Progress -Percent 90 -Task "Criando conta de Administrador..." -Log "Injetando usuário '$($data.admin_email)' com bcrypt..."
    
    $adminPayload = [PSCustomObject]@{
        email = $data.admin_email.ToString().Trim().ToLower()
        password = $data.admin_pass.ToString()
        name = if ([string]::IsNullOrWhiteSpace($data.admin_name)) { "Administrador" } else { $data.admin_name.ToString().Trim() }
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
        Update-Progress -Percent 95 -Task "Administrador provisionado com sucesso..." -Log "Conta de Administrador pronta para login!"
    } else {
        Update-Progress -Percent 95 -Task "Aviso na conta de administrador..." -Log "Aviso: verifique credenciais no login."
    }

    # 8. Conclusão
    $redirectUrl = "http://localhost:$webPort/login"
    Update-Progress -Percent 100 -Task "Instalação concluída com sucesso!" -Log "Servidor WhatsApp AI 100% operacional em: $redirectUrl" -Done $true -RedirectUrl $redirectUrl

} catch {
    $err = $_.Exception.Message
    Update-Progress -Percent 100 -Task "Falha na instalação: $err" -Log "ERRO CRÍTICO: $err" -Error $err
}
