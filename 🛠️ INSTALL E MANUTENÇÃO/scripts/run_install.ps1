# ==============================================================================
# HELPZAPAI - MOTOR DE INSTALACAO DESACOPLADO (RUNNER INDEPENDENTE)
# ==============================================================================
param(
    [string]$ConfigFile = "installer\config.json"
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$projectRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$progressFile = Join-Path $projectRoot "installer\progress.json"

function Generate-SecureSecret {
    param([int]$Length = 32)
    $bytes = New-Object byte[] $Length
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    return [System.BitConverter]::ToString($bytes).Replace("-", "").ToLower()
}

function Test-RequiredDockerImages {
    try {
        $apiImg = (docker images -q aiwhatsapp-api_central 2>$null)
        $webImg = (docker images -q aiwhatsapp-painel_web 2>$null)
        return [bool]($apiImg -and $webImg)
    } catch {
        return $false
    }
}

function Get-ContainerRunningStatus {
    param([string]$ContainerName)
    try {
        $out = docker ps --filter "name=^/${ContainerName}$" --format "{{.Status}}" 2>$null
        if ([string]::IsNullOrWhiteSpace($out)) { return $null }
        return ($out | Out-String).Trim()
    } catch {
        return $null
    }
}

function Assert-RequiredPortsAvailable {
    param(
        [array]$PortSpecs
    )

    # 1. Validar faixa numérica (1-65535) e duplicidades entre serviços configurados
    $seenPorts = @{}
    $dupErrors = @()
    foreach ($spec in $PortSpecs) {
        $pt = [int]$spec.Port
        $label = $spec.Label
        if ($pt -lt 1 -or $pt -gt 65535) {
            $dupErrors += "Porta inválida '$pt' para '$label' (use entre 1 e 65535)"
            continue
        }
        if ($seenPorts.ContainsKey($pt)) {
            $dupErrors += "Porta $pt configurada em duplicidade ('$($seenPorts[$pt])' e '$label')"
        } else {
            $seenPorts[$pt] = $label
        }
    }
    if ($dupErrors.Count -gt 0) {
        throw "Configuração de portas inválida: $($dupErrors -join '; '). Escolha portas distintas para cada serviço."
    }

    $dockerProcNames = @("com.docker.backend", "vpnkit", "docker-proxy", "wslrelay", "vmmem", "vmmemwsl", "dockerd")
    $listenerByPort = @{}

    # Mapear portas publicadas por contêineres Docker ativos para diferenciar HelpZapAi de outros projetos
    $helpzapPorts = @{}
    $otherDockerByPort = @{}
    try {
        $psLines = docker ps --format "{{.Names}}|{{.Ports}}" 2>$null
        foreach ($line in $psLines) {
            if ($line -match "^([^|]+)\|(.*)$") {
                $cName = $Matches[1].Trim()
                $cPorts = $Matches[2]
                $matchesPorts = [regex]::Matches($cPorts, ":(\d+)->")
                foreach ($m in $matchesPorts) {
                    $pubPort = [int]$m.Groups[1].Value
                    if ($cName -like "whatsapp_*") {
                        $helpzapPorts[$pubPort] = $cName
                    } elseif (-not $otherDockerByPort.ContainsKey($pubPort)) {
                        $otherDockerByPort[$pubPort] = $cName
                    }
                }
            }
        }
    } catch {}

    try {
        $tcpListeners = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue
        foreach ($conn in $tcpListeners) {
            $pt = [int]$conn.LocalPort
            if (-not $listenerByPort.ContainsKey($pt)) {
                $procId = [int]$conn.OwningProcess
                $procName = ""
                try {
                    if ($procId -eq 4) { $procName = "System (IIS/HTTP.sys)" }
                    elseif ($procId -gt 0) { $procName = (Get-Process -Id $procId -ErrorAction SilentlyContinue).ProcessName }
                } catch {}
                $isDockerProc = $dockerProcNames -contains "$procName".ToLower()
                $isHelpZap = $helpzapPorts.ContainsKey($pt)
                $listenerByPort[$pt] = @{
                    pid = $procId
                    process = if ($procName) { $procName } else { "Desconhecido" }
                    is_docker_safe = ($isHelpZap -or ($isDockerProc -and (-not $otherDockerByPort.ContainsKey($pt))))
                }
            }
        }
    } catch {}

    # Fallback caso Get-NetTCPConnection não esteja disponível
    if ($listenerByPort.Count -eq 0) {
        try {
            $ipListeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
            foreach ($ep in $ipListeners) {
                $pt = [int]$ep.Port
                if (-not $listenerByPort.ContainsKey($pt)) {
                    $isHelpZap = $helpzapPorts.ContainsKey($pt)
                    $listenerByPort[$pt] = @{ pid = 0; process = "Outro serviço no host"; is_docker_safe = $isHelpZap }
                }
            }
        } catch {}
    }

    $conflicts = @()
    foreach ($spec in $PortSpecs) {
        $pt = [int]$spec.Port
        $label = $spec.Label
        if ($helpzapPorts.ContainsKey($pt)) {
            continue
        }
        if ($otherDockerByPort.ContainsKey($pt)) {
            $conflicts += "Porta $pt ($label) já está em uso pelo contêiner Docker '$($otherDockerByPort[$pt])'"
            continue
        }
        if ($listenerByPort.ContainsKey($pt)) {
            $owner = $listenerByPort[$pt]
            if (-not $owner.is_docker_safe) {
                $pidInfo = if ($owner.pid -gt 0) { " (PID $($owner.pid))" } else { "" }
                $conflicts += "Porta $pt ($label) ocupada pelo processo '$($owner.process)'$pidInfo"
            }
        }
    }

    if ($conflicts.Count -gt 0) {
        $joined = $conflicts -join "; "
        throw "Conflito de portas detectado antes de iniciar o Docker: $joined. Encerre o serviço conflitante (ex.: Apache, XAMPP, IIS) ou altere a porta na Etapa 2 do instalador."
    }
}

function Invoke-DockerComposeSafe {
    param(
        [string]$Arguments
    )

    # Executa via cmd /c para evitar que o PowerShell transforme stderr de progresso (Pulling/Creating) em NativeCommandError
    $rawLines = cmd /c "docker compose $Arguments 2>&1"
    $exitCode = $LASTEXITCODE
    $allText = ($rawLines | ForEach-Object { "$_" }) -join "`n"
    $trimmedLines = @($rawLines | ForEach-Object { "$_".Trim() } | Where-Object { $_ -ne "" })

    $errLines = @($trimmedLines | Where-Object {
        $_ -match "(?i)(error response from daemon|failed|ports are not available|address already in use|bind:|denied|conflict|no such|invalid|cannot)"
    })
    if ($errLines.Count -gt 0) {
        $summary = ($errLines | Select-Object -Last 6) -join " | "
    } else {
        $summary = ($trimmedLines | Select-Object -Last 6) -join " | "
    }

    return @{
        ExitCode = $exitCode
        Output = $allText.Trim()
        ErrorSummary = $summary
    }
}

function Update-SystemSettingsFile {
    param(
        [string]$BasePath,
        [string]$Provider,
        [string]$LocalModel,
        [string]$ExternalModel,
        [string]$ApiKey,
        [bool]$BotActive
    )
    $settingsPaths = @(
        (Join-Path $BasePath "storage\system-settings.json"),
        (Join-Path $BasePath "dados\storage\system-settings.json")
    )
    foreach ($sPath in $settingsPaths) {
        try {
            $sDir = Split-Path -Path $sPath -Parent
            if (-not (Test-Path $sDir)) {
                New-Item -ItemType Directory -Path $sDir -Force | Out-Null
            }
            $settingsObj = $null
            if (Test-Path $sPath) {
                try {
                    $jsonRaw = [System.IO.File]::ReadAllText($sPath, [System.Text.Encoding]::UTF8)
                    $settingsObj = $jsonRaw | ConvertFrom-Json
                } catch {}
            }
            if (-not $settingsObj) {
                $settingsObj = [PSCustomObject]@{
                    systemName = "HelpZapAi"
                    companyName = "Empresa"
                }
            }

            # Atualizar parâmetros de IA
            $settingsObj | Add-Member -NotePropertyName "aiProvider" -NotePropertyValue $Provider -Force
            $settingsObj | Add-Member -NotePropertyName "aiLocalModel" -NotePropertyValue $LocalModel -Force
            $settingsObj | Add-Member -NotePropertyName "aiExternalModel" -NotePropertyValue $ExternalModel -Force
            $settingsObj | Add-Member -NotePropertyName "aiApiKey" -NotePropertyValue $ApiKey -Force
            $settingsObj | Add-Member -NotePropertyName "botEnabled" -NotePropertyValue $BotActive -Force

            $updatedJson = $settingsObj | ConvertTo-Json -Depth 10
            $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
            [System.IO.File]::WriteAllText($sPath, $updatedJson, $utf8NoBom)
            Write-Host "[-] system-settings.json atualizado em: $sPath" -ForegroundColor Gray
        } catch {
            Write-Warning "Aviso ao salvar configurações em ${sPath}: $($_.Exception.Message)"
        }
    }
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
        $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
        [System.IO.File]::WriteAllText($progressFile, $json, $utf8NoBom)
    } catch {}
}

