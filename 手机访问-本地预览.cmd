@echo off
chcp 65001 >nul
cd /d "%~dp0"
node phone.mjs --preview
if errorlevel 1 pause
