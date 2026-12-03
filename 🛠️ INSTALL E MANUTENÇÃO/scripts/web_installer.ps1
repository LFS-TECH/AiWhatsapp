# ==============================================================================
# HELPZAPAI - SERVIDOR DO INSTALADOR WEB (WIZARD ESTILO GLPI)
# ==============================================================================
param(
    [switch]$WaitPort
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "Instalador Web - HelpZapAi"
$projectRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent

$isAdmin = $false
try {
    $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
} catch {}

function Get-PortOccupancyMap {
    param([int[]]$Ports)

    $portStatus = @{}
    $portOwners = @{}
    $dockerProcNames = @("com.docker.backend", "vpnkit", "docker-proxy", "wslrelay", "vmmem", "vmmemwsl", "dockerd")
    $listenerByPort = @{}

    # Mapear portas publicadas por contêineres Docker ativos para identificar o sistema dono
    $dockerContainerByPort = @{}
    try {
        $psLines = docker ps --format "{{.Names}}|{{.Ports}}" 2>$null
        foreach ($line in $psLines) {
            if ($line -match "^([^|]+)\|(.*)$") {
                $cName = $Matches[1].Trim()
                $cPorts = $Matches[2]
                $matchesPorts = [regex]::Matches($cPorts, ":(\d+)->")
                foreach ($m in $matchesPorts) {
                    $pubPort = [int]$m.Groups[1].Value
                    if (-not $dockerContainerByPort.ContainsKey($pubPort)) {
                        $dockerContainerByPort[$pubPort] = $cName
                    }
                }
            }
        }
    } catch {}

    $resolveFriendlySystem = {
        param([string]$ProcName, [string]$ProcPath, [string]$FileDesc, [int]$ProcId, [int]$Port)
        if ($dockerContainerByPort.ContainsKey($Port)) {
            $cName = $dockerContainerByPort[$Port]
            if ($cName -like "whatsapp_*") { return "HelpZapAi ($cName)" }
            return "Docker ($cName)"
        }
        $low = "$ProcName".ToLower()
        $lowPath = "$ProcPath".ToLower()
        if ($ProcId -eq 4 -or $low -eq "system") { return "Windows IIS / HTTP.sys (System)" }
        if ($low -eq "httpd" -or $low -eq "apache") {
            if ($lowPath -like "*xampp*") { return "XAMPP / Apache HTTP Server" }
            if ($lowPath -like "*wamp*") { return "WampServer / Apache HTTP Server" }
            return "Apache HTTP Server (httpd)"
        }
        if ($low -eq "mysqld") { return "MySQL / MariaDB (mysqld)" }
        if ($low -eq "nginx") { return "Nginx Web Server" }
        if ($low -eq "node") { return "Node.js" }
        if ($low -eq "postgres") { return "PostgreSQL" }
        if ($low -eq "redis-server") { return "Redis Server" }
        if ($low -eq "ollama") { return "Ollama IA" }
        if ($low -eq "caddy") { return "Caddy Web Server" }
        if ($low -eq "traefik") { return "Traefik Proxy" }
        if (-not [string]::IsNullOrWhiteSpace($FileDesc)) { return "$FileDesc ($ProcName)" }
        if (-not [string]::IsNullOrWhiteSpace($ProcName)) { return $ProcName }
        return "Outro serviço no host"
    }

    try {
        $tcpListeners = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue
        foreach ($conn in $tcpListeners) {
            $pt = [int]$conn.LocalPort
            if (-not $listenerByPort.ContainsKey($pt)) {
                $procId = [int]$conn.OwningProcess
                $procName = ""
                $procPath = ""
                $fileDesc = ""
                try {
                    if ($procId -eq 4) {
                        $procName = "System"
                    } elseif ($procId -gt 0) {
                        $pObj = Get-Process -Id $procId -ErrorAction SilentlyContinue
                        if ($pObj) {
                            $procName = $pObj.ProcessName
                            try { $procPath = $pObj.Path } catch {}
                            try { $fileDesc = $pObj.MainModule.FileVersionInfo.FileDescription } catch {}
                        }
                    }
                } catch {}
                $isDockerProc = $dockerProcNames -contains "$procName".ToLower()
                $isHelpZapContainer = $dockerContainerByPort.ContainsKey($pt) -and ($dockerContainerByPort[$pt] -like "whatsapp_*")
                $isDocker = $isHelpZapContainer -or ($isDockerProc -and (-not $dockerContainerByPort.ContainsKey($pt)))
                $systemName = & $resolveFriendlySystem $procName $procPath $fileDesc $procId $pt
                $listenerByPort[$pt] = @{
                    busy = $true
                    pid = $procId
                    process = if ($procName) { $procName } else { "Desconhecido" }
                    system_name = $systemName
                    path = $procPath
                    is_docker = [bool]$isDocker
                    is_helpzap = [bool]$isHelpZapContainer
                }
            }
        }
    } catch {}

    # Fallback complementar via IPGlobalProperties (caso Get-NetTCPConnection falhe)
    try {
        $ipListeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
        foreach ($ep in $ipListeners) {
            $pt = [int]$ep.Port
            if (-not $listenerByPort.ContainsKey($pt)) {
                $isHelpZapContainer = $dockerContainerByPort.ContainsKey($pt) -and ($dockerContainerByPort[$pt] -like "whatsapp_*")
                $listenerByPort[$pt] = @{
                    busy = $true
                    pid = 0
                    process = "Em uso no host"
                    system_name = if ($isHelpZapContainer) { "HelpZapAi ($($dockerContainerByPort[$pt]))" } else { "Em uso no host" }
                    path = ""
                    is_docker = [bool]$isHelpZapContainer
                    is_helpzap = [bool]$isHelpZapContainer
                }
            }
        }
    } catch {}

    foreach ($pt in $Ports) {
        if ($listenerByPort.ContainsKey($pt)) {
            $info = $listenerByPort[$pt]
            $portStatus["$pt"] = $true
            $portOwners["$pt"] = $info
        } else {
            $portStatus["$pt"] = $false
            $portOwners["$pt"] = @{ busy = $false; pid = 0; process = ""; system_name = "Livre"; path = ""; is_docker = $false; is_helpzap = $false }
        }
    }

    return @{
        ports_in_use = $portStatus
        port_owners = $portOwners
    }
}

if ($WaitPort) {
    Start-Sleep -Milliseconds 700
}

# 1. Encontrar Porta Livre para o Servidor Web do Instalador
$portsToTry = @(5000, 5050, 5055, 8090, 8095)
$installerPort = 5000
$listener = $null

foreach ($p in $portsToTry) {
    $maxAttempts = if ($WaitPort -and $p -eq 5000) { 10 } else { 1 }
    for ($att = 0; $att -lt $maxAttempts; $att++) {
        try {
            $tempListener = New-Object System.Net.HttpListener
            $tempListener.Prefixes.Add("http://localhost:$p/")
            $tempListener.Start()
            $listener = $tempListener
            $installerPort = $p
            break
        } catch {
            try { $tempListener.Close() } catch {}
            if ($att -lt ($maxAttempts - 1)) { Start-Sleep -Milliseconds 300 }
        }
    }
    if ($listener) { break }
}

if (-not $listener) {
    Write-Host "[ERRO CRÍTICO] Não foi possível iniciar o servidor web do instalador nas portas 5000-8095." -ForegroundColor Red
    Read-Host "Pressione ENTER para sair"
    exit 1
}

$urlInstalador = "http://localhost:$installerPort"

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  HELPZAPAI - ASSISTENTE WEB DE INSTALAÇÃO INICIADO" -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  Painel de Instalação Web: " -NoNewline
Write-Host $urlInstalador -ForegroundColor Green
if ($isAdmin) {
    Write-Host "  Privilégios: Administrador (Completo)" -ForegroundColor Green
} else {
    Write-Host "  Privilégios: Usuário padrão (recomendado Executar como Administrador)" -ForegroundColor Yellow
}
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

function Test-InstallCompleted {
    param([string]$ProgressPath)
    if (-not (Test-Path $ProgressPath)) { return $false }
    try {
        $raw = [System.IO.File]::ReadAllText($ProgressPath, [System.Text.Encoding]::UTF8)
        $obj = $raw | ConvertFrom-Json
        return ($obj.done -eq $true -and (-not $obj.error))
    } catch {
        return $false
    }
}

$installStarted = $false
$doneObservedAt = $null
$pendingContext = $null
$progressFilePath = Join-Path $projectRoot "installer\progress.json"
$downloadProgressFilePath = Join-Path $projectRoot "installer\download_progress.json"
$downloadProc = $null

# Loop de atendimento de requisições HTTP
try {
    while ($listener.IsListening) {
        if ($null -ne $doneObservedAt -and (((Get-Date) - $doneObservedAt).TotalSeconds -ge 4)) {
            Write-Host "  [OK] Instalador encerrado automaticamente." -ForegroundColor Green
            break
        }

        if ($null -eq $pendingContext) {
            $pendingContext = $listener.BeginGetContext($null, $null)
        }

        $waitMs = if ($null -ne $doneObservedAt) { 500 } else { 1000 }
        if (-not $pendingContext.AsyncWaitHandle.WaitOne($waitMs)) {
            if ($installStarted -and $null -eq $doneObservedAt -and (Test-InstallCompleted -ProgressPath $progressFilePath)) {
                $doneObservedAt = Get-Date
                Write-Host "  [OK] Instalação concluída! Fechando o instalador em alguns segundos..." -ForegroundColor Green
            }
            continue
        }

        $context = $listener.EndGetContext($pendingContext)
        $pendingContext = $null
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
            $htmlPath = Join-Path $projectRoot "installer\index.html"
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

        # 1.1 Servir Favicon
        if ($rawUrl -eq "/favicon.ico" -and $request.HttpMethod -eq "GET") {
            $icoPath = Join-Path $projectRoot "installer\favicon.ico"
            if (Test-Path $icoPath) {
                $bytes = [System.IO.File]::ReadAllBytes($icoPath)
                $response.ContentType = "image/x-icon"
                $response.ContentLength64 = $bytes.Length
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $response.StatusCode = 404
            }
            $response.Close()
            continue
        }

        # 1.2 Servir Logo Mascote
        if ($rawUrl -eq "/logo.png" -and $request.HttpMethod -eq "GET") {
            $logoPath = Join-Path $projectRoot "installer\logo-mascote.png"
            if (Test-Path $logoPath) {
                $bytes = [System.IO.File]::ReadAllBytes($logoPath)
                $response.ContentType = "image/png"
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
            $cpuName = "Processador x64"
            try {
                $proc = Get-CimInstance Win32_Processor | Select-Object -First 1
                if ($proc.NumberOfLogicalProcessors) { $cpu = $proc.NumberOfLogicalProcessors }
                if ($proc.Name) { $cpuName = $proc.Name.Trim() }
            } catch {}

            $ramTotal = 8.0
            $ramFree = 4.0
            $osName = "Windows"
            try {
                $ramTotal = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / (1024*1024*1024), 1)
                $os = Get-CimInstance Win32_OperatingSystem
                $ramFree = [math]::Round($os.FreePhysicalMemory / (1024*1024), 1)
                if ($os.Caption) { $osName = $os.Caption.Trim() }
            } catch {}

            $drive = "C"
            $diskFree = 50.0
            $diskTotal = 100.0
            try {
                $drive = (Get-Location).Drive.Name
                $psDrive = Get-PSDrive -Name $drive
                $diskFree = [math]::Round($psDrive.Free / (1024*1024*1024), 1)
                $diskTotal = [math]::Round(($psDrive.Used + $psDrive.Free) / (1024*1024*1024), 1)
            } catch {}

            $lanIp = "127.0.0.1"
            try {
                $ipObj = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {
                    $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.InterfaceAlias -notlike "*Loopback*" -and $_.InterfaceAlias -notlike "*vEthernet*"
                } | Select-Object -First 1
                if ($ipObj -and $ipObj.IPAddress) { $lanIp = $ipObj.IPAddress }
            } catch {}

            $dockerOk = $false
            $dockerVersion = ""
            try {
                docker info >$null 2>&1
                if ($LASTEXITCODE -eq 0) {
                    $dockerOk = $true
                    $dockerVersion = (docker version --format "{{.Server.Version}}" 2>$null | Out-String).Trim()
                }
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

            # Verificar se o arquivo imagens_docker.tar existe nos caminhos conhecidos
            $tarFoundVal = $false
            $tarSizeMb = 0
            $desktopTar = [System.IO.Path]::Combine($env:USERPROFILE, "Desktop\imagens_docker.tar")
            $knownTarPaths = @(
                "imagens_docker.tar",
                (Join-Path $projectRoot "imagens_docker.tar"),
                "dados\imagens_docker.tar",
                (Join-Path $projectRoot "dados\imagens_docker.tar"),
                "prod\dados\imagens_docker.tar",
                (Join-Path $projectRoot "prod\dados\imagens_docker.tar"),
                $desktopTar
            )

            foreach ($tp in $knownTarPaths) {
                if (Test-Path $tp) {
                    try {
                        $resolved = (Resolve-Path $tp).Path
                        $tarFoundVal = $resolved
                        $tarSizeMb = [math]::Round((Get-Item $resolved).Length / (1024*1024), 1)
                    } catch {
                        $tarFoundVal = $tp
                    }
                    break
                }
            }

            # Checar uso real das portas padrão no host (com processo dono)
            $portsToCheck = @(80, 443, 3001, 3002, 3700, 3800, 5434, 6379, 11434)
            $portMap = Get-PortOccupancyMap -Ports $portsToCheck
            $portStatus = $portMap.ports_in_use
            $portOwners = $portMap.port_owners

            $imagesReady = [bool]($imagesInDocker -or ($tarFoundVal -ne $false))

            $jsonObj = @{
                cpu = $cpu
                cpu_name = $cpuName
                os_name = $osName
                ram_total = $ramTotal
                ram_free = $ramFree
                drive = $drive
                disk_free = $diskFree
                disk_total = $diskTotal
                lan_ip = $lanIp
                docker_running = $dockerOk
                docker_version = $dockerVersion
                images_in_docker = [bool]$imagesInDocker
                tar_found = $tarFoundVal
                tar_size_mb = $tarSizeMb
                images_ready = $imagesReady
                repo_public_url = "https://github.com/LFS-TECH/AiWhatsapp"
                ports_in_use = $portStatus
                port_owners = $portOwners
                ssl_exists = [bool](Test-Path (Join-Path $projectRoot "prod\ssl\aiwatsapp.crt"))
                is_admin = [bool]$isAdmin
                launcher_file = "1_INSTALAR_OU_ATUALIZAR.bat"
            }

            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes(($jsonObj | ConvertTo-Json -Depth 4))
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $jsonBytes.Length
            $response.OutputStream.Write($jsonBytes, 0, $jsonBytes.Length)
            $response.Close()
            continue
        }

        # 2.1 API: Checar disponibilidade de portas customizadas em tempo real
        if ($rawUrl -eq "/api/check-ports" -and $request.HttpMethod -eq "POST") {
            $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
            $bodyText = $reader.ReadToEnd()
            $payload = $bodyText | ConvertFrom-Json
            $parsedPorts = @()
            foreach ($p in $payload.ports) {
                $pInt = 0
                if ([int]::TryParse("$p", [ref]$pInt) -and $pInt -gt 0) {
                    $parsedPorts += $pInt
                }
            }
            $portMap = Get-PortOccupancyMap -Ports $parsedPorts
            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes((@{
                ports_in_use = $portMap.ports_in_use
                port_owners = $portMap.port_owners
            } | ConvertTo-Json -Depth 4))
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $jsonBytes.Length
            $response.OutputStream.Write($jsonBytes, 0, $jsonBytes.Length)
            $response.Close()
            continue
        }

        # 2.1b API: Sugerir automaticamente portas livres sem conflitos para toda a stack
        if ($rawUrl -eq "/api/suggest-ports" -and $request.HttpMethod -eq "POST") {
            $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
            $bodyText = $reader.ReadToEnd()
            $payload = if ([string]::IsNullOrWhiteSpace($bodyText)) { @{} } else { $bodyText | ConvertFrom-Json }

            $specs = @(
                @{ key = "http_port";   default = 80;    candidates = @(80, 8080, 8081, 8088, 8880, 8180) }
                @{ key = "https_port";  default = 443;   candidates = @(443, 8443, 8444, 9443, 4443, 7443) }
                @{ key = "web_port";    default = 3700;  candidates = @(3700, 3701, 3710, 3720, 3750, 3780) }
                @{ key = "api_port";    default = 3001;  candidates = @(3001, 3011, 3021, 3031, 3051, 3081) }
                @{ key = "mobile_port"; default = 3800;  candidates = @(3800, 3801, 3810, 3820, 3850, 3880) }
                @{ key = "db_port";     default = 5434;  candidates = @(5434, 5435, 5436, 5437, 5440, 5444) }
                @{ key = "redis_port";  default = 6379;  candidates = @(6379, 6380, 6381, 6382, 6390, 6400) }
                @{ key = "ollama_port"; default = 11434; candidates = @(11434, 11435, 11436, 11440, 11450) }
            )

            $allCandidates = @()
            foreach ($s in $specs) {
                $curVal = 0
                if ($payload -and ($payload.PSObject.Properties.Name -contains $s.key)) {
                    [void][int]::TryParse("$($payload.($s.key))", [ref]$curVal)
                }
                if ($curVal -gt 0 -and ($s.candidates -notcontains $curVal)) {
                    $allCandidates += $curVal
                }
                foreach ($c in $s.candidates) { $allCandidates += $c }
                for ($extra = ($s.default + 10); $extra -le ($s.default + 40); $extra++) {
                    $allCandidates += $extra
                }
            }
            $allCandidates = @($allCandidates | Select-Object -Unique)
            $scanMap = Get-PortOccupancyMap -Ports $allCandidates

            $chosen = @{}
            $usedInPlan = @{}
            $changedList = @()

            foreach ($s in $specs) {
                $curVal = $s.default
                if ($payload -and ($payload.PSObject.Properties.Name -contains $s.key)) {
                    $parsedCur = 0
                    if ([int]::TryParse("$($payload.($s.key))", [ref]$parsedCur) -and $parsedCur -gt 0) {
                        $curVal = $parsedCur
                    }
                }

                $pool = @($curVal) + @($s.candidates | Where-Object { $_ -ne $curVal }) + @(for ($extra = ($s.default + 10); $extra -le ($s.default + 40); $extra++) { $extra })
                $picked = $curVal
                foreach ($cand in $pool) {
                    if ($usedInPlan.ContainsKey($cand)) { continue }
                    $owner = $scanMap.port_owners["$cand"]
                    $isOccupiedByOther = $owner -and $owner.busy -and (-not $owner.is_docker)
                    if (-not $isOccupiedByOther) {
                        $picked = $cand
                        break
                    }
                }
                $usedInPlan[$picked] = $true
                $chosen[$s.key] = $picked
                if ($picked -ne $curVal) {
                    $changedList += @{ key = $s.key; from = $curVal; to = $picked }
                }
            }

            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes((@{
                ports = $chosen
                changed = $changedList
                ports_in_use = $scanMap.ports_in_use
                port_owners = $scanMap.port_owners
            } | ConvertTo-Json -Depth 4))
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $jsonBytes.Length
            $response.OutputStream.Write($jsonBytes, 0, $jsonBytes.Length)
            $response.Close()
            continue
        }

        # 2.2 API: Download direto do Certificado Digital SSL (.crt)
        if ($rawUrl -eq "/api/download-cert" -and $request.HttpMethod -eq "GET") {
            $certPath = Join-Path $projectRoot "prod\ssl\aiwatsapp.crt"
            if (Test-Path $certPath) {
                $certBytes = [System.IO.File]::ReadAllBytes($certPath)
                $response.ContentType = "application/x-x509-ca-cert"
                $response.Headers.Add("Content-Disposition", "attachment; filename=helpzapai-certificado.crt")
                $response.ContentLength64 = $certBytes.Length
                $response.OutputStream.Write($certBytes, 0, $certBytes.Length)
            } else {
                $response.StatusCode = 404
            }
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

            $dbPortBusy = $false
            $pInt = 5434
            [void][int]::TryParse("$($payload.db_port)", [ref]$pInt)
            try {
                $listeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
                foreach ($ep in $listeners) { if ($ep.Port -eq $pInt) { $dbPortBusy = $true; break } }
            } catch {}

            $msg = if (-not $dockerRunning) {
                "Inicie o Docker Desktop para provisionar o PostgreSQL 16."
            } elseif ($dbPortBusy) {
                "Docker ativo. A porta $pInt já está em uso no host — certifique-se de que seja o contêiner whatsapp_banco_dados ou escolha outra porta."
            } else {
                "Docker ativo e porta $pInt livre! O PostgreSQL 16 será provisionado com o usuário '$($payload.db_user)'."
            }

            $jsonObj = @{
                ok = ($dockerRunning -and (-not $dbPortBusy))
                docker_running = $dockerRunning
                port_busy = $dbPortBusy
                message = $msg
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
            $statusJson = '{"percent":0,"current_task":"Aguardando início...","logs":[],"done":false,"error":null,"redirect_url":null}'
            if (Test-Path $progressFilePath) {
                try {
                    $statusJson = [System.IO.File]::ReadAllText($progressFilePath, [System.Text.Encoding]::UTF8)
                } catch {}
            }
            $jsonBytes = [System.Text.Encoding]::UTF8.GetBytes($statusJson)
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $jsonBytes.Length
            $response.OutputStream.Write($jsonBytes, 0, $jsonBytes.Length)
            $response.Close()
            if ($installStarted -and $null -eq $doneObservedAt -and (Test-InstallCompleted -ProgressPath $progressFilePath)) {
                $doneObservedAt = Get-Date
                Write-Host "  [OK] Instalação concluída! Fechando o instalador em alguns segundos..." -ForegroundColor Green
            }
            continue
        }

        # 5. API: Disparar Instalação
        if ($rawUrl -eq "/api/install" -and $request.HttpMethod -eq "POST") {
            $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
            $bodyText = $reader.ReadToEnd()

            # Salvar configuração para o runner
            $configFile = Join-Path $projectRoot "installer\config.json"
            $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
            [System.IO.File]::WriteAllText($configFile, $bodyText, $utf8NoBom)

            # Inicializar arquivo de progresso
            $initialProgress = @{
                percent = 5
                current_task = "Iniciando processo de instalação..."
                logs = @("[$(Get-Date -Format 'HH:mm:ss')] Requisição de instalação recebida com sucesso.")
                done = $false
                error = $null
                redirect_url = $null
            } | ConvertTo-Json -Depth 5
            [System.IO.File]::WriteAllText($progressFilePath, $initialProgress, $utf8NoBom)
            $installStarted = $true
            $doneObservedAt = $null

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

        # 6. API: Reabrir instalador como Administrador via UAC
        if ($rawUrl -eq "/api/relaunch-admin" -and $request.HttpMethod -eq "POST") {
            $scriptPath = $PSCommandPath
            if (-not $scriptPath) { $scriptPath = Join-Path $PSScriptRoot "web_installer.ps1" }
            try {
                Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$scriptPath`" -WaitPort" -Verb RunAs
                $okBytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true,"status":"relaunching"}')
                $response.ContentType = "application/json; charset=utf-8"
                $response.ContentLength64 = $okBytes.Length
                $response.OutputStream.Write($okBytes, 0, $okBytes.Length)
                $response.Close()
                Write-Host "  [OK] Instalador reaberto como Administrador. Encerrando sessão anterior..." -ForegroundColor Green
                Start-Sleep -Milliseconds 300
                break
            } catch {
                $errPayload = (@{ ok = $false; cancelled = $true; error = $_.Exception.Message } | ConvertTo-Json -Compress)
                $errBytes = [System.Text.Encoding]::UTF8.GetBytes($errPayload)
                $response.StatusCode = 400
                $response.ContentType = "application/json; charset=utf-8"
                $response.ContentLength64 = $errBytes.Length
                $response.OutputStream.Write($errBytes, 0, $errBytes.Length)
                $response.Close()
                continue
            }
        }

        # 7. API: Iniciar download público de imagens_docker.tar via GitHub
        if ($rawUrl -eq "/api/download-images" -and $request.HttpMethod -eq "POST") {
            $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
            $downloaderScript = Join-Path $PSScriptRoot "baixar_imagens.ps1"
            $targetDadosDir = Join-Path $projectRoot "dados"
            if (-not (Test-Path $targetDadosDir)) {
                New-Item -ItemType Directory -Path $targetDadosDir -Force | Out-Null
            }
            $targetTarFile = Join-Path $targetDadosDir "imagens_docker.tar"

            if ($null -eq $downloadProc -or $downloadProc.HasExited) {
                $initDl = @{
                    percent = 2
                    stage = "Iniciando download do repositório público GitHub..."
                    mb_read = 0
                    total_mb = 0
                    speed_mb = 0
                    done = $false
                    error = $null
                } | ConvertTo-Json -Compress
                [System.IO.File]::WriteAllText($downloadProgressFilePath, $initDl, $utf8NoBom)
                $downloadProc = Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$downloaderScript`" -TargetFile `"$targetTarFile`" -ProgressFile `"$downloadProgressFilePath`" -AutoLoad" -WindowStyle Hidden -PassThru
            }

            $okBytes = [System.Text.Encoding]::UTF8.GetBytes('{"started":true}')
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $okBytes.Length
            $response.OutputStream.Write($okBytes, 0, $okBytes.Length)
            $response.Close()
            continue
        }

        # 8. API: Status do download de imagens
        if ($rawUrl -eq "/api/download-status" -and $request.HttpMethod -eq "GET") {
            $dlJson = '{"percent":0,"stage":"Aguardando início...","mb_read":0,"total_mb":0,"speed_mb":0,"done":false,"error":null}'
            if (Test-Path $downloadProgressFilePath) {
                try {
                    $dlJson = [System.IO.File]::ReadAllText($downloadProgressFilePath, [System.Text.Encoding]::UTF8)
                } catch {}
            }
            $dlBytes = [System.Text.Encoding]::UTF8.GetBytes($dlJson)
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $dlBytes.Length
            $response.OutputStream.Write($dlBytes, 0, $dlBytes.Length)
            $response.Close()
            continue
        }

        # 404 para outras rotas
        $response.StatusCode = 404
        $response.Close()
    }
} finally {
    if ($listener) {
        try { $listener.Stop() } catch {}
        try { $listener.Close() } catch {}
    }
}
