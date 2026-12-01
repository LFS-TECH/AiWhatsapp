# ==============================================================================
# WHATSAPP AI - DOWNLOADER AUTOMATIZADO DE IMAGENS DOCKER VIA TERMINAL
# ==============================================================================
# Baixa imagens_docker.tar (778 MB) diretamente do GitHub Releases oficial
# com barra de progresso em tempo real, calculo de velocidade e importacao Docker.
# ==============================================================================
param(
    [string]$TargetFile = "",
    [string]$Token = "",
    [switch]$AutoLoad,
    [switch]$ForceDownload
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "Download de Imagens Docker - WhatsApp AI"

# Habilitar TLS 1.2 e TLS 1.3
[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12 -bor [System.Net.SecurityProtocolType]::Tls13

$csCode = @"
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;

public class DockerAssetDownloader {
    [DllImport("Advapi32.dll", SetLastError = true, EntryPoint = "CredReadW", CharSet = CharSet.Unicode)]
    public static extern bool CredRead(string target, int type, int reservedFlag, out IntPtr credentialPtr);

    [DllImport("Advapi32.dll", SetLastError = true, EntryPoint = "CredWriteW", CharSet = CharSet.Unicode)]
    public static extern bool CredWrite([In] ref CREDENTIAL userCredential, [In] uint flags);

    [DllImport("Advapi32.dll", SetLastError = true, EntryPoint = "CredDeleteW", CharSet = CharSet.Unicode)]
    public static extern bool CredDelete(string target, int type, int reservedFlag);

    [DllImport("Advapi32.dll", SetLastError = true, EntryPoint = "CredFree")]
    public static extern void CredFree(IntPtr credentialPtr);

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct CREDENTIAL {
        public int Flags;
        public int Type;
        public string TargetName;
        public string Comment;
        public long LastWritten;
        public int CredentialBlobSize;
        public IntPtr CredentialBlob;
        public int Persist;
        public int AttributeCount;
        public IntPtr Attributes;
        public string TargetAlias;
        public string UserName;
    }

    public static string AutoDetectToken() {
        // 1. Variaveis de Ambiente
        string envToken = Environment.GetEnvironmentVariable("GITHUB_TOKEN");
        if (string.IsNullOrEmpty(envToken)) envToken = Environment.GetEnvironmentVariable("GH_TOKEN");
        if (IsValidToken(envToken)) return envToken.Trim();

        // 2. Windows Credential Manager
        string[] targets = new string[] {
            "git:https://github.com",
            "GitHub - https://api.github.com/LFS-TECH",
            "GitHub - https://api.github.com",
            "https://github.com"
        };

        foreach (string target in targets) {
            IntPtr credPtr;
            if (CredRead(target, 1, 0, out credPtr)) {
                CREDENTIAL cred = (CREDENTIAL)Marshal.PtrToStructure(credPtr, typeof(CREDENTIAL));
                byte[] bytes = new byte[cred.CredentialBlobSize];
                Marshal.Copy(cred.CredentialBlob, bytes, 0, cred.CredentialBlobSize);
                CredFree(credPtr);

                // Tenta UTF-16 (padrao Git Credential Manager)
                string utf16 = Encoding.Unicode.GetString(bytes).Trim();
                if (IsValidToken(utf16)) return utf16;

                // Tenta UTF-8 (padrao GitHub Desktop)
                string utf8 = Encoding.UTF8.GetString(bytes).Trim();
                if (IsValidToken(utf8)) return utf8;
            }
        }
        return null;
    }

    public static bool SaveTokenToCredManager(string token, string username = "git") {
        try {
            byte[] blob = Encoding.Unicode.GetBytes(token.Trim());
            CREDENTIAL cred = new CREDENTIAL();
            cred.Flags = 0;
            cred.Type = 1; // Generic
            cred.TargetName = "git:https://github.com";
            cred.UserName = string.IsNullOrEmpty(username) ? "git" : username;
            cred.Persist = 2; // Local machine
            cred.CredentialBlobSize = blob.Length;
            cred.CredentialBlob = Marshal.AllocHGlobal(blob.Length);
            Marshal.Copy(blob, 0, cred.CredentialBlob, blob.Length);

            bool ok = CredWrite(ref cred, 0);
            Marshal.FreeHGlobal(cred.CredentialBlob);
            return ok;
        } catch {
            return false;
        }
    }

    public static void ClearSavedTokens() {
        string[] targets = new string[] {
            "git:https://github.com",
            "GitHub - https://api.github.com/LFS-TECH",
            "GitHub - https://api.github.com",
            "https://github.com"
        };
        foreach (string target in targets) {
            try { CredDelete(target, 1, 0); } catch {}
        }
    }

    public static bool IsValidToken(string s) {
        if (string.IsNullOrEmpty(s)) return false;
        string t = s.Trim();
        if (t.StartsWith("ghp_") || t.StartsWith("gho_") || t.StartsWith("ghu_") || 
            t.StartsWith("ghs_") || t.StartsWith("github_pat_")) return true;
        if (t.Length >= 40 && !t.Contains("\0") && !t.Contains(" ") && !t.Contains("\r") && !t.Contains("\n")) return true;
        return false;
    }

    public static string ResolveAssetS3Url(string repo, string tag, string assetName, string token) {
        // Tentar via API de releases por tag para pegar URL exata do asset
        try {
            string releaseUrl = "https://api.github.com/repos/" + repo + "/releases/tags/" + tag;
            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(releaseUrl);
            req.UserAgent = "WhatsAppAI-Downloader/1.0";
            req.Accept = "application/vnd.github.v3+json";
            if (!string.IsNullOrEmpty(token)) {
                req.Headers.Add("Authorization", "token " + token.Trim());
            }

            string json = "";
            using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
            using (StreamReader reader = new StreamReader(resp.GetResponseStream(), Encoding.UTF8)) {
                json = reader.ReadToEnd();
            }

            string searchStr = "\"name\":\"" + assetName + "\"";
            int idxName = json.IndexOf(searchStr, StringComparison.OrdinalIgnoreCase);
            if (idxName > 0) {
                int subStart = Math.Max(0, idxName - 500);
                int subLen = Math.Min(json.Length - subStart, 1000);
                string slice = json.Substring(subStart, subLen);

                int idxUrl = slice.IndexOf("\"url\":\"https://api.github.com/repos/");
                if (idxUrl >= 0) {
                    int valStart = idxUrl + 7;
                    int valEnd = slice.IndexOf("\"", valStart);
                    if (valEnd > valStart) {
                        string assetApiUrl = slice.Substring(valStart, valEnd - valStart);
                        return FetchS3Redirect(assetApiUrl, token);
                    }
                }
            }
        } catch {}

        if (string.IsNullOrEmpty(token)) {
            return "https://github.com/" + repo + "/releases/download/" + tag + "/" + assetName;
        }

        // Fallback para asset direto oficial de v1.0.0
        return FetchS3Redirect("https://api.github.com/repos/" + repo + "/releases/assets/739212884", token);
    }

    public static string FetchS3Redirect(string assetApiUrl, string token) {
        HttpWebRequest req = (HttpWebRequest)WebRequest.Create(assetApiUrl);
        req.UserAgent = "WhatsAppAI-Downloader/1.0";
        req.Accept = "application/octet-stream";
        req.AllowAutoRedirect = false;
        if (!string.IsNullOrEmpty(token)) {
            req.Headers.Add("Authorization", "token " + token.Trim());
        }

        try {
            using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse()) {
                if ((int)resp.StatusCode == 302 || (int)resp.StatusCode == 301) {
                    return resp.Headers["Location"];
                }
            }
        } catch (WebException wex) {
            HttpWebResponse resp = (HttpWebResponse)wex.Response;
            if (resp != null) {
                int code = (int)resp.StatusCode;
                if (code == 401 || code == 404) {
                    throw new UnauthorizedAccessException("ACESSO_NEGADO_OU_TOKEN_INVALIDO");
                }
            }
            throw;
        }
        return null;
    }

    public static bool DownloadStream(string s3Url, string destinationPath, long minExpectedBytes = 100000000) {
        HttpWebRequest req = (HttpWebRequest)WebRequest.Create(s3Url);
        req.UserAgent = "WhatsAppAI-Downloader/1.0";
        req.Timeout = 3600000;
        req.ReadWriteTimeout = 3600000;

        string tempPath = destinationPath + ".downloading";
        if (File.Exists(tempPath)) {
            try { File.Delete(tempPath); } catch {}
        }

        string destDir = Path.GetDirectoryName(destinationPath);
        if (!string.IsNullOrEmpty(destDir) && !Directory.Exists(destDir)) {
            Directory.CreateDirectory(destDir);
        }

        using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse()) {
            long totalBytes = resp.ContentLength;
            double totalMb = totalBytes / (1024.0 * 1024.0);

            Console.WriteLine(string.Format("  Pacote: {0} ({1:F1} MB)", Path.GetFileName(destinationPath), totalMb));
            Console.WriteLine("  Conexao estabelecida com a CDN de alta velocidade.");
            Console.WriteLine();

            Stopwatch sw = Stopwatch.StartNew();
            long lastBytes = 0;
            long lastTime = 0;
            double speedMb = 0;

            using (Stream remote = resp.GetResponseStream())
            using (FileStream fs = new FileStream(tempPath, FileMode.Create, FileAccess.Write, FileShare.None, 1024 * 1024)) {
                byte[] buffer = new byte[1024 * 512]; // 512 KB
                long totalRead = 0;
                int bytesRead;

                while ((bytesRead = remote.Read(buffer, 0, buffer.Length)) > 0) {
                    fs.Write(buffer, 0, bytesRead);
                    totalRead += bytesRead;

                    long elapsed = sw.ElapsedMilliseconds;
                    if (elapsed - lastTime >= 350) {
                        long deltaBytes = totalRead - lastBytes;
                        double deltaSec = (elapsed - lastTime) / 1000.0;
                        if (deltaSec > 0) {
                            speedMb = (deltaBytes / (1024.0 * 1024.0)) / deltaSec;
                        }

                        double percent = totalBytes > 0 ? (totalRead * 100.0) / totalBytes : 0;
                        double mbRead = totalRead / (1024.0 * 1024.0);

                        int barWidth = 26;
                        int filled = totalBytes > 0 ? (int)((totalRead * barWidth) / totalBytes) : 0;
                        if (filled > barWidth) filled = barWidth;
                        string bar = new string('=', Math.Max(0, filled - 1)) + (filled > 0 ? ">" : "") + new string(' ', Math.Max(0, barWidth - filled));

                        string etaStr = "--:--";
                        if (speedMb > 0 && totalBytes > 0) {
                            double remSec = (totalBytes - totalRead) / (speedMb * 1024.0 * 1024.0);
                            if (remSec > 0 && remSec < 86400) {
                                TimeSpan ts = TimeSpan.FromSeconds(remSec);
                                etaStr = string.Format("{0:D2}:{1:D2}", (int)ts.TotalMinutes, ts.Seconds);
                            }
                        }

                        Console.Write("\r  [{0}] {1,5:F1}% ({2:F1}/{3:F1} MB) - {4:F1} MB/s - ETA: {5}   ",
                            bar, percent, mbRead, totalMb, speedMb, etaStr);

                        lastTime = elapsed;
                        lastBytes = totalRead;
                    }
                }
            }

            Console.WriteLine();
            Console.WriteLine();
            Console.WriteLine(string.Format("  [OK] Transferencia concluida em {0:F1}s! ({1:F1} MB baixados)", 
                sw.ElapsedMilliseconds / 1000.0, totalBytes / (1024.0 * 1024.0)));
        }

        if (File.Exists(tempPath)) {
            FileInfo fi = new FileInfo(tempPath);
            if (fi.Length >= minExpectedBytes) {
                if (File.Exists(destinationPath)) {
                    try { File.Delete(destinationPath); } catch {}
                }
                File.Move(tempPath, destinationPath);
                return true;
            }
        }
        return false;
    }
}
"@

