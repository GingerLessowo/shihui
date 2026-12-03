@echo off
chcp 65001 >nul
setlocal
set "SHIHUI_LAUNCHER=%~dp0启动拾回.bat"
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $shortcutPath=Join-Path ([Environment]::GetFolderPath('Desktop')) 'Shihui.lnk'; if(Test-Path -LiteralPath $shortcutPath){Write-Host 'Shortcut already exists; left unchanged.'; exit 0}; $shell=New-Object -ComObject WScript.Shell; $link=$shell.CreateShortcut($shortcutPath); $link.TargetPath=$env:SHIHUI_LAUNCHER; $link.WorkingDirectory=[IO.Path]::GetDirectoryName($env:SHIHUI_LAUNCHER); $link.Description='Shihui local app'; $link.Save(); Write-Host 'Desktop shortcut created: Shihui.'"
if errorlevel 1 echo Shortcut could not be created. Use the local launcher instead.
pause
endlocal
