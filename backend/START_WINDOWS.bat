@echo off
cd /d "%~dp0"
where adb >nul 2>&1
if errorlevel 1 set "PATH=%PATH%;%LOCALAPPDATA%\Android\Sdk\platform-tools"
adb reverse tcp:8765 tcp:8765
if errorlevel 1 (
 echo Connect one Android phone by USB, authorize debugging on your own computer and ensure Android SDK Platform Tools is installed.
 pause
 exit /b 1
)
where py >nul 2>&1
if errorlevel 1 (python server.py) else (py -3 server.py)
pause
