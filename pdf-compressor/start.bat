@echo off
chcp 65001 > nul
title PDF Toolkit v2.0
cd /d "%~dp0"
echo Starting PDF Toolkit...
echo.
powershell.exe -ExecutionPolicy Bypass -NoProfile -File "%~dp0pdf-toolkit.ps1"
if errorlevel 1 (
    echo.
    echo Error occurred, please check the error message.
    echo.
    pause
)