if (-not ([System.Management.Automation.PSTypeName]'DockerAssetDownloader').Type) {
    Add-Type -TypeDefinition $csCode
}

# ------------------------------------------------------------------------------
# INTERFACE VISUAL
# ------------------------------------------------------------------------------
Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  WHATSAPP AI - DOWNLOAD DIRETO DE IMAGENS DOCKER VIA TERMINAL" -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Definir caminho de destino do arquivo
if ([string]::IsNullOrWhiteSpace($TargetFile)) {
    if (Test-Path "prod\dados") {
        $TargetFile = (Resolve-Path "prod\dados").Path + "\imagens_docker.tar"
    } elseif (Test-Path "dados") {
        $TargetFile = (Resolve-Path "dados").Path + "\imagens_docker.tar"
    } else {
        $TargetFile = (Get-Location).Path + "\imagens_docker.tar"
    }
}

# 2. Verificar se o arquivo já existe e está completo (815 MB aprox)
if ((Test-Path $TargetFile) -and (-not $ForceDownload)) {
    $existingSize = (Get-Item $TargetFile).Length
    $existingMb = [math]::Round($existingSize / (1024 * 1024), 1)
    if ($existingSize -gt 700000000) { # > 700 MB
        Write-Host "[!] O arquivo de imagens já existe e está completo ($existingMb MB):" -ForegroundColor Green
        Write-Host "    $TargetFile" -ForegroundColor Gray
        Write-Host ""
        $rebaixar = Read-Host "Deseja baixar novamente? (S/N) [Padrão: N]"
        if ($rebaixar -notmatch "^[sSyY]") {
            Write-Host "[OK] Mantendo arquivo local existente." -ForegroundColor Green
            if ($AutoLoad) {
                Write-Host ""
                Write-Host "[-] Carregando imagens no Docker..." -ForegroundColor Cyan
                docker load -i $TargetFile
            }
            exit 0
        }
    }
}

