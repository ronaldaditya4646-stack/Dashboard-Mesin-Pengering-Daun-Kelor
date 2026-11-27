@echo off
title Ngrok Tunnel - ESP32 Dashboard
color 0B
echo ========================================================
echo   MEMBUKA NGROK TUNNEL UNTUK AKSES DARI HP (INTERNET)
echo ========================================================
echo.
echo Pastikan server Python (app.py) sudah berjalan!
echo.
echo Domain Tetap Anda: https://collar-dismount-trimness.ngrok-free.dev
echo.
powershell -Command "$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -like '*Wi-Fi*' -or $_.InterfaceAlias -like '*Wireless*' -or $_.IPAddress -like '192.168.*' }).IPAddress | Select-Object -First 1; Write-Host 'Alternatif Wi-Fi Lokal (Lebih Cepat Tanpa Kuota): http://' $ip ':5000' -ForegroundColor Yellow"
echo.
echo Menghubungkan port 5000 ke domain tetap Ngrok...
ngrok http --url=collar-dismount-trimness.ngrok-free.dev 5000
pause
