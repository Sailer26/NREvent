@echo off
rem Installazione / aggiornamento di NR Event Solutions. Uso: install.cmd [install^|update^|admin^|backup]
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" %*
pause
