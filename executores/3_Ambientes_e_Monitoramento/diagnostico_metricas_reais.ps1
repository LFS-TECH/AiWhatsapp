# ==============================================================================
# WHATSAPP AI - DIAGNOSTICO PROFUNDO & METRICAS REAIS DO SISTEMA
# ==============================================================================
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$rootDir = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$prodDir = Join-Path $rootDir "prod"

Clear-Host
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "       WHATSAPP AI - PAINEL DE DIAGNOSTICO COM METRICAS REAIS" -ForegroundColor Cyan
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "Data/Hora: $(Get-Date -Format 'dd/MM/yyyy HH:mm:ss') | Host: $env:COMPUTERNAME" -ForegroundColor Gray
Write-Host ""

# ------------------------------------------------------------------------------
# 1. VERIFICAR DOCKER ENGINE
# ------------------------------------------------------------------------------
Write-Host "[-] Verificando Docker Engine..." -NoNewline
$dockerRunning = $false
try {
    $dockerInfo = docker info --format '{{.ServerVersion}}' 2>$null
    if ($LASTEXITCODE -eq 0 -and $dockerInfo) {
        $dockerRunning = $true
        Write-Host " [ONLINE] (Docker v$dockerInfo)" -ForegroundColor Green
    } else {
        Write-Host " [OFFLINE / INDISPONIVEL]" -ForegroundColor Red
        Write-Host "    ERRO CRITICO: O Docker Desktop nao esta em execucao!" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host " [ERRO]" -ForegroundColor Red
    exit 1
}

# ------------------------------------------------------------------------------
# 2. METRICAS REAIS DE RECURSOS DOS CONTEINERES (DOCKER STATS & STATUS)
# ------------------------------------------------------------------------------
Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Yellow
Write-Host "  1. METRICAS DE CONSUMO DE RECURSOS EM TEMPO REAL (DOCKER STATS)" -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Yellow

$containerList = @(
    @{ Name = "whatsapp_nginx_proxy"; Desc = "Nginx Reverse Proxy & SSL" },
    @{ Name = "whatsapp_painel_web"; Desc = "Painel Web Frontend (Next.js)" },
    @{ Name = "whatsapp_api_central"; Desc = "API Central Backend (Node.js)" },
    @{ Name = "whatsapp_banco_dados"; Desc = "Banco Relacional (PostgreSQL 16)" },
    @{ Name = "whatsapp_cache_redis"; Desc = "Cache em Memoria (Redis 7)" },
    @{ Name = "whatsapp_conexao"; Desc = "WhatsApp Gateway (Baileys)" },
    @{ Name = "whatsapp_ia_imagens_video"; Desc = "IA Multimodal (Whisper/OCR)" },
    @{ Name = "whatsapp_ia_texto"; Desc = "IA de Texto Local (Ollama LLM)" },
    @{ Name = "whatsapp_app_mobile"; Desc = "App Atendimento Mobile" }
)

# Obter stats reais do docker
$statsRaw = @{}
try {
    $statsLines = docker stats --no-stream --format "{{.Name}}|{{.CPUPerc}}|{{.MemUsage}}|{{.NetIO}}|{{.PIDs}}" 2>$null
    foreach ($line in $statsLines) {
        $parts = $line -split '\|'
        if ($parts.Count -ge 5) {
            $statsRaw[$parts[0].Trim()] = @{
                Cpu = $parts[1].Trim()
                Mem = $parts[2].Trim()
                Net = $parts[3].Trim()
                Pids = $parts[4].Trim()
            }
        }
    }
} catch {}

# Obter status e restart count
$inspectRaw = @{}
try {
    $inspectLines = docker ps -a --filter "label=com.docker.compose.project=whatsapp-ai" --format "{{.Names}}|{{.State}}|{{.Status}}" 2>$null
    foreach ($line in $inspectLines) {
        $parts = $line -split '\|'
        if ($parts.Count -ge 3) {
            $inspectRaw[$parts[0].Trim()] = @{
                State = $parts[1].Trim()
                Status = $parts[2].Trim()
            }
        }
    }
} catch {}

Write-Host ("{0,-26} {1,-10} {2,-9} {3,-22} {4,-15} {5,-6}" -f "CONTEINER", "ESTADO", "CPU %", "MEMORIA USADA", "REDE I/O", "PIDS") -ForegroundColor Gray
Write-Host ("-" * 92) -ForegroundColor Gray

foreach ($c in $containerList) {
    $cName = $c.Name
    $cData = $inspectRaw[$cName]
    $cStat = $statsRaw[$cName]

    $state = if ($cData) { $cData.State } else { "nao criado" }
    $statusText = if ($cData) { $cData.Status } else { "-" }
    $cpu = if ($cStat) { $cStat.Cpu } else { "-" }
    $mem = if ($cStat) { $cStat.Mem } else { "-" }
    $net = if ($cStat) { $cStat.Net } else { "-" }
    $pids = if ($cStat) { $cStat.Pids } else { "-" }

    $stateColor = [ConsoleColor]::Red
    if ($state -eq "running") {
        $stateColor = [ConsoleColor]::Green
    } elseif ($state -eq "restarting") {
        $stateColor = [ConsoleColor]::Yellow
    }

    Write-Host ("{0,-26} " -f $cName) -NoNewline
    Write-Host ("{0,-10} " -f $state.ToUpper()) -ForegroundColor $stateColor -NoNewline
    Write-Host ("{0,-9} {1,-22} {2,-15} {3,-6}" -f $cpu, $mem, $net, $pids)

    if ($state -eq "restarting") {
        Write-Host "   -> ALERTA: Conteiner esta em LOOP DE RESTART! ($statusText)" -ForegroundColor Yellow
    } elseif ($state -ne "running") {
        Write-Host "   -> ALERTA: Conteiner NAO esta rodando! ($statusText)" -ForegroundColor Red
    }
}

# ------------------------------------------------------------------------------
# 3. PROBES TCP NAS PORTAS LOCAIS DO HOST
# ------------------------------------------------------------------------------
Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Yellow
Write-Host "  2. VERIFICACAO DE PORTAS DE REDE NO COMPUTADOR (TESTE TCP REAL)" -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Yellow

$portChecks = @(
    @{ Port = 80; Service = "Proxy Nginx (HTTP)"; Essential = $true },
    @{ Port = 443; Service = "Proxy Nginx (HTTPS Seguro)"; Essential = $true },
    @{ Port = 3700; Service = "Painel Web (Next.js)"; Essential = $true },
    @{ Port = 3001; Service = "API Central (Node.js)"; Essential = $true },
    @{ Port = 5434; Service = "Banco PostgreSQL (Porta Host)"; Essential = $true },
    @{ Port = 6379; Service = "Cache Redis"; Essential = $false },
    @{ Port = 3002; Service = "WhatsApp Conexao (Gateway)"; Essential = $false },
    @{ Port = 11434; Service = "Ollama IA Local"; Essential = $false }
)

function Test-TcpPortQuick {
    param([string]$Address, [int]$Port, [int]$TimeoutMs = 1200)
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $ar = $client.BeginConnect($Address, $Port, $null, $null)
        $success = $ar.AsyncWaitHandle.WaitOne($TimeoutMs, $false)
        if ($success -and $client.Connected) {
            $client.EndConnect($ar)
            $client.Close()
            return $true
        }
    } catch {}
    if ($client.Connected) { $client.Close() }
    return $false
}

