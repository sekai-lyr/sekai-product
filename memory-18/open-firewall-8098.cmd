@echo off
chcp 65001 >nul
echo Opening Windows Firewall TCP 8098 inbound rule for Sekai Watch...
netsh advfirewall firewall delete rule name="SekaiWatch-8098-Inbound" >nul 2>&1
netsh advfirewall firewall add rule name="SekaiWatch-8098-Inbound" dir=in action=allow protocol=TCP localport=8098 profile=any
if %errorlevel% equ 0 (
    echo [OK] Port 8098 is now allowed in Windows Firewall!
) else (
    echo [FAILED] Please right-click this file and choose "Run as administrator".
)
pause