# 3. Tentar acesso público direto ao repositório; usar token apenas se necessário
$githubToken = $Token
$tokenValid = $false

$repoName = "LFS-TECH/AiWhatsapp"
$releaseTag = "v1.1.0"
$assetName = "imagens_docker.tar"
$s3Url = $null

if ([string]::IsNullOrWhiteSpace($githubToken)) {
    Write-Host "[-] Verificando acesso público ao repositório $repoName..." -NoNewline
    try {
        $publicReleaseUrl = "https://api.github.com/repos/$repoName/releases/tags/$releaseTag"
        $pubReq = [System.Net.HttpWebRequest]::Create($publicReleaseUrl)
        $pubReq.UserAgent = "WhatsAppAI-Downloader/1.0"
        $pubReq.Accept = "application/vnd.github.v3+json"
        $pubResp = $pubReq.GetResponse()
        $pubResp.Close()
        $s3Url = [DockerAssetDownloader]::ResolveAssetS3Url($repoName, $releaseTag, $assetName, $null)
        if (-not [string]::IsNullOrWhiteSpace($s3Url)) {
            Write-Host " [REPOSITÓRIO PÚBLICO OK!]" -ForegroundColor Green
            $tokenValid = $true
        }
    } catch {
        Write-Host " [REQUER AUTENTICAÇÃO]" -ForegroundColor Yellow
    }
}

