@echo off
chcp 65001 >nul 2>&1
cd /d "%~dp0"
title Nightcord Duel Network - Spring Boot

echo ============================================
echo   Nightcord Duel Network
echo   Spring Boot Server
echo ============================================
echo.

if not exist ".env" (
    if exist ".env.example" (
        copy /y ".env.example" ".env" >nul
        echo 已生成 .env，请先填写 APP_DB_PASSWORD 和 APP_JWT_SECRET。
        echo 填写后重新运行本脚本。
        pause
        exit /b 1
    ) else (
        echo 缺少 .env 文件，请先根据 README 配置环境变量。
        pause
        exit /b 1
    )
)

rem 关闭占用 8091 端口的旧进程
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":8091" ^| findstr "LISTENING"') do (
    echo 关闭旧服务进程 PID %%P ...
    taskkill /PID %%P /F >nul 2>&1
)

where mvn >nul 2>&1
if %errorlevel% neq 0 (
    echo 未检测到 Maven，请先安装 Maven。
    pause
    exit /b 1
)

where java >nul 2>&1
if %errorlevel% neq 0 (
    echo 未检测到 Java，请先安装 JDK 21+。
    pause
    exit /b 1
)

echo.
echo 启动服务（开发模式，跳过测试）...
echo   游戏: http://127.0.0.1:8091
echo   登录: http://127.0.0.1:8091/login
echo   注册: http://127.0.0.1:8091/register
echo   API:  http://127.0.0.1:8091/api
echo   PvP:  ws://127.0.0.1:8091/ws/pvp
echo.
echo 按 Ctrl+C 停止服务。
echo.

call mvn -o -DskipTests spring-boot:run
pause
