param(
    [switch]$Compress,
    [switch]$Clean
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$static = Join-Path $root "src/main/resources/static"

function Add-Gzip([System.IO.FileInfo]$file) {
    $target = "$($file.FullName).gz"
    if (Test-Path -LiteralPath $target) { return }
    $input = [System.IO.File]::OpenRead($file.FullName)
    try {
        $output = [System.IO.File]::Create($target)
        try {
            $gzip = [System.IO.Compression.GZipStream]::new(
                $output, [System.IO.Compression.CompressionLevel]::Optimal, $true)
            try { $input.CopyTo($gzip) } finally { $gzip.Dispose() }
        } finally { $output.Dispose() }
    } finally { $input.Dispose() }
    $ratio = if ($file.Length -gt 0) { (Get-Item -LiteralPath $target).Length / $file.Length } else { 1 }
    Write-Host ("gzip {0} -> {1:P0}" -f $file.Name, $ratio)
}

function Remove-Gzip([System.IO.FileInfo]$file) {
    $target = "$($file.FullName).gz"
    if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Force }
}

$all = Get-ChildItem -LiteralPath $static -Recurse -File

$byTop = $all | Group-Object { $_.FullName.Substring($static.Length + 1).Split('\')[0] } |
    Sort-Object { ($_.Group | Measure-Object Length -Sum).Sum } -Descending

Write-Host "Static asset size by top-level folder:"
foreach ($group in $byTop) {
    $size = ($group.Group | Measure-Object Length -Sum).Sum
    Write-Host ("  {0,-12} {1,8:N2} MB  ({2} files)" -f $group.Name, ($size / 1MB), $group.Count)
}

$vendor = $all | Where-Object { $_.FullName -match '\\vendor\\' }
Write-Host ("`nvendor: {0:N2} MB" -f (($vendor | Measure-Object Length -Sum).Sum / 1MB))

$duplicates = $all | Where-Object { $_.Length -gt 10240 } |
    Get-FileHash -Algorithm SHA256 | Group-Object Hash | Where-Object { $_.Count -gt 1 }
$wasted = 0
foreach ($group in $duplicates) {
    $length = (Get-Item -LiteralPath $group.Group[0].Path).Length
    $wasted += $length * ($group.Count - 1)
}
Write-Host ("`nExact duplicate groups (>{0} KB): {1}, wasted: {2:N2} MB" -f 10, $duplicates.Count, ($wasted / 1MB))

$compressible = $all | Where-Object {
    $_.Extension -in ".js", ".css", ".json", ".svg", ".html", ".txt", ".webmanifest" -and
    $_.Length -gt 1024
}

if ($Clean) {
    $removed = 0
    foreach ($file in $compressible) {
        $gz = "$($file.FullName).gz"
        if (Test-Path -LiteralPath $gz) { Remove-Item -LiteralPath $gz -Force; $removed++ }
    }
    Write-Host "Removed $removed precompressed files."
} elseif ($Compress) {
    $before = ($compressible | Measure-Object Length -Sum).Sum
    foreach ($file in $compressible) { Add-Gzip $file }
    $after = 0
    foreach ($file in $compressible) {
        $gz = "$($file.FullName).gz"
        if (Test-Path -LiteralPath $gz) { $after += (Get-Item -LiteralPath $gz).Length }
    }
    Write-Host ("`nPrecompressed {0} files: {1:N2} MB -> {2:N2} MB" -f
        $compressible.Count, ($before / 1MB), ($after / 1MB))
    Write-Host "Serve *.gz with Nginx gzip_static on; do not send the .gz files to browsers directly."
} else {
    Write-Host "`nRun with -Compress to create .gz files for Nginx gzip_static, or -Clean to remove them."
}