while (-not $tokenValid) {
    if ([string]::IsNullOrWhiteSpace($githubToken)) {
        Write-Host "[-] Buscando credenciais do GitHub no sistema..." -NoNewline
        $githubToken = [DockerAssetDownloader]::AutoDetectToken()
        
        if (-not [string]::IsNullOrWhiteSpace($githubToken)) {
            Write-Host " [ENCONTRADO]" -ForegroundColor Green
            Write-Host "    (Credencial encontrada no Windows Credential Manager)" -ForegroundColor Gray
        } else {
            Write-Host " [NÃO LOCALIZADO]" -ForegroundColor Yellow
        }
    }
    
    if ([string]::IsNullOrWhiteSpace($githubToken)) {
        if ($AutoLoad) {
            Write-Host "[ERRO] Repositório privado ou inacessível sem token no modo automático." -ForegroundColor Red
            exit 1
        }
        Write-Host ""
        Write-Host "Como o repositório '$repoName' requer autenticação, informe seu Token do GitHub (ghp_...)." -ForegroundColor White
        Write-Host "Dica: Gere em https://github.com/settings/tokens/new (Classic com escopo 'repo')" -ForegroundColor Gray
        Write-Host ""
        
        while ([string]::IsNullOrWhiteSpace($githubToken)) {
            $inputToken = Read-Host "Digite ou cole seu Token do GitHub"
            if (-not [string]::IsNullOrWhiteSpace($inputToken)) {
                $githubToken = $inputToken.Trim()
            }
        }
    }
    
    # 4. Validar o Token conectando ao GitHub Release v1.1.0
    Write-Host ""
    Write-Host "[-] Testando autenticação no GitHub..." -NoNewline
    
    try {
        $s3Url = [DockerAssetDownloader]::ResolveAssetS3Url($repoName, $releaseTag, $assetName, $githubToken)
        if (-not [string]::IsNullOrWhiteSpace($s3Url)) {
            Write-Host " [ACESSO AUTORIZADO!]" -ForegroundColor Green
            $tokenValid = $true
            
            # Salvar o token válido se ainda não estiver salvo
            [DockerAssetDownloader]::SaveTokenToCredManager($githubToken) | Out-Null
        } else {
            throw [System.Exception]::new("Não foi possível resolver o pacote de imagens.")
        }
    } catch {
        Write-Host " [FALHA NA AUTENTICAÇÃO]" -ForegroundColor Red
        Write-Host "[ERRO] Este token não possui permissão para acessar o repositório $repoName!" -ForegroundColor Red
        Write-Host "Dica: Use um token Classic (começa com ghp_...) com a caixinha 'repo' marcada." -ForegroundColor Yellow
        
        # Limpar credenciais inválidas salvas no Windows para não travar nos próximos runs
        [DockerAssetDownloader]::ClearSavedTokens()
        Write-Host "[OK] Credencial inválida removida do computador." -ForegroundColor Gray
        Write-Host ""
        
        if ($AutoLoad) { exit 1 }
        $githubToken = $null
    }
}

