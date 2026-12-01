# ==============================================================================
# WHATSAPP AI - CONFIGURADOR AUTOMÁTICO DE NGINX, HTTPS E GUIA DE DNS
# ==============================================================================
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "Configurador Nginx & HTTPS - WhatsApp AI"

$projectRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$prodDir = Join-Path $projectRoot "prod"
$nginxConf = Join-Path $prodDir "nginx.conf"
$sslDir = Join-Path $prodDir "ssl"
$crtFile = Join-Path $sslDir "aiwatsapp.crt"
$keyFile = Join-Path $sslDir "aiwatsapp.key"

if (-not (Test-Path $nginxConf)) {
    Write-Host "[ERRO] Arquivo prod\nginx.conf não encontrado." -ForegroundColor Red
    exit 1
}

# Detectar IP local da máquina
$lanIp = "127.0.0.1"
try {
    $ipObj = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {
        $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.InterfaceAlias -notlike "*Loopback*" -and $_.InterfaceAlias -notlike "*vEthernet*"
    } | Select-Object -First 1
    if ($ipObj -and $ipObj.IPAddress) { $lanIp = $ipObj.IPAddress }
} catch {}

Clear-Host
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  WHATSAPP AI - CONFIGURADOR AUTOMÁTICO DE NGINX, HTTPS & DNS" -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  IP Local detectado nesta máquina: $lanIp" -ForegroundColor Green
Write-Host ""
Write-Host "Escolha o cenário de uso do cliente:" -ForegroundColor White
Write-Host "  [1] Servidor Local com Active Directory (AD / DNS Interno)" -ForegroundColor Cyan
Write-Host "  [2] Servidor Local com Roteador (IP Fixo / Port Forwarding)" -ForegroundColor Cyan
Write-Host "  [3] VPS / Servidor na Nuvem com Domínio Público" -ForegroundColor Cyan
Write-Host ""

$cenario = Read-Host "Digite a opção (1, 2 ou 3) [Padrão: 1]"
if ([string]::IsNullOrWhiteSpace($cenario)) { $cenario = "1" }

$defaultDomain = switch ($cenario) {
    "1" { "whatsapp.empresa.local" }
    "2" { "whatsapp.local" }
    "3" { "atendimento.suaempresa.com.br" }
    default { "whatsapp.empresa.local" }
}

Write-Host ""
$domain = Read-Host "Informe o domínio ou hostname desejado (ex: testeai.empresa.com.br) [Padrão: $defaultDomain]"
if ([string]::IsNullOrWhiteSpace($domain)) { $domain = $defaultDomain }
$domain = $domain.Trim().ToLower()
$domain = $domain -replace '^https?://', ''
$domain = ($domain -split '/')[0]
$domain = ($domain -split ':')[0]
if ([string]::IsNullOrWhiteSpace($domain)) { $domain = $defaultDomain }

# 1. Atualizar server_name e HSTS no prod\nginx.conf (SEM UTF-8 BOM, pois BOM quebra o Nginx!)
Write-Host ""
Write-Host "[-] Atualizando server_name em prod\nginx.conf..." -NoNewline
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$confText = [System.IO.File]::ReadAllText($nginxConf, [System.Text.Encoding]::UTF8)
if ($confText.Length -gt 0 -and $confText[0] -eq [char]0xFEFF) { $confText = $confText.Substring(1) }
$newServerLine = "server_name $domain localhost 127.0.0.1 $lanIp _;"
$confUpdated = [regex]::Replace($confText, "server_name\s+[^;]+;", $newServerLine)
if ($cenario -eq "3") {
    $confUpdated = [regex]::Replace($confUpdated, '(?m)^\s*#\s*(add_header Strict-Transport-Security\s+"max-age=31536000; includeSubDomains"\s+always;)', '        $1')
} else {
    $confUpdated = [regex]::Replace($confUpdated, '(?m)^(\s*)(?!#)(add_header Strict-Transport-Security\s+"max-age=31536000; includeSubDomains"\s+always;)', '$1# $2')
}
[System.IO.File]::WriteAllText($nginxConf, $confUpdated, $utf8NoBom)
Write-Host " [OK]" -ForegroundColor Green

