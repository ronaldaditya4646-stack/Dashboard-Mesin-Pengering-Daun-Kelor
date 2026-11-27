@echo off
title Start Dashboard + Akses HP (Wi-Fi / Ngrok)
color 0A
echo ========================================================
echo   MENJALANKAN DASHBOARD PYTHON + KONEKSI AKSES HP
echo ========================================================
echo.
echo 1. Memeriksa aturan Firewall Port 5000...
netsh advfirewall firewall add rule name="Flask Dashboard Port 5000" dir=in action=allow protocol=TCP localport=5000 >nul 2>&1

echo 2. Menjalankan Server Backend Python di jendela baru...
start "Backend Python Flask" cmd /k "cd /d \"%~dp0esp32-dashboard\" && python app.py"

timeout /t 2 /nobreak >nul

echo.
echo ========================================================
echo  PILIHAN 1: AKSES HP LEWAT WI-FI (Paling Cepat & Stabil)
echo ========================================================
powershell -Command "$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -like '*Wi-Fi*' -or $_.InterfaceAlias -like '*Wireless*' -or $_.IPAddress -like '192.168.*' }).IPAddress | Select-Object -First 1; Write-Host '>> Buka di Browser HP: http://' $ip ':5000' -ForegroundColor Cyan"
echo  (Pastikan HP dan Laptop terhubung ke Wi-Fi / Hotspot yang sama)
echo.
echo ========================================================
echo  PILIHAN 2: AKSES HP LEWAT NGROK (Internet Publik)
echo ========================================================
echo  Domain Tetap Anda: https://collar-dismount-trimness.ngrok-free.dev
echo  Membuka Ngrok Tunnel pada port 5000...
echo ========================================================
echo.
ngrok http --url=collar-dismount-trimness.ngrok-free.dev 5000
