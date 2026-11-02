@echo off
rem Apaga el backend y el frontend que abrio iniciar.bat
chcp 65001 >nul
echo Deteniendo SGI...
taskkill /fi "WINDOWTITLE eq SGI Backend*" /t /f >nul 2>nul
taskkill /fi "WINDOWTITLE eq SGI Frontend*" /t /f >nul 2>nul
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":8080 .*LISTENING" /c:":8080 .*ESCUCHANDO"') do taskkill /pid %%p /t /f >nul 2>nul
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":5173 .*LISTENING" /c:":5173 .*ESCUCHANDO"') do taskkill /pid %%p /t /f >nul 2>nul
echo Listo: puertos 8080 y 5173 liberados.
timeout /t 3 >nul