# 2. Gerar novo certificado SSL X.509 com SAN incluindo o domínio e IP local
Write-Host "[-] Gerando certificado SSL X.509 para '$domain' e '$lanIp'..." -ForegroundColor Cyan
if (-not (Test-Path $sslDir)) { New-Item -ItemType Directory -Path $sslDir -Force | Out-Null }

$san = "DNS:$domain,DNS:localhost,IP:127.0.0.1,IP:$lanIp"
$subj = "/C=BR/ST=SP/L=SaoPaulo/O=WhatsApp AI/OU=TI/CN=$domain"
$sslOk = $false

$apiImg = (docker images -q aiwhatsapp-api_central:latest 2>$null | Out-String).Trim()
if ($apiImg) {
    $null = docker run --rm --entrypoint openssl -v "${sslDir}:/ssl" aiwhatsapp-api_central:latest req -x509 -nodes -days 1825 -newkey rsa:2048 -keyout /ssl/aiwatsapp.key -out /ssl/aiwatsapp.crt -subj "$subj" -addext "subjectAltName=$san" 2>&1
    if ($LASTEXITCODE -eq 0 -and (Test-Path $crtFile) -and (Test-Path $keyFile)) { $sslOk = $true }
}

if (-not $sslOk) {
    $genCmd = "apk add --no-cache openssl >/dev/null 2>&1 && openssl req -x509 -nodes -days 1825 -newkey rsa:2048 -keyout /ssl/aiwatsapp.key -out /ssl/aiwatsapp.crt -subj '$subj' -addext 'subjectAltName=$san'"
    $null = docker run --rm -v "${sslDir}:/ssl" alpine sh -c $genCmd 2>&1
    if ($LASTEXITCODE -eq 0 -and (Test-Path $crtFile) -and (Test-Path $keyFile)) { $sslOk = $true }
}

if ($sslOk) {
    Write-Host " [OK] Certificado gerado em: prod\ssl\aiwatsapp.crt" -ForegroundColor Green
} else {
    Write-Host " [AVISO] Não foi possível gerar o certificado via Docker (verifique se o Docker Desktop está ativo)." -ForegroundColor Yellow
}

# 2.1 Atualizar FRONTEND_URL / CORS_ALLOWED_ORIGINS no prod\.env para o dominio configurado
$envPath = Join-Path $prodDir ".env"
if (Test-Path $envPath) {
    $envText = [System.IO.File]::ReadAllText($envPath, [System.Text.Encoding]::UTF8)
    if ($envText.Length -gt 0 -and $envText[0] -eq [char]0xFEFF) { $envText = $envText.Substring(1) }
    $envText = [regex]::Replace($envText, "(?m)^FRONTEND_URL=.*$", "FRONTEND_URL=https://$domain")
    $envText = [regex]::Replace($envText, "(?m)^NEXT_PUBLIC_API_URL=.*$", "NEXT_PUBLIC_API_URL=")
    $envText = [regex]::Replace($envText, "(?m)^NEXT_PUBLIC_WS_URL=.*$", "NEXT_PUBLIC_WS_URL=")
    if ($envText -match "(?m)^CORS_ALLOWED_ORIGINS=") {
        $envText = [regex]::Replace($envText, "(?m)^CORS_ALLOWED_ORIGINS=.*$", "CORS_ALLOWED_ORIGINS=https://$domain,https://$lanIp,https://localhost")
    } else {
        $envText = $envText.TrimEnd() + "`r`nCORS_ALLOWED_ORIGINS=https://$domain,https://$lanIp,https://localhost`r`n"
    }
    [System.IO.File]::WriteAllText($envPath, $envText, $utf8NoBom)
}