# 5. Realizar Download com Barra de Progresso
Write-Host ""
Write-Host "[-] Iniciando download direto para:" -ForegroundColor Cyan
Write-Host "    $TargetFile" -ForegroundColor Gray
Write-Host ""

$sucesso = $false
try {
    $sucesso = [DockerAssetDownloader]::DownloadStream($s3Url, $TargetFile, 700000000)
} catch {
    Write-Host ""
    Write-Host "[ERRO DURANTE O DOWNLOAD] $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

if (-not $sucesso -or -not (Test-Path $TargetFile)) {
    Write-Host "[ERRO] O download falhou ou o arquivo está incompleto." -ForegroundColor Red
    exit 1
}

Write-Host "=====================================================================" -ForegroundColor Green
Write-Host "  PACOTE DE IMAGENS BAIXADO COM SUCESSO!" -ForegroundColor Green
Write-Host "=====================================================================" -ForegroundColor Green
Write-Host "Arquivo salvo em: $TargetFile" -ForegroundColor White
$finalSizeMb = [math]::Round((Get-Item $TargetFile).Length / (1024 * 1024), 1)
Write-Host "Tamanho total:    $finalSizeMb MB" -ForegroundColor White
Write-Host ""

# 6. Carregar no Docker
$fazerDockerLoad = $AutoLoad
if (-not $fazerDockerLoad) {
    $dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
    if ($dockerCmd) {
        $respostaLoad = Read-Host "Deseja carregar as imagens no Docker agora? (S/N) [Padrão: S]"
        if ([string]::IsNullOrWhiteSpace($respostaLoad) -or $respostaLoad -match "^[sSyY]") {
            $fazerDockerLoad = $true
        }
    }
}

if ($fazerDockerLoad) {
    Write-Host ""
    Write-Host "[-] Carregando imagens no Docker (Aguarde 1 a 2 minutos)..." -ForegroundColor Cyan
    docker load -i $TargetFile
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host " [OK] Imagens Docker carregadas e prontas para uso!" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "[AVISO] Falha ao executar docker load. Verifique se o Docker Desktop está rodando." -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "Procedimento finalizado com sucesso." -ForegroundColor Green
