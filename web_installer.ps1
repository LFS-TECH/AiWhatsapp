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

            # Verificar se as imagens essenciais já estão presentes no Docker local
            $imagesInDocker = $false
            if ($dockerOk) {
                try {
                    $imgApi = (docker images -q aiwhatsapp-api_central 2>$null)
                    $imgWeb = (docker images -q aiwhatsapp-painel_web 2>$null)
                    if ($imgApi -and $imgWeb) {
                        $imagesInDocker = $true
                    }
                } catch {}
            }

            # Se não estiverem no Docker, verificar se o arquivo imagens_docker.tar existe nos caminhos conhecidos
            $tarFoundVal = $false
            $desktopTar = [System.IO.Path]::Combine($env:USERPROFILE, "Desktop\imagens_docker.tar")
            $knownTarPaths = @(
                "imagens_docker.tar",
                (Join-Path $PSScriptRoot "imagens_docker.tar"),
                "dados\imagens_docker.tar",
                (Join-Path $PSScriptRoot "dados\imagens_docker.tar"),
                "prod\dados\imagens_docker.tar",
                (Join-Path $PSScriptRoot "prod\dados\imagens_docker.tar"),
                "teste\dados\imagens_docker.tar",
                (Join-Path $PSScriptRoot "teste\dados\imagens_docker.tar"),
                $desktopTar
            )

            foreach ($tp in $knownTarPaths) {
                if (Test-Path $tp) {
                    try {
                        $tarFoundVal = (Resolve-Path $tp).Path
                    } catch {
                        $tarFoundVal = $tp
                    }
                    break
                }
            }

            $imagesReady = [bool]($imagesInDocker -or ($tarFoundVal -ne $false))

            $jsonObj = @{
                cpu = $cpu
                ram_total = $ramTotal
                ram_free = $ramFree
                drive = $drive
                disk_free = $diskFree
                docker_running = $dockerOk
                images_in_docker = [bool]$imagesInDocker
                tar_found = $tarFoundVal
                images_ready = $imagesReady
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
            $progressFile = Join-Path $PSScriptRoot "installer\progress.json"
            $statusJson = '{"percent":0,"current_task":"Aguardando início...","logs":[],"done":false,"error":null,"redirect_url":null}'
            if (Test-Path $progressFile) {
                try {
                    $statusJson = [System.IO.File]::ReadAllText($progressFile, [System.Text.Encoding]::UTF8)
                } catch {}
            }
            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes($statusJson)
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

            # Salvar configuração para o runner
            $configFile = Join-Path $PSScriptRoot "installer\config.json"
            $progressFile = Join-Path $PSScriptRoot "installer\progress.json"
            [System.IO.File]::WriteAllText($configFile, $bodyText, [System.Text.Encoding]::UTF8)

            # Inicializar arquivo de progresso
            $initialProgress = @{
                percent = 5
                current_task = "Iniciando processo de instalação..."
                logs = @("[$(Get-Date -Format 'HH:mm:ss')] Requisição de instalação recebida com sucesso.")
                done = $false
                error = $null
                redirect_url = $null
            } | ConvertTo-Json -Depth 5
            [System.IO.File]::WriteAllText($progressFile, $initialProgress, [System.Text.Encoding]::UTF8)

            # Iniciar runner independente via Start-Process (desacoplado, com runspace completo)
            $runnerScript = Join-Path $PSScriptRoot "run_install.ps1"
            Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$runnerScript`" -ConfigFile `"$configFile`"" -WindowStyle Hidden

            # Responder imediatamente ao frontend que a instalação começou
            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes('{"status":"started"}')
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $jsonBytes.Length
            $response.OutputStream.Write($jsonBytes, 0, $jsonBytes.Length)
            $response.Close()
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
