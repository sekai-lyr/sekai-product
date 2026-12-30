$ErrorActionPreference = "Stop"

$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$jdkHome = "F:\Sekai_Development_Tools\JDK-2"
$mysqlBin = "F:\Sekai_Development_Tools\MySQL\bin\mysqld.exe"
$redisExe = "F:\Sekai_Development_Tools\Redis\redis-server.exe"
$redisConf = "F:\Sekai_Development_Tools\Redis\redis.windows.conf"

function Test-LocalPort([int]$Port) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $ar = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
        return ($ar.AsyncWaitHandle.WaitOne(800, $false) -and $client.Connected)
    } catch {
        return $false
    } finally {
        $client.Close()
    }
}

if (-not (Test-LocalPort 3306)) {
    Write-Host "[1/3] Starting local MySQL (3306)..." -ForegroundColor Cyan
    Start-Process -FilePath $mysqlBin -ArgumentList "--basedir=F:\Sekai_Development_Tools\MySQL", "--datadir=F:\Sekai_Development_Tools\MySQL\data", "--port=3306" -WindowStyle Hidden
    for ($i = 0; $i -lt 20; $i++) {
        if (Test-LocalPort 3306) { break }
        Start-Sleep -Milliseconds 500
    }
}
if (Test-LocalPort 3306) {
    Write-Host "[OK] Local MySQL listening on 127.0.0.1:3306" -ForegroundColor Green
} else {
    Write-Error "Failed to start local MySQL on port 3306"
}

if (-not (Test-LocalPort 6379)) {
    Write-Host "[2/3] Starting local Redis (6379)..." -ForegroundColor Cyan
    Start-Process -FilePath $redisExe -ArgumentList $redisConf -WorkingDirectory (Split-Path -Parent $redisExe) -WindowStyle Hidden
    for ($i = 0; $i -lt 15; $i++) {
        if (Test-LocalPort 6379) { break }
        Start-Sleep -Milliseconds 300
    }
}
if (Test-LocalPort 6379) {
    Write-Host "[OK] Local Redis listening on 127.0.0.1:6379" -ForegroundColor Green
} else {
    Write-Error "Failed to start local Redis on port 6379"
}

Write-Host "[3/3] Starting Sekai Watch Monitor on http://localhost:8098 ..." -ForegroundColor Cyan
$env:JAVA_HOME = $jdkHome
$env:PATH = "$jdkHome\bin;$env:PATH"
Set-Location $projectDir

$jarPath = Join-Path $projectDir "target\sekai-monitor-1.0.0.jar"
if (-not (Test-Path $jarPath)) {
    mvn -DskipTests package
}
& "$jdkHome\bin\java.exe" -jar $jarPath