# 3. Reiniciar o contêiner Nginx e aplicar .env atualizado
Write-Host "[-] Aplicando configuracoes e reiniciando proxy Nginx (whatsapp_nginx_proxy)..." -NoNewline
docker compose -f (Join-Path $prodDir "docker-compose.yml") up -d --force-recreate nginx_proxy api_central painel_web >$null 2>&1
Start-Sleep -Seconds 2
$nginxTest = docker exec whatsapp_nginx_proxy nginx -t 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host " [OK]" -ForegroundColor Green
} else {
    Write-Host " [ERRO ao validar Nginx - verifique prod\ssl\aiwatsapp.crt e prod\nginx.conf]" -ForegroundColor Red
}

# 3.1 Instalar certificado na Raiz Confiavel (se Administrador) e testar DNS/HTTPS real
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if ($cenario -ne "3" -and $sslOk) {
    if ($isAdmin) {
        Write-Host "[-] Instalando certificado em 'Autoridades de Certificacao Raiz Confiaveis' do Windows..." -NoNewline
        $null = certutil -addstore -f "Root" $crtFile 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host " [OK]" -ForegroundColor Green
        } else {
            Write-Host " [AVISO]" -ForegroundColor Yellow
        }
    } else {
        Write-Host "[DICA] Para remover o aviso de certificado neste PC, clique direito em 'prod\instalar_certificado_no_windows.bat' -> Executar como Administrador." -ForegroundColor Yellow
    }
}

$dnsResolved = $false
try {
    $addrs = [System.Net.Dns]::GetHostAddresses($domain) | ForEach-Object { $_.IPAddressToString }
    if ($addrs -contains $lanIp -or $addrs -contains "127.0.0.1") { $dnsResolved = $true }
} catch {}

if (-not $dnsResolved -and $domain -ne "localhost" -and $domain -ne "127.0.0.1") {
    Write-Host "[AVISO DNS] O dominio '$domain' ainda nao resolve nesta maquina para '$lanIp'." -ForegroundColor Yellow
    $addHosts = Read-Host "Deseja adicionar '127.0.0.1 $domain' no arquivo hosts do Windows para acessar localmente agora? (S/N) [Padrao: S]"
    if ([string]::IsNullOrWhiteSpace($addHosts) -or $addHosts.Trim().ToUpper() -eq "S") {
        $hostsPath = Join-Path $env:SystemRoot "System32\drivers\etc\hosts"
        if ($isAdmin) {
            try {
                $hostsContent = [System.IO.File]::ReadAllText($hostsPath, [System.Text.Encoding]::UTF8)
                $escapedDomain = [regex]::Escape($domain)
                $hostsLines = $hostsContent -split "`r?`n" | Where-Object {
                    $_ -notmatch "^\s*[^\s#]+\s+.*\b$escapedDomain\b"
                }
                $newEntry = "127.0.0.1`t$domain`t# WhatsApp AI"
                $updatedHosts = (($hostsLines | Where-Object { $_ -ne $null }) -join "`r`n").TrimEnd() + "`r`n" + $newEntry + "`r`n"
                [System.IO.File]::WriteAllText($hostsPath, $updatedHosts, $utf8NoBom)
                $null = ipconfig /flushdns 2>&1
                Write-Host "[OK] Entrada adicionada em '$hostsPath': $newEntry" -ForegroundColor Green
            } catch {
                Write-Host "[AVISO] Falha ao gravar no arquivo hosts ($($_.Exception.Message))." -ForegroundColor Yellow
                Write-Host "        Adicione manualmente em '$hostsPath': 127.0.0.1    $domain" -ForegroundColor Cyan
            }
        } else {
            Write-Host "[AVISO] Sem permissao de Administrador para editar '$hostsPath'." -ForegroundColor Yellow
            Write-Host "        Execute '6_CONFIGURAR_NGINX_HTTPS.bat' como Administrador (botao direito -> Executar como administrador)" -ForegroundColor Cyan
            Write-Host "        ou adicione manualmente em '$hostsPath': 127.0.0.1    $domain" -ForegroundColor Cyan
        }
    } else {
        Write-Host "            Enquanto o DNS nao for apontado, acesse localmente via: https://localhost ou https://$lanIp" -ForegroundColor Cyan
    }
}

