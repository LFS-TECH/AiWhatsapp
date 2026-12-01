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
$domain = Read-Host "Informe o domínio ou hostname desejado [Padrão: $defaultDomain]"
if ([string]::IsNullOrWhiteSpace($domain)) { $domain = $defaultDomain }
$domain = $domain.Trim().ToLower()

# 1. Atualizar server_name no prod\nginx.conf
Write-Host ""
Write-Host "[-] Atualizando server_name em prod\nginx.conf..." -NoNewline
$confText = [System.IO.File]::ReadAllText($nginxConf, [System.Text.Encoding]::UTF8)
$newServerLine = "server_name $domain localhost 127.0.0.1 $lanIp _;"
$confUpdated = [regex]::Replace($confText, "server_name\s+[^;]+;", $newServerLine)
[System.IO.File]::WriteAllText($nginxConf, $confUpdated, [System.Text.Encoding]::UTF8)
Write-Host " [OK]" -ForegroundColor Green

# 2. Gerar novo certificado SSL X.509 com SAN incluindo o domínio e IP local
Write-Host "[-] Gerando certificado SSL X.509 para '$domain' e '$lanIp'..." -ForegroundColor Cyan
if (-not (Test-Path $sslDir)) { New-Item -ItemType Directory -Path $sslDir -Force | Out-Null }

$san = "DNS:$domain,DNS:localhost,IP:127.0.0.1,IP:$lanIp"
$genCmd = "apk add --no-cache openssl >/dev/null 2>&1 && openssl req -x509 -nodes -days 1825 -newkey rsa:2048 -keyout /ssl/aiwatsapp.key -out /ssl/aiwatsapp.crt -subj '/C=BR/ST=SP/L=SaoPaulo/O=WhatsApp AI/OU=TI/CN=$domain' -addext 'subjectAltName=$san'"

$genProc = Start-Process -FilePath "docker" -ArgumentList "run", "--rm", "-v", "`"${sslDir}:/ssl`"", "alpine", "sh", "-c", $genCmd -Wait -PassThru -NoNewWindow
if ($genProc.ExitCode -eq 0 -and (Test-Path $crtFile)) {
    Write-Host " [OK] Certificado gerado em: prod\ssl\aiwatsapp.crt" -ForegroundColor Green
} else {
    Write-Host " [AVISO] Não foi possível gerar o certificado via Docker (verifique se o Docker Desktop está ativo)." -ForegroundColor Yellow
}

# 3. Reiniciar o contêiner Nginx
Write-Host "[-] Reiniciando proxy Nginx (whatsapp_nginx_proxy)..." -NoNewline
docker compose -f (Join-Path $prodDir "docker-compose.yml") restart nginx_proxy >$null 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host " [OK]" -ForegroundColor Green
} else {
    Write-Host " [AVISO - inicie os contêineres com 2_INICIAR_SISTEMA.bat]" -ForegroundColor Yellow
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
    Write-Host "     - Baixe http://$lanIp/certificado.crt (ou distribua prod\ssl\aiwatsapp.crt via GPO)"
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
    Write-Host "  4. Instale prod\ssl\aiwatsapp.crt nos PCs clientes (via http://$lanIp/certificado.crt)."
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
