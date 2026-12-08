@echo off
title CPE 56 Local Judge Workbench
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0.."
where python >nul 2>nul
if not errorlevel 1 (
    python "%~dp0local_judge.py" %*
    goto :done
)
where py >nul 2>nul
if not errorlevel 1 (
    py -3 "%~dp0local_judge.py" %*
    goto :done
)
echo [ERROR] Python 3 not found. Please install Python 3 first.
pause
exit /b 1

:done
if errorlevel 1 (
    echo.
    echo [ERROR] Failed to start local_judge.py.
    pause
)
