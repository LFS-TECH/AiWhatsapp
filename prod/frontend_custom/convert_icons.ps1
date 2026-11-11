Add-Type -AssemblyName System.Drawing

$baseDir = "C:\Users\SRV-APP-IA\Documents\Whatsapp AI\migracao\frontend_custom\public"
$srcPath = Join-Path $baseDir "icon.jpg"
$pngPath = Join-Path $baseDir "icon.png"
$icoPath = Join-Path $baseDir "favicon.ico"

$img = [System.Drawing.Image]::FromFile($srcPath)
$img.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)

$sizes = @(16, 32, 48, 64)
foreach ($s in $sizes) {
    $resizedPng = Join-Path $baseDir "icon-${s}.png"
    $bmp = New-Object System.Drawing.Bitmap($s, $s)
    $graph = [System.Drawing.Graphics]::FromImage($bmp)
    $graph.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graph.DrawImage($img, 0, 0, $s, $s)
    $bmp.Save($resizedPng, [System.Drawing.Imaging.ImageFormat]::Png)
    $graph.Dispose()
    $bmp.Dispose()
}

$bmp64 = New-Object System.Drawing.Bitmap(64, 64)
$g64 = [System.Drawing.Graphics]::FromImage($bmp64)
$g64.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g64.DrawImage($img, 0, 0, 64, 64)
$hIcon = $bmp64.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($hIcon)
$fs = New-Object System.IO.FileStream($icoPath, [System.IO.FileMode]::Create)
$icon.Save($fs)
$fs.Close()
$g64.Dispose()
$bmp64.Dispose()
$img.Dispose()

Write-Output "Image conversion complete!"
