@echo off
chcp 65001 >nul
setlocal
title Shihui Local
where py.exe >nul 2>nul
if errorlevel 1 goto try_python
py.exe -3 "%~dp0local_app.py"
if not errorlevel 1 goto end

:try_python
where python.exe >nul 2>nul
if errorlevel 1 goto try_wsl
python.exe "%~dp0local_app.py"
if not errorlevel 1 goto end

:try_wsl
where wsl.exe >nul 2>nul
if errorlevel 1 goto offline
wsl.exe -d Ubuntu -- python3 /home/king/projects/personal-retrieval-demo/local_app.py
if not errorlevel 1 goto end

:offline
echo Opening the offline edition in your default browser...
start "" "%~dp0拾回.html"

:end
endlocal
