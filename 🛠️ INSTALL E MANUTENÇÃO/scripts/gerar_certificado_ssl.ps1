# ==============================================================================
# WHATSAPP AI - GERADOR AUTOMATIZADO DE CERTIFICADO DIGITAL SSL / TLS (SAN)
# ==============================================================================
param(
    [string]$Domain = "",
    [string]$ServerIP = "127.0.0.1",
    [int]$DaysValid = 730
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$rootDir = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$sslDir = Join-Path $rootDir "ssl"
$prodSslDir = Join-Path $rootDir "prod\ssl"

if (-not (Test-Path $sslDir)) {
    New-Item -ItemType Directory -Path $sslDir -Force | Out-Null
}
if (-not (Test-Path $prodSslDir)) {
    New-Item -ItemType Directory -Path $prodSslDir -Force | Out-Null
}

Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "    WHATSAPP AI - GERADOR DE CERTIFICADO DIGITAL SSL / TLS" -ForegroundColor Cyan
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""

if ([string]::IsNullOrWhiteSpace($Domain)) {
    $Domain = Read-Host "Digite o Nome DNS Corporativo ou Host (Ex: whatsapp.empresa.local ou localhost) [Padrao: whatsapp.local]"
    if ([string]::IsNullOrWhiteSpace($Domain)) { $Domain = "whatsapp.local" }
}

$localIPs = @()
try {
    $localIPs = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" }).IPAddress
} catch {}

$primaryIP = if ($localIPs.Count -gt 0) { $localIPs[0] } else { "127.0.0.1" }

Write-Host ""
Write-Host "[-] Parametros do Certificado:" -ForegroundColor Yellow
Write-Host "    - Dominio Principal (CN): $Domain"
Write-Host "    - IP Corporativo do Servidor: $primaryIP"
Write-Host "    - Validade: $DaysValid dias (~2 anos)"
Write-Host "    - Destino dos arquivos: $sslDir\server.crt e server.key"
Write-Host ""

# Montar SAN (Subject Alternative Names)
$sanList = "DNS:$Domain,DNS:localhost,IP:127.0.0.1,IP:$primaryIP"
foreach ($extraIp in $localIPs) {
    if ($extraIp -ne $primaryIP) {
        $sanList += ",IP:$extraIp"
    }
}

Write-Host "[-] Gerando chaves criptograficas RSA 2048-bit e certificado X.509 v3..." -ForegroundColor Cyan

$subj = "/C=BR/ST=SP/L=SaoPaulo/O=Central WhatsApp IA/OU=TI/CN=$Domain"
$crtPath = Join-Path $prodSslDir "aiwatsapp.crt"
$keyPath = Join-Path $prodSslDir "aiwatsapp.key"
$sslOk = $false

try {
    $apiImg = (docker images -q aiwhatsapp-api_central:latest 2>$null | Out-String).Trim()
    if ($apiImg) {
        $null = docker run --rm --entrypoint openssl -v "${rootDir}:/work" aiwhatsapp-api_central:latest req -x509 -nodes -days $DaysValid -newkey rsa:2048 -keyout /work/prod/ssl/aiwatsapp.key -out /work/prod/ssl/aiwatsapp.crt -subj "$subj" -addext "subjectAltName=$sanList" 2>&1
        if ($LASTEXITCODE -eq 0 -and (Test-Path $crtPath) -and (Test-Path $keyPath)) {
            Copy-Item -Force $keyPath (Join-Path $sslDir "server.key")
            Copy-Item -Force $crtPath (Join-Path $sslDir "server.crt")
            $sslOk = $true
        }
    }

    if (-not $sslOk) {
        $dockerCmd = "apk add --no-cache openssl >/dev/null 2>&1 && mkdir -p /work/prod/ssl /work/ssl && openssl req -x509 -nodes -days $DaysValid -newkey rsa:2048 -keyout /work/prod/ssl/aiwatsapp.key -out /work/prod/ssl/aiwatsapp.crt -subj '$subj' -addext 'subjectAltName=$sanList' && cp /work/prod/ssl/aiwatsapp.key /work/ssl/server.key && cp /work/prod/ssl/aiwatsapp.crt /work/ssl/server.crt"
        $out = docker run --rm -v "${rootDir}:/work" alpine sh -c $dockerCmd 2>&1
        if ($LASTEXITCODE -ne 0) {
            throw "Docker retornou codigo de erro ${LASTEXITCODE}: $($out | Out-String)"
        }
    }
} catch {
    Write-Host "[ERRO] Falha ao gerar certificado via Docker: $_" -ForegroundColor Red
    exit 1
}

if ((Test-Path $crtPath) -and (Test-Path $keyPath)) {
    Write-Host ""
    Write-Host "=====================================================================" -ForegroundColor Green
    Write-Host "    CERTIFICADO SSL GERADO COM SUCESSO!" -ForegroundColor Green
    Write-Host "=====================================================================" -ForegroundColor Green
    Write-Host "  -> Certificado Publico: $crtPath" -ForegroundColor White
    Write-Host "  -> Chave Privada:       $keyPath" -ForegroundColor White
    Write-Host "  -> Nomes Alternativos (SAN): $sanList" -ForegroundColor Gray
    Write-Host ""

    # Perguntar se deseja importar no Windows deste computador
    $instalar = Read-Host "Deseja instalar este certificado nas 'Autoridades de Certificacao Raiz Confiaveis' DESTE COMPUTADOR para que o Chrome/Edge nao mostrem aviso de seguranca? (S/N) [Padrao: S]"
    if ([string]::IsNullOrWhiteSpace($instalar) -or $instalar.ToUpper() -eq "S") {
        try {
            $store = New-Object System.Security.Cryptography.X509Certificates.X509Store([System.Security.Cryptography.X509Certificates.StoreName]::Root, [System.Security.Cryptography.X509Certificates.StoreLocation]::CurrentUser)
            $store.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadWrite)
            $certObj = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($crtPath)
            $store.Add($certObj)
            $store.Close()
            Write-Host "[OK] Certificado instalado com sucesso no armazenamento de Raiz Confiavel do usuario atual!" -ForegroundColor Green
        } catch {
            Write-Host "[AVISO] Nao foi possivel importar automaticamente: $_" -ForegroundColor Yellow
        }
    }

    Write-Host ""
    Write-Host "DICA PARA REDES CORPORATIVAS (Active Directory):" -ForegroundColor Cyan
    Write-Host "  Para que todos os computadores da empresa acessem 'https://$Domain' sem aviso:"
    Write-Host "  1. Distribua o arquivo 'ssl\server.crt' via GPO (Group Policy Object)"
    Write-Host "     em: Configuracao do Computador -> Diretivas -> Configuracoes do Windows"
    Write-Host "     -> Configuracoes de Seguranca -> Diretivas de Chave Publica -> Autoridades de Certificacao Raiz Confiaveis."
    Write-Host "  2. Aponte no seu DNS (Windows Server) o registro A de '$Domain' para o IP '$primaryIP'."
    Write-Host ""
} else {
    Write-Host "[ERRO] Arquivos de certificado nao foram gerados." -ForegroundColor Red
}