# 4. Exibir passo a passo específico do cenário escolhido
Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Green
Write-Host "  PASSO A PASSO PARA CONCLUIR NO CENÁRIO ESCOLHIDO" -ForegroundColor Green
Write-Host "=====================================================================" -ForegroundColor Green

if ($cenario -eq "1") {
    Write-Host ""
    Write-Host "CENÁRIO 1: SERVIDOR LOCAL COM ACTIVE DIRECTORY (AD / DNS)" -ForegroundColor Yellow
    Write-Host "  1. No Windows Server (Controlador de Domínio), abra o 'Gerenciador DNS' (dnsmgmt.msc)."
    Write-Host "  2. Em 'Zonas de Pesquisa Direta', crie ou selecione sua zona (ex: empresa.local)."
    Write-Host "  3. Crie um novo 'Host (A)':"
    Write-Host "     - Nome: $($domain.Split('.')[0])" -ForegroundColor Cyan
    Write-Host "     - IP:   $lanIp" -ForegroundColor Cyan
    Write-Host "  4. Para remover o aviso de certificado nos PCs da rede:"
    Write-Host "     - Distribua 'prod\ssl\aiwatsapp.crt' via GPO (ou execute 'prod\instalar_certificado_no_windows.bat' como Admin)"
    Write-Host "     - Instale em: Computador Local -> Autoridades de Certificação Raiz Confiáveis."
    Write-Host "  5. Acesse em qualquer PC da rede: https://$domain" -ForegroundColor Green
} elseif ($cenario -eq "2") {
    Write-Host ""
    Write-Host "CENÁRIO 2: SERVIDOR LOCAL COM ROTEADOR" -ForegroundColor Yellow
    Write-Host "  1. No roteador, configure 'Reserva DHCP' (IP Fixo) para o MAC deste servidor: $lanIp."
    Write-Host "  2. Se quiser acesso externo pela internet:"
    Write-Host "     - Em 'Port Forwarding / Redirecionamento de Portas', aponte:"
    Write-Host "       Porta externa 80  -> $lanIp : 80" -ForegroundColor Cyan
    Write-Host "       Porta externa 443 -> $lanIp : 443" -ForegroundColor Cyan
    Write-Host "  3. Para usar o nome '$domain' na rede interna sem AD:"
    Write-Host "     - Cadastre '$lanIp  $domain' no DNS local do roteador (ou no arquivo hosts dos PCs)."
    Write-Host "  4. Instale 'prod\ssl\aiwatsapp.crt' nos PCs clientes (via 'prod\instalar_certificado_no_windows.bat' como Admin)."
    Write-Host "  5. Acesse: https://$domain ou https://$lanIp" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "CENÁRIO 3: VPS / NUVEM COM DOMÍNIO PÚBLICO" -ForegroundColor Yellow
    Write-Host "  1. No painel DNS do seu domínio (Cloudflare, Registro.br, etc.), crie um registro:"
    Write-Host "     - Tipo: A  |  Nome: $domain  |  Valor: <IP_PUBLICO_DA_VPS>" -ForegroundColor Cyan
    Write-Host "  2. Libere as portas 80 e 443 no Firewall da VPS (UFW / Security Group)."
    Write-Host "  3. Para certificado público válido (cadeado verde automático sem instalar .crt):"
    Write-Host "     - Opção A (Mais fácil): Ative o Proxy (nuvem laranja) da Cloudflare com SSL 'Full'."
    Write-Host "     - Opção B (Let's Encrypt): Gere o certificado com Certbot e substitua:"
    Write-Host "       prod\ssl\aiwatsapp.crt (fullchain.pem) e prod\ssl\aiwatsapp.key (privkey.pem)" -ForegroundColor Cyan
    Write-Host "  4. Acesse: https://$domain" -ForegroundColor Green
}

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
