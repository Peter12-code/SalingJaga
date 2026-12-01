@echo off
title SalingJaga - Disaster Command Platform
color 0A
echo.
echo  ============================================================
echo    SALINGJAGA - PLATFORM TANGGAP MUSIBAH ^& KOMANDO BENCANA
echo    Frontend: http://localhost:5173  ^|  Backend: Port 3001
echo  ============================================================
echo.

cd /d "%~dp0"

:: 1. Cek Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo  [ERROR] Node.js tidak ditemukan di PATH!
    echo  Download dan install dari https://nodejs.org
    pause
    exit /b 1
)

:: 2. Jalankan Backend (Port 3001) di jendela terpisah
echo  [1/3] Menjalankan Backend API (Port 3001)...
start "SalingJaga Backend (Port 3001)" cmd /k "cd /d ""%~dp0backend"" && if not exist ""node_modules"" (call npm install) && title SalingJaga Backend (Port 3001) && node server.js"

:: 3. Tunggu sejenak agar backend siap
timeout /t 2 /nobreak >nul

:: 4. Buka browser otomatis
echo  [2/3] Membuka Browser di http://localhost:5173 ...
start "" "http://localhost:5173"

:: 5. Jalankan Frontend (Port 5173) di jendela ini
echo  [3/3] Menjalankan Frontend Web (Port 5173)...
echo  ============================================================
echo  Aplikasi sedang berjalan! Tekan Ctrl+C untuk berhenti.
echo  ============================================================
echo.

if not exist "node_modules" (
    echo  [INFO] Menginstall dependensi frontend...
    call npm install
)

call npm run dev
pause

