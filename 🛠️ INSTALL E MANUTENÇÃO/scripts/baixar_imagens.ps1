# ==============================================================================
# WHATSAPP AI - DOWNLOADER AUTOMATIZADO DE IMAGENS DOCKER VIA GITHUB PÚBLICO
# ==============================================================================
# Baixa imagens_docker.tar diretamente do GitHub Releases público oficial
# com barra de progresso em tempo real, JSON de status opcional e docker load.
# ==============================================================================
param(
    [string]$TargetFile = "",
    [string]$ProgressFile = "",
    [switch]$AutoLoad,
    [switch]$ForceDownload
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "Download de Imagens Docker - WhatsApp AI"

[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12 -bor [System.Net.SecurityProtocolType]::Tls13

function Write-DownloadProgress {
    param(
        [int]$Percent = 0,
        [string]$Stage = "",
        [double]$MbRead = 0,
        [double]$TotalMb = 0,
        [double]$SpeedMb = 0,
        [bool]$Done = $false,
        [string]$Error = $null
    )
    if ([string]::IsNullOrWhiteSpace($ProgressFile)) { return }
    try {
        $dir = Split-Path -Path $ProgressFile -Parent
        if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
        $obj = @{
            percent = $Percent
            stage = $Stage
            mb_read = [math]::Round($MbRead, 1)
            total_mb = [math]::Round($TotalMb, 1)
            speed_mb = [math]::Round($SpeedMb, 1)
            done = $Done
            error = $Error
        } | ConvertTo-Json -Compress
        [System.IO.File]::WriteAllText($ProgressFile, $obj, (New-Object System.Text.UTF8Encoding($false)))
    } catch {}
}

$csCode = @"
using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Net;
using System.Text;

public class DockerAssetDownloader {
    private static string EscapeJson(string s) {
        if (string.IsNullOrEmpty(s)) return "";
        return s.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", " ").Replace("\n", " ");
    }

    private static void WriteProgressJson(string progressPath, int percent, string stage, double mbRead, double totalMb, double speedMb, bool done, string error) {
        if (string.IsNullOrEmpty(progressPath)) return;
        try {
            string json = string.Format(
                CultureInfo.InvariantCulture,
                "{{\"percent\":{0},\"stage\":\"{1}\",\"mb_read\":{2:F1},\"total_mb\":{3:F1},\"speed_mb\":{4:F1},\"done\":{5},\"error\":{6}}}",
                percent,
                EscapeJson(stage),
                mbRead,
                totalMb,
                speedMb,
                done ? "true" : "false",
                string.IsNullOrEmpty(error) ? "null" : ("\"" + EscapeJson(error) + "\"")
            );
            File.WriteAllText(progressPath, json, new UTF8Encoding(false));
        } catch {}
    }

    public static string ResolvePublicAssetUrl(string repo, string tag, string assetName) {
        string[] endpoints = new string[] {
            "https://api.github.com/repos/" + repo + "/releases/tags/" + tag,
            "https://api.github.com/repos/" + repo + "/releases/latest"
        };

        int lastHttpStatus = 0;
        foreach (string releaseUrl in endpoints) {
            try {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(releaseUrl);
                req.UserAgent = "WhatsAppAI-Downloader/1.0";
                req.Accept = "application/vnd.github.v3+json";
                req.Timeout = 15000;

                string json = "";
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                using (StreamReader reader = new StreamReader(resp.GetResponseStream(), Encoding.UTF8)) {
                    json = reader.ReadToEnd();
                }

                string searchStr = "\"name\":\"" + assetName + "\"";
                int idxName = json.IndexOf(searchStr, StringComparison.OrdinalIgnoreCase);
                if (idxName >= 0) {
                    int idxDownload = json.IndexOf("\"browser_download_url\":\"", idxName, StringComparison.OrdinalIgnoreCase);
                    if (idxDownload >= 0) {
                        int valStart = idxDownload + 24;
                        int valEnd = json.IndexOf("\"", valStart);
                        if (valEnd > valStart) {
                            return json.Substring(valStart, valEnd - valStart);
                        }
                    }
                }
            } catch (WebException wex) {
                HttpWebResponse resp = (HttpWebResponse)wex.Response;
                if (resp != null) lastHttpStatus = (int)resp.StatusCode;
            } catch {}
        }

        if (lastHttpStatus == 404 || lastHttpStatus == 401 || lastHttpStatus == 403) {
            throw new Exception("REPOSITORIO_PRIVADO_OU_SEM_RELEASE_HTTP_" + lastHttpStatus);
        }

        return "https://github.com/" + repo + "/releases/download/" + tag + "/" + assetName;
    }

    public static bool DownloadStream(string downloadUrl, string destinationPath, string progressPath, long minExpectedBytes = 100000000) {
        HttpWebRequest req = (HttpWebRequest)WebRequest.Create(downloadUrl);
        req.UserAgent = "WhatsAppAI-Downloader/1.0";
        req.AllowAutoRedirect = true;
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
            double totalMb = totalBytes > 0 ? totalBytes / (1024.0 * 1024.0) : 0;

            Console.WriteLine(string.Format("  Pacote: {0} ({1:F1} MB)", Path.GetFileName(destinationPath), totalMb));
            Console.WriteLine("  Conexao estabelecida com o repositorio publico do GitHub.");
            Console.WriteLine();

            WriteProgressJson(progressPath, 5, "Baixando imagens_docker.tar do GitHub público...", 0, totalMb, 0, false, null);

            Stopwatch sw = Stopwatch.StartNew();
            long lastBytes = 0;
            long lastTime = 0;
            double speedMb = 0;

            using (Stream remote = resp.GetResponseStream())
            using (FileStream fs = new FileStream(tempPath, FileMode.Create, FileAccess.Write, FileShare.None, 1024 * 1024)) {
                byte[] buffer = new byte[1024 * 512];
                long totalRead = 0;
                int bytesRead;

                while ((bytesRead = remote.Read(buffer, 0, buffer.Length)) > 0) {
                    fs.Write(buffer, 0, bytesRead);
                    totalRead += bytesRead;

                    long elapsed = sw.ElapsedMilliseconds;
                    if (elapsed - lastTime >= 400) {
                        long deltaBytes = totalRead - lastBytes;
                        double deltaSec = (elapsed - lastTime) / 1000.0;
                        if (deltaSec > 0) {
                            speedMb = (deltaBytes / (1024.0 * 1024.0)) / deltaSec;
                        }

                        double percent = totalBytes > 0 ? (totalRead * 100.0) / totalBytes : 0;
                        double mbRead = totalRead / (1024.0 * 1024.0);
                        int uiPercent = Math.Min(85, Math.Max(5, (int)Math.Round(percent * 0.85)));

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

                        WriteProgressJson(progressPath, uiPercent, string.Format(CultureInfo.InvariantCulture, "Baixando pacote do GitHub... {0:F1} MB / {1:F1} MB", mbRead, totalMb), mbRead, totalMb, speedMb, false, null);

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

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  WHATSAPP AI - DOWNLOAD DIRETO DE IMAGENS DOCKER (GITHUB PÚBLICO)" -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""

Write-DownloadProgress -Percent 2 -Stage "Preparando destino local do pacote..."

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

# 2. Verificar se o arquivo já existe e está completo (> 700 MB)
if ((Test-Path $TargetFile) -and (-not $ForceDownload)) {
    $existingSize = (Get-Item $TargetFile).Length
    $existingMb = [math]::Round($existingSize / (1024 * 1024), 1)
    if ($existingSize -gt 700000000) {
        Write-Host "[!] O arquivo de imagens já existe e está completo ($existingMb MB):" -ForegroundColor Green
        Write-Host "    $TargetFile" -ForegroundColor Gray
        $rebaixar = if ($AutoLoad) { "N" } else { Read-Host "Deseja baixar novamente? (S/N) [Padrão: N]" }
        if ($rebaixar -notmatch "^[sSyY]") {
            Write-Host "[OK] Mantendo arquivo local existente." -ForegroundColor Green
            if ($AutoLoad) {
                Write-DownloadProgress -Percent 88 -Stage "Carregando imagens no Docker (docker load)..." -MbRead $existingMb -TotalMb $existingMb
                Write-Host "[-] Carregando imagens no Docker..." -ForegroundColor Cyan
                docker load -i $TargetFile
                if ($LASTEXITCODE -ne 0) {
                    Write-DownloadProgress -Percent 88 -Stage "Falha ao carregar no Docker" -Error "Falha ao executar docker load. Verifique se o Docker Desktop está aberto."
                    exit 1
                }
            }
            Write-DownloadProgress -Percent 100 -Stage "Imagens carregadas e prontas no Docker!" -MbRead $existingMb -TotalMb $existingMb -Done $true
            exit 0
        }
    }
}

# 3. Resolver URL direta na Release pública oficial (sem necessidade de Token privado)
$repoName = "LFS-TECH/AiWhatsapp"
$releaseTag = "v1.1.0"
$assetName = "imagens_docker.tar"

Write-DownloadProgress -Percent 4 -Stage "Conectando ao repositório público $repoName..."
Write-Host "[-] Verificando release pública em https://github.com/$repoName..." -NoNewline
try {
    $downloadUrl = [DockerAssetDownloader]::ResolvePublicAssetUrl($repoName, $releaseTag, $assetName)
    Write-Host " [OK]" -ForegroundColor Green
} catch {
    Write-Host " [FALHA]" -ForegroundColor Red
    $errTxt = "Não foi possível localizar o pacote público '$assetName' em https://github.com/$repoName ($($_.Exception.Message)). Verifique se o repositório está configurado como Público no GitHub e possui a release '$releaseTag', ou copie o arquivo manualmente para a pasta 'dados\'."
    Write-Host "[ERRO] $errTxt" -ForegroundColor Red
    Write-DownloadProgress -Percent 4 -Stage "Erro ao acessar GitHub" -Error $errTxt
    exit 1
}

# 4. Realizar Download com Barra de Progresso
Write-Host ""
Write-Host "[-] Iniciando download direto para:" -ForegroundColor Cyan
Write-Host "    $TargetFile" -ForegroundColor Gray
Write-Host ""

$sucesso = $false
try {
    $sucesso = [DockerAssetDownloader]::DownloadStream($downloadUrl, $TargetFile, $ProgressFile, 700000000)
} catch {
    Write-Host ""
    $errMsg = "Erro durante o download de ${repoName}: $($_.Exception.Message)"
    Write-Host "[ERRO DURANTE O DOWNLOAD] $errMsg" -ForegroundColor Red
    Write-DownloadProgress -Percent 10 -Stage "Falha no download" -Error $errMsg
    exit 1
}

if (-not $sucesso -or -not (Test-Path $TargetFile)) {
    $errMsg = "O download falhou ou o arquivo ficou incompleto em '$TargetFile'."
    Write-Host "[ERRO] $errMsg" -ForegroundColor Red
    Write-DownloadProgress -Percent 85 -Stage "Arquivo incompleto" -Error $errMsg
    exit 1
}

Write-Host "=====================================================================" -ForegroundColor Green
Write-Host "  PACOTE DE IMAGENS BAIXADO COM SUCESSO!" -ForegroundColor Green
Write-Host "=====================================================================" -ForegroundColor Green
Write-Host "Arquivo salvo em: $TargetFile" -ForegroundColor White
$finalSizeMb = [math]::Round((Get-Item $TargetFile).Length / (1024 * 1024), 1)
Write-Host "Tamanho total:    $finalSizeMb MB" -ForegroundColor White
Write-Host ""

# 5. Carregar no Docker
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
    Write-DownloadProgress -Percent 90 -Stage "Importando imagens no Docker (Aguarde 1 a 2 minutos)..." -MbRead $finalSizeMb -TotalMb $finalSizeMb
    Write-Host ""
    Write-Host "[-] Carregando imagens no Docker (Aguarde 1 a 2 minutos)..." -ForegroundColor Cyan
    docker load -i $TargetFile
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host " [OK] Imagens Docker carregadas e prontas para uso!" -ForegroundColor Green
        Write-DownloadProgress -Percent 100 -Stage "Download e importação no Docker concluídos!" -MbRead $finalSizeMb -TotalMb $finalSizeMb -Done $true
    } else {
        Write-Host ""
        Write-Host "[AVISO] Falha ao executar docker load. Verifique se o Docker Desktop está rodando." -ForegroundColor Yellow
        Write-DownloadProgress -Percent 90 -Stage "Erro ao importar no Docker" -MbRead $finalSizeMb -TotalMb $finalSizeMb -Error "Arquivo baixado em '$TargetFile', mas o 'docker load' falhou. Verifique se o Docker Desktop está aberto."
        exit 1
    }
} else {
    Write-DownloadProgress -Percent 100 -Stage "Pacote baixado com sucesso!" -MbRead $finalSizeMb -TotalMb $finalSizeMb -Done $true
}

Write-Host ""
Write-Host "Procedimento finalizado com sucesso." -ForegroundColor Green
