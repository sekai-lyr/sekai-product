$ErrorActionPreference = "Stop"

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$compose = Join-Path $PSScriptRoot "docker-compose.yml"

Write-Host "Starting disposable MySQL 8.4 test database on 127.0.0.1:13306..."
docker compose -f $compose up -d --wait

try {
    $env:DB_URL = "jdbc:mysql://127.0.0.1:13306/sekai_friend?serverTimezone=Asia/Shanghai&useUnicode=true&characterEncoding=utf-8&useSSL=false&allowPublicKeyRetrieval=true"
    $env:DB_USERNAME = "sekai"
    $env:DB_PASSWORD = "sekai_test"
    $env:DB_MIGRATION_ENABLED = "true"

    Write-Host "Running Maven tests against the containerized database..."
    mvn -f (Join-Path $root "pom.xml") test
    $exit = $LASTEXITCODE
}
finally {
    Write-Host "Stopping and removing the disposable database..."
    docker compose -f $compose down -v
}

exit $exit
