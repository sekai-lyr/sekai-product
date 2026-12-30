# Containerized test database

Integration tests in this project expect MySQL with the `sekai_friend` schema and QA
accounts `3` and `31`. This folder provides a disposable MySQL 8.4 container so the
suite can be reproduced without touching a local database.

## Run

```powershell
pwsh tools/test-db/run-tests.ps1
```

The script:

1. starts MySQL on `127.0.0.1:13306`;
2. loads `src/main/resources/db/migration/V1__baseline.sql` and `seed.sql` on first boot;
3. exports `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` and `DB_MIGRATION_ENABLED`;
4. runs `mvn test`;
5. removes the container and its volume.

Flyway runs against the container on application startup (baseline version 0, then
`V1`/`V2`). The baseline script is idempotent, so reusing a non-empty database is safe.

## Manual use

```powershell
docker compose -f tools/test-db/docker-compose.yml up -d --wait
$env:DB_URL="jdbc:mysql://127.0.0.1:13306/sekai_friend?serverTimezone=Asia/Shanghai&useUnicode=true&characterEncoding=utf-8&useSSL=false&allowPublicKeyRetrieval=true"
$env:DB_USERNAME="sekai"
$env:DB_PASSWORD="sekai_test"
mvn test
docker compose -f tools/test-db/docker-compose.yml down -v
```

The container is intentionally bound to `127.0.0.1:13306` and uses throwaway
credentials. Never reuse these values for a real deployment.
