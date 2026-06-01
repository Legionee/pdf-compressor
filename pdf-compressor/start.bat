@echo off
chcp 65001 > nul
title PDF Compressor
cd /d "%~dp0"
echo Starting PDF Compressor...
echo.
powershell.exe -ExecutionPolicy Bypass -NoProfile -File "%~dp0pdf-compressor.ps1"
if errorlevel 1 (
    echo.
    echo Error occurred, please check the error message.
    echo.
    pause
)