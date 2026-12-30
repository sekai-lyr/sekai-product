@echo off
rem Start SekaiAI (anime / plant / travel agents share one process).
cd /d "%~dp0"
python "%~dp0tools\start_services.py"
pause
