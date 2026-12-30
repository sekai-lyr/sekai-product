@echo off
cd /d "%~dp0"
if "%SEKAI_DB_PASSWORD%"=="" (
    echo [warn] SEKAI_DB_PASSWORD is not set. Set it before starting, e.g.:
    echo        set SEKAI_DB_PASSWORD=your-password
)
start /b "sekai-dataobject" "F:\Sekai_Development_Tools\apache-maven-3.9.11\bin\mvn.cmd" spring-boot:run > "C:\Users\ADMINI~1\AppData\Local\Temp\opencode\sekai-dataobject-app.log" 2>&1