foreach ($p in $portChecks) {
    $isOpen = Test-TcpPortQuick -Address "127.0.0.1" -Port $p.Port
    Write-Host ("  Porta {0,5} - {1,-35} : " -f $p.Port, $p.Service) -NoNewline
    if ($isOpen) {
        Write-Host "[ABERTA E ESCUTANDO]" -ForegroundColor Green
    } else {
        if ($p.Essential) {
            Write-Host "[FECHADA / FALHA]" -ForegroundColor Red
            if ($p.Port -eq 80 -or $p.Port -eq 443) {
                # Diagnosticar conflito no Windows
                $conflict = Get-NetTCPConnection -LocalPort $p.Port -State Listen -ErrorAction SilentlyContinue
                if ($conflict) {
                    $pidCon = $conflict.OwningProcess
                    $procName = (Get-Process -Id $pidCon -ErrorAction SilentlyContinue).ProcessName
                    Write-Host "       AVISO: A porta $($p.Port) ja esta em uso no Windows pelo processo '$procName' (PID: $pidCon)!" -ForegroundColor Yellow
                    Write-Host "       Isso impede o Docker Nginx de subir nessa porta." -ForegroundColor Yellow
                }
            }
        } else {
            Write-Host "[NAO DISPONIVEL / OPCIONAL]" -ForegroundColor Gray
        }
    }
}