try {
    # 1. Carregar Configuração
    if (-not (Test-Path $ConfigFile)) {
        throw "Arquivo de configuração não encontrado: $ConfigFile"
    }
    $configContent = [System.IO.File]::ReadAllText($ConfigFile, [System.Text.Encoding]::UTF8)
    $data = $configContent | ConvertFrom-Json

    $targetDir = "prod"
    $isProd = $true

    Update-Progress -Percent 10 -Task "Validando pré-requisitos e pacotes Docker..." -Log "Iniciando configuração do ambiente de PRODUÇÃO CENTRALIZADO"

    # 2. Validar e carregar imagens Docker obrigatórias
    Update-Progress -Percent 15 -Task "Verificando integridade das imagens Docker..." -Log "Checando presença de 'aiwhatsapp-api_central' e 'aiwhatsapp-painel_web' no Docker..."

    $imagesInDocker = Test-RequiredDockerImages

    if (-not $imagesInDocker) {
        Update-Progress -Percent 18 -Task "Imagens ausentes no Docker. Buscando pacote de imagens local..." -Log "Imagens não encontradas no Docker local. Buscando arquivo imagens_docker.tar..."

        $desktopTar = [System.IO.Path]::Combine($env:USERPROFILE, "Desktop\imagens_docker.tar")
        $knownTarPaths = @(
            (Join-Path $projectRoot "imagens_docker.tar"),
            "imagens_docker.tar",
            (Join-Path $projectRoot "dados\imagens_docker.tar"),
            "dados\imagens_docker.tar",
            (Join-Path $projectRoot "prod\dados\imagens_docker.tar"),
            "prod\dados\imagens_docker.tar",
            $desktopTar
        )

        $foundTar = $null
        foreach ($p in $knownTarPaths) {
            if (Test-Path $p) {
                try {
                    $foundTar = (Resolve-Path $p).Path
                } catch {
                    $foundTar = $p
                }
                break
            }
        }

        if ($foundTar) {
            Update-Progress -Percent 20 -Task "Importando imagens Docker pré-compiladas..." -Log "Pacote de imagens encontrado em: $foundTar"
            Update-Progress -Percent 22 -Task "Carregando camadas no Docker (Aguarde 1 a 2 min)..." -Log "Executando 'docker load -i `"$foundTar`"'..."
            $loadOut = docker load -i $foundTar 2>&1
            $loadExitCode = $LASTEXITCODE
            if ($loadExitCode -eq 0) {
                Update-Progress -Percent 28 -Task "Imagens importadas com sucesso no Docker..." -Log "docker load concluído com sucesso."
            } else {
                $loadErr = ($loadOut | Out-String).Trim()
                Update-Progress -Percent 22 -Task "Aviso na importação do pacote .tar..." -Log "Aviso: docker load retornou código $($loadExitCode): $loadErr"
            }
            $imagesInDocker = Test-RequiredDockerImages
        }

        # Se não encontrar ou ainda não estiverem no Docker, tentar baixar automaticamente chamando baixar_imagens.ps1
        if (-not $imagesInDocker) {
            $downloaderScript = Join-Path $PSScriptRoot "baixar_imagens.ps1"
            $targetDadosDir = Join-Path $projectRoot "dados"
            if (-not (Test-Path $targetDadosDir)) {
                New-Item -ItemType Directory -Path $targetDadosDir -Force | Out-Null
            }
            $targetTarFile = Join-Path $targetDadosDir "imagens_docker.tar"

            if (Test-Path $downloaderScript) {
                Update-Progress -Percent 20 -Task "Baixando imagens Docker via baixar_imagens.ps1..." -Log "Iniciando download automático do repositório público para '$targetTarFile'..."
                $downloadProcess = Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$downloaderScript`" -TargetFile `"$targetTarFile`" -AutoLoad" -Wait -PassThru -NoNewWindow
                
                if ($downloadProcess.ExitCode -eq 0) {
                    Update-Progress -Percent 28 -Task "Download de imagens concluído com sucesso..." -Log "baixar_imagens.ps1 executado com sucesso (ExitCode 0)."
                } else {
                    Update-Progress -Percent 22 -Task "Falha no download das imagens..." -Log "baixar_imagens.ps1 falhou com código de saída: $($downloadProcess.ExitCode)"
                }
            } else {
                Update-Progress -Percent 20 -Task "Script de download não encontrado..." -Log "AVISO: Script baixar_imagens.ps1 não encontrado em $downloaderScript"
            }

            # Se o arquivo foi baixado mas ainda não carregado no Docker
            if ((Test-Path $targetTarFile) -and (-not (Test-RequiredDockerImages))) {
                Update-Progress -Percent 25 -Task "Carregando pacote baixado no Docker..." -Log "Executando docker load no arquivo baixado: $targetTarFile"
                $loadOut2 = docker load -i $targetTarFile 2>&1
            }

            $imagesInDocker = Test-RequiredDockerImages
        }

        # Se ainda assim as imagens não estiverem no Docker, LANÇAR ERRO EXPLÍCITO e abortar!
        if (-not $imagesInDocker) {
            $errMsg = "As imagens Docker essenciais (aiwhatsapp-api_central, aiwhatsapp-painel_web) não estão disponíveis no Docker e não foi possível localizá-las ou baixá-las automaticamente. Execute o script 'baixar_imagens.ps1' manualmente no terminal antes de continuar."
            throw $errMsg
        }
    } else {
        Update-Progress -Percent 28 -Task "Imagens Docker validadas com sucesso..." -Log "Imagens essenciais (aiwhatsapp-api_central, aiwhatsapp-painel_web) já estão disponíveis no Docker local."
    }

    # 3. Gerar chaves criptográficas de 64 caracteres
    Update-Progress -Percent 30 -Task "Gerando chaves criptográficas e .env..." -Log "Gerando credenciais criptográficas de alta segurança..."
    $jwtSecret = Generate-SecureSecret -Length 32
    $internalSecret = Generate-SecureSecret -Length 32
    $redisPass = Generate-SecureSecret -Length 16

    $dbUser = if ([string]::IsNullOrWhiteSpace($data.db_user)) { "postgres" } else { $data.db_user.Trim() }
    $dbPass = if ([string]::IsNullOrWhiteSpace($data.db_pass)) { Generate-SecureSecret -Length 16 } else { $data.db_pass }
    $dbName = if ([string]::IsNullOrWhiteSpace($data.db_name)) { "whatsapp_ai" } else { $data.db_name.Trim() }
    $dbPort     = if ([string]::IsNullOrWhiteSpace($data.db_port)) { "5434" } else { $data.db_port.ToString().Trim() }
    $httpPort   = if ([string]::IsNullOrWhiteSpace($data.http_port)) { "80" } else { $data.http_port.ToString().Trim() }
    $httpsPort  = if ([string]::IsNullOrWhiteSpace($data.https_port)) { "443" } else { $data.https_port.ToString().Trim() }
    $webPort    = if ([string]::IsNullOrWhiteSpace($data.web_port)) { "3700" } else { $data.web_port.ToString().Trim() }
    $apiPort    = if ([string]::IsNullOrWhiteSpace($data.api_port)) { "3001" } else { $data.api_port.ToString().Trim() }
    $mobilePort = if ([string]::IsNullOrWhiteSpace($data.mobile_port)) { "3800" } else { $data.mobile_port.ToString().Trim() }
    $redisPort  = if ([string]::IsNullOrWhiteSpace($data.redis_port)) { "6379" } else { $data.redis_port.ToString().Trim() }
    $ollamaPort = if ([string]::IsNullOrWhiteSpace($data.ollama_port)) { "11434" } else { $data.ollama_port.ToString().Trim() }
    $waPort     = if ([string]::IsNullOrWhiteSpace($data.wa_port)) { "3002" } else { $data.wa_port.ToString().Trim() }

    $networkMode = if ([string]::IsNullOrWhiteSpace($data.network_mode)) { "local" } else { $data.network_mode.ToString().Trim().ToLower() }
    $rawDomain = if ([string]::IsNullOrWhiteSpace($data.domain)) { "localhost" } else { $data.domain.ToString().Trim().ToLower() }
    $rawDomain = $rawDomain -replace '^https?://', ''
    $rawDomain = ($rawDomain -split '/')[0]
    $rawDomain = ($rawDomain -split ':')[0]
    $domain = if ([string]::IsNullOrWhiteSpace($rawDomain)) { "localhost" } else { $rawDomain }
    $addHosts = ($data.add_hosts -eq $true -or "$($data.add_hosts)".ToLower() -eq "true")
    $installCert = ($data.install_cert -eq $true -or "$($data.install_cert)".ToLower() -eq "true")
    $lanIp = "127.0.0.1"
    try {
        $ipObj = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {
            $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.InterfaceAlias -notlike "*Loopback*" -and $_.InterfaceAlias -notlike "*vEthernet*"
        } | Select-Object -First 1
        if ($ipObj -and $ipObj.IPAddress) { $lanIp = $ipObj.IPAddress }
    } catch {}

    # 5. Configurar Parametros de IA
    $rawProvider = if ([string]::IsNullOrWhiteSpace($data.ai_provider)) { "ollama" } else { $data.ai_provider.ToString().ToLower().Trim() }
    
    $preinstallAi = $true
    if ($null -ne $data.PSObject.Properties['preinstall_ai']) {
        $val = $data.preinstall_ai
        if ($val -is [bool]) {
            $preinstallAi = $val
        } else {
            $strVal = "$val".Trim().ToLower()
            if ($strVal -eq "false" -or $strVal -eq "0" -or $strVal -eq "no") {
                $preinstallAi = $false
            } else {
                $preinstallAi = $true
            }
        }
    }
    $aiProviderFormatted = "LOCAL_OLLAMA"
    $aiBase = "http://host.docker.internal:11434"
    $aiModel = "qwen2.5:3b"
    $aiApiKey = ""
    $aiExternalModel = "gpt-4o-mini"
    $botEnabled = "true"

    if ($rawProvider -eq "openai") {
        $aiProviderFormatted = "OPENAI"
        $aiBase = "https://api.openai.com/v1"
        $aiExternalModel = if ([string]::IsNullOrWhiteSpace($data.ai_model)) { "gpt-4o-mini" } else { $data.ai_model.ToString().Trim() }
        $aiModel = $aiExternalModel
        $aiApiKey = if ([string]::IsNullOrWhiteSpace($data.ai_key)) { "" } else { $data.ai_key.ToString().Trim() }
        $botEnabled = "true"
    } elseif ($rawProvider -eq "gemini") {
        $aiProviderFormatted = "GEMINI"
        $aiExternalModel = if ([string]::IsNullOrWhiteSpace($data.ai_model)) { "gemini-1.5-flash" } else { $data.ai_model.ToString().Trim() }
        $aiModel = $aiExternalModel
        $aiApiKey = if ([string]::IsNullOrWhiteSpace($data.ai_key)) { "" } else { $data.ai_key.ToString().Trim() }
        $botEnabled = "true"
    } elseif ($rawProvider -eq "claude") {
        $aiProviderFormatted = "CLAUDE"
        $aiBase = "https://api.anthropic.com/v1"
        $aiExternalModel = if ([string]::IsNullOrWhiteSpace($data.ai_model)) { "claude-3-5-haiku-20241022" } else { $data.ai_model.ToString().Trim() }
        $aiModel = $aiExternalModel
        $aiApiKey = if ([string]::IsNullOrWhiteSpace($data.ai_key)) { "" } else { $data.ai_key.ToString().Trim() }
        $botEnabled = "true"
    } elseif ($rawProvider -eq "human" -or $rawProvider -eq "none") {
        $aiProviderFormatted = "NONE"
        $botEnabled = "false"
        $aiModel = "none"
    } else {
        # ollama / local
        $aiProviderFormatted = "LOCAL_OLLAMA"
        $aiBase = if ([string]::IsNullOrWhiteSpace($data.ai_base_url)) { "http://host.docker.internal:11434" } else { $data.ai_base_url.ToString().Trim() }
        $aiModel = if ([string]::IsNullOrWhiteSpace($data.ai_model)) { "qwen2.5:3b" } else { $data.ai_model.ToString().Trim() }
        $botEnabled = "true"
    }

    $nodeEnv = if ($isProd) { "production" } else { "development" }

    $targetFullPath = Join-Path $projectRoot $targetDir
    $envPath = Join-Path $targetFullPath ".env"

    $dbUserEncoded = [uri]::EscapeDataString($dbUser)
    $dbPassEncoded = [uri]::EscapeDataString($dbPass)
    $dbNameEncoded = [uri]::EscapeDataString($dbName)
    $redisPassEncoded = [uri]::EscapeDataString($redisPass)

    $httpsPortSuffix = if ($httpsPort -eq "443") { "" } else { ":$httpsPort" }
    $publicHttpsUrl = "https://$($domain)$($httpsPortSuffix)"
    $lanHttpsUrl = "https://$($lanIp)$($httpsPortSuffix)"
    $localHttpsUrl = "https://localhost$($httpsPortSuffix)"

    $envContent = @"
# =====================================================================
# HELPZAPAI - CONFIGURADO PELO INSTALADOR WEB
# =====================================================================
APP_NAME=HelpZapAi
NODE_ENV=$nodeEnv

# 1. Banco de Dados PostgreSQL
DB_USER=$dbUser
DB_PASSWORD=$dbPass
DB_NAME=$dbName
DB_PORT=$dbPort
DATABASE_URL="postgresql://$($dbUserEncoded):$($dbPassEncoded)@banco_dados:5432/$($dbNameEncoded)?schema=public"

# 2. Redis Cache
REDIS_HOST=cache_redis
REDIS_PORT=$redisPort
REDIS_PASSWORD=$redisPass
REDIS_URL="redis://:$($redisPassEncoded)@cache_redis:6379"

# 3. Autenticacao Criptografica
JWT_SECRET=$jwtSecret
JWT_EXPIRES_IN=7d
INTERNAL_SERVICE_SECRET=$internalSecret

# 4. Portas de Servicos no Host
HTTP_PORT=$httpPort
HTTPS_PORT=$httpsPort
BACKEND_PORT=$apiPort
FRONTEND_PORT=$webPort
MOBILE_APP_PORT=$mobilePort
OLLAMA_PORT=$ollamaPort
WHATSAPP_PORT=$waPort

# 5. Inteligencia Artificial & Atendimento
AI_PROVIDER=$aiProviderFormatted
AI_BASE_URL=$aiBase
AI_MODEL=$aiModel
AI_API_KEY=$aiApiKey
AI_EXTERNAL_MODEL=$aiExternalModel
BOT_ENABLED=$botEnabled
AI_FALLBACK_MODE=true

# 6. WhatsApp Gateway
WHATSAPP_PROVIDER=BAILEYS
WHATSAPP_GATEWAY_URL=http://whatsapp_conexao:3002
WHATSAPP_SESSION_PATH=/data/session

# 7. Storage e URLs de Acesso
STORAGE_PATH=/app/storage
FRONTEND_URL=$publicHttpsUrl
BACKEND_URL=$publicHttpsUrl
INTERNAL_API_URL=http://api_central:3001
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_WS_URL=
CORS_ALLOWED_ORIGINS=$publicHttpsUrl,$lanHttpsUrl,$localHttpsUrl,http://localhost:$webPort,http://localhost:$mobilePort
"@

    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($envPath, $envContent, $utf8NoBom)
    Update-Progress -Percent 40 -Task "Arquivo .env gerado com sucesso..." -Log "Arquivo de configuração seguro salvo em: $envPath (Domínio HTTPS: $publicHttpsUrl)"

    # Atualizar parâmetros de IA no system-settings.json
    Update-SystemSettingsFile -BasePath $targetFullPath -Provider $aiProviderFormatted -LocalModel $aiModel -ExternalModel $aiExternalModel -ApiKey $aiApiKey -BotActive ($botEnabled -eq "true")

    # 3.8 Configurar server_name, porta de redirecionamento HTTPS e HSTS no prod\nginx.conf (SEM UTF-8 BOM)
    $nginxConfPath = Join-Path $targetFullPath "nginx.conf"
    if (Test-Path $nginxConfPath) {
        $confText = [System.IO.File]::ReadAllText($nginxConfPath, [System.Text.Encoding]::UTF8)
        if ($confText.Length -gt 0 -and $confText[0] -eq [char]0xFEFF) { $confText = $confText.Substring(1) }
        $newServerLine = "server_name $domain localhost 127.0.0.1 $lanIp _;"
        $confUpdated = [regex]::Replace($confText, "server_name\s+[^;]+;", $newServerLine)
        $httpsRedirectTarget = if ($httpsPort -eq "443") { 'https://$host$request_uri' } else { "https://`$host:$httpsPort`$request_uri" }
        $confUpdated = [regex]::Replace($confUpdated, 'return 301 https://\$host(?::\d+)?\$request_uri;', "return 301 $httpsRedirectTarget;")
        if ($networkMode -eq "public") {
            $confUpdated = [regex]::Replace($confUpdated, '(?m)^\s*#\s*(add_header Strict-Transport-Security\s+"max-age=31536000; includeSubDomains"\s+always;)', '        $1')
        } else {
            $confUpdated = [regex]::Replace($confUpdated, '(?m)^(\s*)(?!#)(add_header Strict-Transport-Security\s+"max-age=31536000; includeSubDomains"\s+always;)', '$1# $2')
        }
        [System.IO.File]::WriteAllText($nginxConfPath, $confUpdated, $utf8NoBom)
        Update-Progress -Percent 42 -Task "Nginx configurado para '$domain'..." -Log "prod\nginx.conf atualizado para '$domain' (HTTP :$httpPort -> HTTPS :$httpsPort | HSTS: $($networkMode -eq 'public'))."
    }

    # 3.9 Garantir certificados SSL do Nginx (regenera se ausente ou dominio customizado)
    $sslDir = Join-Path $targetFullPath "ssl"
    $crtFile = Join-Path $sslDir "aiwatsapp.crt"
    $keyFile = Join-Path $sslDir "aiwatsapp.key"
    if (-not (Test-Path $crtFile) -or -not (Test-Path $keyFile) -or $domain -ne "localhost") {
        Update-Progress -Percent 45 -Task "Configurando certificados SSL do Nginx..." -Log "Gerando certificado digital SSL X.509 para '$domain' e '$lanIp'..."
        if (-not (Test-Path $sslDir)) { New-Item -ItemType Directory -Path $sslDir -Force | Out-Null }
        $san = "DNS:$domain,DNS:localhost,IP:127.0.0.1"
        if ($lanIp -ne "127.0.0.1") { $san += ",IP:$lanIp" }
        $subj = "/C=BR/ST=SP/L=SaoPaulo/O=HelpZapAi/OU=TI/CN=$domain"
        $sslOk = $false
        try {
            $null = docker run --rm --entrypoint openssl -v "${sslDir}:/ssl" aiwhatsapp-api_central:latest req -x509 -nodes -days 1825 -newkey rsa:2048 -keyout /ssl/aiwatsapp.key -out /ssl/aiwatsapp.crt -subj "$subj" -addext "subjectAltName=$san" 2>&1
            if ($LASTEXITCODE -eq 0 -and (Test-Path $crtFile) -and (Test-Path $keyFile)) { $sslOk = $true }
        } catch {}
        if (-not $sslOk) {
            try {
                $genCmd = "apk add --no-cache openssl >/dev/null 2>&1 && openssl req -x509 -nodes -days 1825 -newkey rsa:2048 -keyout /ssl/aiwatsapp.key -out /ssl/aiwatsapp.crt -subj '$subj' -addext 'subjectAltName=$san'"
                $null = docker run --rm -v "${sslDir}:/ssl" alpine sh -c $genCmd 2>&1
                if ($LASTEXITCODE -eq 0 -and (Test-Path $crtFile) -and (Test-Path $keyFile)) { $sslOk = $true }
            } catch {}
        }
        if ($sslOk) {
            Update-Progress -Percent 48 -Task "Certificado SSL gerado com sucesso..." -Log "Certificado SSL X.509 gerado com sucesso em: $crtFile"
        } else {
            throw "Não foi possível gerar o certificado SSL obrigatório em '$crtFile'. Sem ele o Nginx (portas 80/443) não inicia."
        }
    }

    # 3.10 Opcional: instalar certificado no Windows e registrar dominio no hosts (quando Administrador)
    $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
    if ($installCert -and $networkMode -ne "public" -and (Test-Path $crtFile)) {
        if ($isAdmin) {
            $null = certutil -addstore -f "Root" $crtFile 2>&1
            if ($LASTEXITCODE -eq 0) {
                Update-Progress -Percent 49 -Task "Certificado SSL instalado no Windows..." -Log "Certificado adicionado às Autoridades de Certificação Raiz Confiáveis."
            }
        } else {
            Update-Progress -Percent 49 -Task "Aviso sobre certificado local..." -Log "Instalador sem permissão de Administrador: para remover o aviso do navegador, execute 'prod\instalar_certificado_no_windows.bat' como Admin."
        }
    }
    if ($addHosts -and $domain -notin @("localhost", "127.0.0.1")) {
        $hostsPath = Join-Path $env:SystemRoot "System32\drivers\etc\hosts"
        if ($isAdmin) {
            try {
                $hostsContent = [System.IO.File]::ReadAllText($hostsPath, [System.Text.Encoding]::UTF8)
                $escapedDomain = [regex]::Escape($domain)
                $hostsLines = $hostsContent -split "`r?`n" | Where-Object { $_ -notmatch "^\s*[^\s#]+\s+.*\b$escapedDomain\b" }
                $newEntry = "127.0.0.1`t$domain`t# HelpZapAi"
                $updatedHosts = (($hostsLines | Where-Object { $_ -ne $null }) -join "`r`n").TrimEnd() + "`r`n" + $newEntry + "`r`n"
                [System.IO.File]::WriteAllText($hostsPath, $updatedHosts, $utf8NoBom)
                $null = ipconfig /flushdns 2>&1
                Update-Progress -Percent 49 -Task "Arquivo hosts atualizado..." -Log "Domínio '$domain' adicionado em '$hostsPath' (127.0.0.1)."
            } catch {
                Update-Progress -Percent 49 -Task "Aviso no arquivo hosts..." -Log "Não foi possível gravar '$domain' no hosts: $($_.Exception.Message)"
            }
        } else {
            Update-Progress -Percent 49 -Task "Aviso sobre arquivo hosts..." -Log "Sem permissão de Admin para gravar '$domain' em '$hostsPath'. Rode 6_CONFIGURAR_NGINX_HTTPS.bat como Admin ou adicione manualmente."
        }
    }

    $containerBanco = "whatsapp_banco_dados"
    $containerRedis = "whatsapp_cache_redis"
    $containerApi = "whatsapp_api_central"
    $containerPainel = "whatsapp_painel_web"
    $containerNginx = "whatsapp_nginx_proxy"

    # 3.11 Validar se todas as portas necessárias no host estão livres e sem duplicidade (evita falha silenciosa por Apache/IIS/XAMPP)
    Update-Progress -Percent 49 -Task "Verificando disponibilidade das portas no servidor..." -Log "Checando portas $httpPort, $httpsPort, $webPort, $apiPort, $dbPort, $mobilePort, $redisPort e $ollamaPort..."
    Assert-RequiredPortsAvailable -PortSpecs @(
        @{ Port = [int]$httpPort;   Label = "Proxy Nginx HTTP" }
        @{ Port = [int]$httpsPort;  Label = "Proxy Nginx HTTPS" }
        @{ Port = [int]$webPort;    Label = "Painel Web" }
        @{ Port = [int]$apiPort;    Label = "API Central" }
        @{ Port = [int]$mobilePort; Label = "App Mobile" }
        @{ Port = [int]$dbPort;     Label = "PostgreSQL 16" }
        @{ Port = [int]$redisPort;  Label = "Redis Cache" }
        @{ Port = [int]$ollamaPort; Label = "Ollama IA" }
    )
    Update-Progress -Percent 50 -Task "Portas validadas com sucesso..." -Log "Todas as portas configuradas estão livres ou pertencem ao próprio HelpZapAi."

    # 4. Inicializar primeiro Banco de Dados & Redis para sincronizar credenciais antes da API subir
    Update-Progress -Percent 50 -Task "Inicializando banco de dados PostgreSQL e Redis..." -Log "Subindo '$containerBanco' e '$containerRedis' em '$targetDir'..."
    Push-Location $targetFullPath
    try {
        $dbUpRes = Invoke-DockerComposeSafe -Arguments "up -d banco_dados cache_redis"
        $dbUpExit = $dbUpRes.ExitCode
    } finally {
        Pop-Location
    }
    if ($dbUpExit -ne 0) {
        throw "Falha ao inicializar PostgreSQL/Redis com Docker Compose (Código $dbUpExit). Detalhes: $($dbUpRes.ErrorSummary)"
    }

    Update-Progress -Percent 53 -Task "Aguardando PostgreSQL aceitar conexões..." -Log "Aguardando prontidão do PostgreSQL em '$containerBanco'..."
    $dbReady = $false
    for ($i = 0; $i -lt 30; $i++) {
        $null = docker exec $containerBanco pg_isready 2>&1
        if ($LASTEXITCODE -eq 0) { $dbReady = $true; break }
        Start-Sleep -Seconds 2
    }
    if (-not $dbReady) {
        $pgLogs = (docker logs --tail 30 $containerBanco 2>&1 | Out-String).Trim()
        throw "O PostgreSQL no contêiner '$containerBanco' não respondeu ao teste de prontidão (pg_isready) após 60 segundos. Logs do banco: $pgLogs"
    }

    # Sincronizar usuário, senha e base antes de iniciar api_central (evita crash P1000 em volumes existentes)
    Update-Progress -Percent 55 -Task "Sincronizando credenciais e base do PostgreSQL..." -Log "Garantindo usuário '$dbUser' e base '$dbName' em '$containerBanco'..."
    $dbPassSql = $dbPass.Replace("'", "''")
    $dbUserIdent = $dbUser.Replace('"', '""')
    $dbUserSqlLit = $dbUser.Replace("'", "''")
    $dbNameIdent = $dbName.Replace('"', '""')
    $dbNameSqlLit = $dbName.Replace("'", "''")
    $sqlSafeInit = @"
DO `$`$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$dbUserSqlLit') THEN
        CREATE ROLE "$dbUserIdent" WITH SUPERUSER LOGIN PASSWORD '$dbPassSql';
    ELSE
        ALTER ROLE "$dbUserIdent" WITH SUPERUSER LOGIN PASSWORD '$dbPassSql';
    END IF;
END
`$`$;
"@
    $pgEnvUser = (docker exec $containerBanco printenv POSTGRES_USER 2>$null | Out-String).Trim()
    $pgCandidates = @("postgres", $dbUser, $pgEnvUser) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) } | Select-Object -Unique
    $sqlEnsureDb = "SELECT 'CREATE DATABASE `"$dbNameIdent`" OWNER `"$dbUserIdent`"' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$dbNameSqlLit')\gexec"
    $sqlSynced = $false
    foreach ($pgAdminUser in $pgCandidates) {
        $null = $sqlSafeInit | docker exec -i $containerBanco psql -U $pgAdminUser -d postgres 2>&1
        if ($LASTEXITCODE -eq 0) {
            $sqlSynced = $true
            $null = $sqlEnsureDb | docker exec -i $containerBanco psql -U $pgAdminUser -d postgres 2>&1
            break
        }
    }
    if (-not $sqlSynced) {
        Update-Progress -Percent 55 -Task "Aviso na sincronização SQL..." -Log "Aviso: não foi possível sincronizar automaticamente a role '$dbUser' via socket local (prosseguindo)."
    } else {
        Update-Progress -Percent 56 -Task "PostgreSQL pronto e sincronizado..." -Log "Usuário '$dbUser' e base '$dbName' validados com sucesso."
    }

    # 5. Subir toda a stack Docker
    Update-Progress -Percent 58 -Task "Subindo contêineres Docker da aplicação..." -Log "Inicializando todos os microsserviços via Docker Compose em '$targetDir'..."
    Push-Location $targetFullPath
    try {
        $composeRes = Invoke-DockerComposeSafe -Arguments "up -d"
        $composeExitCode = $composeRes.ExitCode
    } finally {
        Pop-Location
    }

    if ($composeExitCode -ne 0) {
        throw "Falha ao inicializar contêineres com 'docker compose up -d' no ambiente $targetDir (Código $composeExitCode). Motivo: $($composeRes.ErrorSummary)"
    }

    Update-Progress -Percent 60 -Task "Validando estabilidade dos contêineres essenciais..." -Log "Docker compose concluído. Verificando estabilidade de execução..."

    # Checagem ativa de estabilidade (evita falso positivo quando o contêiner reinicia logo após subir)
    $essentialContainers = @($containerBanco, $containerRedis, $containerApi, $containerPainel, $containerNginx)
    foreach ($cName in $essentialContainers) {
        $isStable = $false
        $statusText = ""
        for ($retry = 0; $retry -lt 15; $retry++) {
            $inspectLine = (docker inspect --format "{{.State.Running}}|{{.State.Restarting}}|{{.State.ExitCode}}|{{.RestartCount}}" $cName 2>$null | Out-String).Trim()
            $statusText = Get-ContainerRunningStatus -ContainerName $cName
            if ($inspectLine -match "^true\|false\|") {
                Start-Sleep -Seconds 2
                $inspectConfirm = (docker inspect --format "{{.State.Running}}|{{.State.Restarting}}" $cName 2>$null | Out-String).Trim()
                if ($inspectConfirm -eq "true|false") {
                    $isStable = $true
                    break
                }
            } else {
                Start-Sleep -Seconds 2
            }
        }

        if (-not $isStable) {
            $containerLogs = (docker logs --tail 35 $cName 2>&1 | Out-String).Trim()
            throw "O contêiner essencial '$cName' não estabilizou em execução (Status: '$statusText'). Logs recentes do contêiner: $containerLogs"
        } else {
            Update-Progress -Percent 63 -Task "Contêiner '$cName' verificado..." -Log "Contêiner '$cName' está ativo e estável ($statusText)."
        }
    }

    # Aguardar a API concluir inicialização (/api/health) antes de testar Nginx e Prisma
    Update-Progress -Percent 66 -Task "Aguardando API Central responder..." -Log "Verificando prontidão HTTP interna de '$containerApi'..."
    $apiReady = $false
    for ($retryApi = 0; $retryApi -lt 20; $retryApi++) {
        $null = docker exec $containerApi node -e "fetch('http://127.0.0.1:3001/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>&1
        if ($LASTEXITCODE -eq 0) {
            $apiReady = $true
            break
        }
        Start-Sleep -Seconds 2
    }
    if (-not $apiReady) {
        $apiLogs = (docker logs --tail 35 $containerApi 2>&1 | Out-String).Trim()
        throw "A API Central ('$containerApi') não respondeu no endpoint /api/health após 40 segundos. Logs recentes: $apiLogs"
    }

    $nginxSyntaxOut = docker exec $containerNginx nginx -t 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "Falha na configuração do proxy Nginx: $($nginxSyntaxOut | Out-String)"
    }
    $null = docker exec $containerNginx nginx -s reload 2>&1

    # 6. Sincronizar Prisma
    Update-Progress -Percent 72 -Task "Sincronizando tabelas com Prisma ORM..." -Log "API '$containerApi' pronta. Confirmando sincronização Prisma..."

    Update-Progress -Percent 83 -Task "Aplicando schema do Prisma no banco de dados..." -Log "Executando 'npx prisma db push' no contêiner $containerApi..."
    $prismaOut = docker exec $containerApi npx prisma db push --skip-generate 2>&1
    $prismaExitCode = $LASTEXITCODE
    if ($prismaExitCode -eq 0) {
        Update-Progress -Percent 87 -Task "Banco de dados sincronizado com sucesso..." -Log "Prisma DB Push finalizado com sucesso."
    } else {
        $prismaErrText = ($prismaOut | Out-String).Trim()
        throw "Falha ao sincronizar o schema do banco de dados com Prisma (ExitCode $prismaExitCode): $prismaErrText"
    }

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
    const cleanRaw = raw.replace(/^\uFEFF/, '').trim();
    const data = JSON.parse(cleanRaw);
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
    $adminOut = $adminPayload | docker exec -i $containerApi node -e "eval(Buffer.from('$encodedNodeScript', 'base64').toString('utf8'))" 2>&1
    $adminExitCode = $LASTEXITCODE

    if ($adminExitCode -eq 0) {
        Update-Progress -Percent 90 -Task "Administrador provisionado com sucesso..." -Log "Conta de Administrador pronta para login: $($data.admin_email)"
    } else {
        $adminErrText = ($adminOut | Out-String).Trim()
        throw "Falha crítica ao provisionar o usuário Administrador no banco de dados (ExitCode $adminExitCode): $adminErrText"
    }

    # 7.1 Pré-instalação e configuração autônoma do modelo de IA Local (Ollama)
    $isOllama = ($rawProvider -eq "ollama" -or $rawProvider -eq "local" -or $rawProvider -eq "local_ollama")
    if ($isOllama -and $preinstallAi) {
        Update-Progress -Percent 91 -Task "Pré-instalando modelo de IA Local ($aiModel)..." -Log "Iniciando download e configuração autônoma do modelo '$aiModel' no Ollama..."
        
        $containerOllama = "whatsapp_ia_texto"
        $ollamaReady = $false
        
        # Aguardar prontidão do contêiner Ollama
        for ($retryOllama = 0; $retryOllama -lt 15; $retryOllama++) {
            $statusOllama = Get-ContainerRunningStatus -ContainerName $containerOllama
            if ($statusOllama -and $statusOllama -match "^Up") {
                $testOut = docker exec $containerOllama ollama list 2>&1
                if ($LASTEXITCODE -eq 0) {
                    $ollamaReady = $true
                    break
                }
            }
            Start-Sleep -Seconds 2
        }

        if ($ollamaReady) {
            Update-Progress -Percent 92 -Task "Baixando modelo '$aiModel' no Ollama..." -Log "Executando 'docker exec $containerOllama ollama pull $aiModel'..."
            $pullOut = docker exec $containerOllama ollama pull $aiModel 2>&1
            $pullExitCode = $LASTEXITCODE

            if ($pullExitCode -eq 0) {
                Update-Progress -Percent 94 -Task "Modelo de IA Local pronto..." -Log "Modelo '$aiModel' baixado e pronto para uso na IA local!"
            } else {
                $pullErr = ($pullOut | Out-String).Trim()
                Update-Progress -Percent 94 -Task "Aviso na pré-instalação da IA Local..." -Log "AVISO: Não foi possível pré-instalar o modelo '$aiModel' no Ollama ($pullErr). A instalação global prosseguirá normalmente. Você poderá baixar o modelo posteriormente pelo painel ou executando 'docker exec $containerOllama ollama pull $aiModel' no terminal."
            }
        } else {
            Update-Progress -Percent 94 -Task "Aviso: Ollama indisponível para pré-download..." -Log "AVISO: O contêiner '$containerOllama' não respondeu a tempo para o pré-download do modelo '$aiModel'. O modelo poderá ser baixado posteriormente pelo painel ou executando 'docker exec $containerOllama ollama pull $aiModel' no terminal."
        }
    } elseif ($isOllama -and (-not $preinstallAi)) {
        Update-Progress -Percent 94 -Task "Configuração de IA Local registrada..." -Log "Pré-instalação automática desativada pelo usuário. O modelo '$aiModel' poderá ser baixado posteriormente pelo painel ou executando 'docker exec whatsapp_ia_texto ollama pull $aiModel' no terminal."
    }

    # Garantir que o modelo selecionado e parâmetros estejam sincronizados no system-settings.json
    Update-SystemSettingsFile -BasePath $targetFullPath -Provider $aiProviderFormatted -LocalModel $aiModel -ExternalModel $aiExternalModel -ApiKey $aiApiKey -BotActive ($botEnabled -eq "true")

    # 7.2 Instalar Fluxo de Apresentação e Boas-Vindas Oficial (5 nós) com Prioridade 1
    Update-Progress -Percent 96 -Task "Instalando Fluxo de Apresentação e Boas-Vindas..." -Log "Cadastrando fluxo com 5 nós interativos, base de conhecimento e atendente (Prioridade 1)..."
    try {
        $flowSeedCmd = "require('./dist/flows/test-flows.seeder').installWelcomeFlow().then(r => console.log('FLOW_SEED_OK:', r.success)).catch(e => { console.error('FLOW_SEED_ERR:', e.message); process.exit(1); })"
        $seedOut = docker exec $containerApi node -e $flowSeedCmd 2>&1
        $seedExitCode = $LASTEXITCODE
        if ($seedExitCode -eq 0) {
            Update-Progress -Percent 98 -Task "Fluxo de Apresentação ativado com sucesso!" -Log "Fluxo de Apresentação e Boas-Vindas (5 nós) instalado com sucesso e definido como prioridade 1 no banco."
        } else {
            $seedErr = ($seedOut | Out-String).Trim()
            Update-Progress -Percent 98 -Task "Aviso no seeder de fluxo..." -Log "Aviso ao instalar fluxo de boas-vindas: $seedErr"
        }
    } catch {
        Write-Warning "Aviso ao instalar fluxo de boas-vindas: $($_.Exception.Message)"
    }

    # 8. Conclusão
    $redirectUrl = if ($domain -ne "localhost" -or $httpsPort -ne "443") { "$publicHttpsUrl/login" } else { "http://localhost:$webPort/login" }
    Update-Progress -Percent 100 -Task "Instalação concluída com sucesso!" -Log "Servidor HelpZapAi 100% operacional em: $redirectUrl (Local HTTP: http://localhost:$webPort/login | HTTPS: $publicHttpsUrl/login | Mobile: http://localhost:$mobilePort)" -Done $true -RedirectUrl $redirectUrl

} catch {
    $err = $_.Exception.Message
    $failPercent = if ($progressObj.percent -gt 0 -and $progressObj.percent -lt 100) { $progressObj.percent } else { 50 }
    Update-Progress -Percent $failPercent -Task "Falha na instalação: $err" -Log "ERRO CRÍTICO: $err" -Done $false -Error $err
    Write-Host "[ERRO CRÍTICO] $err" -ForegroundColor Red
    exit 1
}