# ------------------------------------------------------------------------------
# 4. PROBES HTTP / HTTPS REAIS COM TEMPO DE RESPOSTA (LATENCIA MS)
# ------------------------------------------------------------------------------
Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Yellow
Write-Host "  3. TESTES DE RESPOSTA HTTP / HTTPS (PROBES REAIS COM LATENCIA)" -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Yellow

# Permitir conexoes com certificados auto-assinados nos testes
[System.Net.ServicePointManager]::ServerCertificateValidationCallback = { $true }

$httpEndpoints = @(
    @{ Url = "http://localhost:80"; Name = "Proxy Nginx HTTP (:80 -> Redireciona HTTPS)"; Expected = @(200, 301, 302) },
    @{ Url = "https://localhost:443"; Name = "Proxy Nginx HTTPS (:443 -> Painel Web)"; Expected = @(200, 302, 307) },
    @{ Url = "http://localhost:3700"; Name = "Painel Web Direto (:3700)"; Expected = @(200, 302, 307) },
    @{ Url = "http://localhost:3001/api/health"; Name = "API Central Healthcheck (:3001)"; Expected = @(200) },
    @{ Url = "https://localhost/api/health"; Name = "API Central via Proxy Nginx HTTPS"; Expected = @(200) }
)

foreach ($ep in $httpEndpoints) {
    Write-Host ("  {0,-48} : " -f $ep.Name) -NoNewline
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    try {
        $req = [System.Net.HttpWebRequest]::Create($ep.Url)
        $req.Timeout = 3000
        $req.AllowAutoRedirect = $false
        $req.UserAgent = "WhatsAppAI-Healthcheck/1.1"
        $resp = $req.GetResponse()
        $code = [int]$resp.StatusCode
        $resp.Close()
        $sw.Stop()
        $ms = $sw.ElapsedMilliseconds

        if ($ep.Expected -contains $code) {
            Write-Host ("HTTP {0} OK ({1}ms)" -f $code, $ms) -ForegroundColor Green
        } else {
            Write-Host ("HTTP {0} INESPERADO ({1}ms)" -f $code, $ms) -ForegroundColor Yellow
        }
    } catch [System.Net.WebException] {
        $sw.Stop()
        if ($_.Response) {
            $code = [int]$_.Response.StatusCode
            if ($ep.Expected -contains $code) {
                Write-Host ("HTTP {0} ({1}ms)" -f $code, $sw.ElapsedMilliseconds) -ForegroundColor Green
            } else {
                Write-Host ("HTTP {0} ({1}ms)" -f $code, $sw.ElapsedMilliseconds) -ForegroundColor Red
            }
        } else {
            Write-Host "CONEXAO RECUSADA / TIMEOUT" -ForegroundColor Red
        }
    } catch {
        $sw.Stop()
        Write-Host "FALHA: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# ------------------------------------------------------------------------------
# 5. DIAGNOSTICO ESPECIFICO DO NGINX & CERTIFICADOS SSL
# ------------------------------------------------------------------------------
Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Yellow
Write-Host "  4. DIAGNOSTICO DETALHADO DO NGINX & CERTIFICADOS DIGITAIS SSL" -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Yellow

$nginxConfFile = Join-Path $prodDir "nginx.conf"
$sslFolder = Join-Path $prodDir "ssl"
$crtFile = Join-Path $sslFolder "aiwatsapp.crt"
$keyFile = Join-Path $sslFolder "aiwatsapp.key"

Write-Host "[-] Arquivo de configuracao 'prod/nginx.conf': " -NoNewline
if (Test-Path $nginxConfFile) {
    Write-Host "[ENCONTRADO]" -ForegroundColor Green
} else {
    Write-Host "[NAO LOCALIZADO!]" -ForegroundColor Red
}

Write-Host "[-] Certificado SSL 'prod/ssl/aiwatsapp.crt': " -NoNewline
if (Test-Path $crtFile) {
    Write-Host "[ENCONTRADO]" -ForegroundColor Green
    try {
        $x509 = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($crtFile)
        Write-Host "    - Titular (Subject): $($x509.Subject)" -ForegroundColor Gray
        Write-Host "    - Emissor (Issuer):  $($x509.Issuer)" -ForegroundColor Gray
        Write-Host "    - Valido de:         $($x509.NotBefore.ToString('dd/MM/yyyy')) ate $($x509.NotAfter.ToString('dd/MM/yyyy'))" -ForegroundColor Gray
        if ($x509.NotAfter -lt (Get-Date)) {
            Write-Host "    - ALERTA: O Certificado SSL ESTA EXPIRADO!" -ForegroundColor Red
        } else {
            $daysLeft = ($x509.NotAfter - (Get-Date)).Days
            Write-Host "    - Status Validade:   Valido por mais $daysLeft dias" -ForegroundColor Green
        }
    } catch {}
} else {
    Write-Host "[AUSENTE!]" -ForegroundColor Red
    Write-Host "    ERRO CRITICO: O arquivo 'prod\ssl\aiwatsapp.crt' NAO EXISTE nesta maquina!" -ForegroundColor Red
    Write-Host "    (Como chaves .crt/.key estao no .gitignore, o Nginx nao consegue subir sem gerar o certificado local)." -ForegroundColor Yellow
}

Write-Host "[-] Chave Privada SSL 'prod/ssl/aiwatsapp.key': " -NoNewline
if (Test-Path $keyFile) {
    Write-Host "[ENCONTRADA]" -ForegroundColor Green
} else {
    Write-Host "[AUSENTE!]" -ForegroundColor Red
}

# Teste de sintaxe Nginx
Write-Host "[-] Teste de sintaxe interna do Nginx (nginx -t): " -NoNewline
try {
    $nginxTest = docker exec whatsapp_nginx_proxy nginx -t 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[SINTAXE OK]" -ForegroundColor Green
    } else {
        Write-Host "[ERRO DE SINTAXE]" -ForegroundColor Red
        Write-Host "    Saida do Nginx: ($nginxTest)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "[CONTAINER OFFLINE]" -ForegroundColor Red
}

# Certificado no repositorio de confianca do Windows
Write-Host "[-] Certificado instalado na Raiz Confiavel do Windows: " -NoNewline
$certInstalled = $false
try {
    $store = New-Object System.Security.Cryptography.X509Certificates.X509Store("Root", "LocalMachine")
    $store.Open("ReadOnly")
    foreach ($c in $store.Certificates) {
        if ($c.Subject -match "WhatsApp|Central|aiwhatsapp|localhost") {
            $certInstalled = $true
            break
        }
    }
    $store.Close()
} catch {}

if ($certInstalled) {
    Write-Host "[INSTALADO]" -ForegroundColor Green
} else {
    Write-Host "[NAO INSTALADO NO WINDOWS]" -ForegroundColor Yellow
    Write-Host "    DICA: Para que o Chrome/Edge confie no HTTPS sem aviso de seguranca," -ForegroundColor Gray
    Write-Host "    execute 'prod\\instalar_certificado_no_windows.bat' como Administrador." -ForegroundColor Gray
}

# ------------------------------------------------------------------------------
# 6. DIAGNOSTICO DO BANCO DE DADOS (POSTGRESQL & PRISMA)
# ------------------------------------------------------------------------------
Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Yellow
Write-Host "  5. DIAGNOSTICO DO BANCO DE DADOS (POSTGRESQL & PRISMA ORM)" -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Yellow

Write-Host "[-] Prontidao do PostgreSQL (pg_isready): " -NoNewline
$dbReady = $false
try {
    $readyOut = docker exec whatsapp_banco_dados pg_isready -U postgres -d whatsapp_ai 2>&1
    if ($LASTEXITCODE -eq 0) {
        $dbReady = $true
        Write-Host "[CONECTADO E PRONTO]" -ForegroundColor Green
    } else {
        Write-Host "[FALHA DE CONEXAO]" -ForegroundColor Red
    }
} catch {
    Write-Host "[CONTAINER OFFLINE]" -ForegroundColor Red
}

if ($dbReady) {
    try {
        $tableCount = (docker exec whatsapp_banco_dados psql -U postgres -d whatsapp_ai -t -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';" 2>$null).Trim()
        Write-Host "[-] Total de tabelas criadas no PostgreSQL: $tableCount tabelas" -ForegroundColor $(if ([int]$tableCount -ge 15) { [ConsoleColor]::Green } else { [ConsoleColor]::Yellow })

        $userCount = (docker exec whatsapp_banco_dados psql -U postgres -d whatsapp_ai -t -c 'SELECT count(*) FROM "User";' 2>$null).Trim()
        $contactCount = (docker exec whatsapp_banco_dados psql -U postgres -d whatsapp_ai -t -c 'SELECT count(*) FROM "Contact";' 2>$null).Trim()
        $flowCount = (docker exec whatsapp_banco_dados psql -U postgres -d whatsapp_ai -t -c 'SELECT count(*) FROM "Flow";' 2>$null).Trim()
        Write-Host "    - Usuarios/Atendentes cadastrados: $userCount" -ForegroundColor Gray
        Write-Host "    - Contatos registrados:            $contactCount" -ForegroundColor Gray
        Write-Host "    - Fluxos conversacionais:          $flowCount" -ForegroundColor Gray
    } catch {}
}

# ------------------------------------------------------------------------------
# 7. DIAGNOSTICO DA IA LOCAL (OLLAMA LLM)
# ------------------------------------------------------------------------------
Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Yellow
Write-Host "  6. DIAGNOSTICO DA INTELIGENCIA ARTIFICIAL LOCAL (OLLAMA)" -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Yellow

Write-Host "[-] Status do Motor Ollama (:11434): " -NoNewline
$ollamaOk = $false
try {
    $modelsOut = docker exec whatsapp_ia_texto ollama list 2>&1
    if ($LASTEXITCODE -eq 0) {
        $ollamaOk = $true
        Write-Host "[ATIVO]" -ForegroundColor Green
        Write-Host "[-] Modelos LLM baixados e disponiveis no servidor local:" -ForegroundColor Gray
        $mCount = 0
        foreach ($mLine in ($modelsOut -split "`n")) {
            if ($mLine.Trim() -and $mLine -notmatch "^NAME") {
                Write-Host "    • $mLine" -ForegroundColor White
                $mCount++
            }
        }
        if ($mCount -eq 0) {
            Write-Host "    AVISO: NENHUM MODELO BAIXADO NO OLLAMA!" -ForegroundColor Yellow
            Write-Host "    Execute: docker exec whatsapp_ia_texto ollama pull qwen2.5:3b" -ForegroundColor Yellow
        }
    } else {
        Write-Host "[OFFLINE / INACESSIVEL]" -ForegroundColor Red
    }
} catch {
    Write-Host "[CONTAINER OFFLINE]" -ForegroundColor Red
}

# ------------------------------------------------------------------------------
# 8. RESUMO FINAL & RECOMENDACOES
# ------------------------------------------------------------------------------
Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "                      RESUMO DO DIAGNOSTICO" -ForegroundColor Cyan
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "DICA PARA MAQUINAS RECEM-CLONADAS DO GIT:" -ForegroundColor White
Write-Host "1. Se o Nginx estiver com certificado ausente ou erro nas portas 80/443, execute:" -ForegroundColor Gray
Write-Host "   -> executores\\5_Rede_e_Seguranca_SSL\\CONFIGURAR_HTTPS_NGINX.bat" -ForegroundColor Yellow
Write-Host "2. Para instalar o certificado no Windows e remover avisos do navegador:" -ForegroundColor Gray
Write-Host "   -> prod\\instalar_certificado_no_windows.bat (como Administrador)" -ForegroundColor Yellow
Write-Host "3. Para liberar portas 80 e 443 no Firewall do Windows para acesso na rede:" -ForegroundColor Gray
Write-Host "   -> prod\\liberar_firewall_80.bat (como Administrador)" -ForegroundColor Yellow
Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
