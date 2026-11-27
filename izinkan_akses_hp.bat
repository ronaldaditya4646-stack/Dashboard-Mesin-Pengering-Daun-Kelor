@echo off
:: Batch script untuk membuka port 5000 di Windows Firewall agar bisa diakses HP
title Buka Port 5000 Windows Firewall untuk Akses HP
color 0A
echo ============================================================
echo   MENGIZINKAN AKSES PORT 5000 DI WINDOWS DEFENDER FIREWALL
echo ============================================================
echo.

:: Cek Administrator privilege
net session >nul 2>&1
if %errorLevel% == 0 (
    goto :run_firewall
) else (
    echo [INFO] Meminta izin Administrator...
    powershell -Command "Start-Process '%~f0' -Verb RunAs"
    exit /b
)

:run_firewall
echo Menambahkan aturan Firewall untuk Port 5000 (Flask Dashboard)...
netsh advfirewall firewall delete rule name="Flask Dashboard Port 5000" >nul 2>&1
netsh advfirewall firewall add rule name="Flask Dashboard Port 5000" dir=in action=allow protocol=TCP localport=5000 >nul 2>&1

echo.
echo ============================================================
echo  BERHASIL! Port 5000 sekarang sudah dibuka di Firewall.
echo ============================================================
echo.
echo Alamat IP Komputer Anda saat ini:
powershell -Command "$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -like '*Wi-Fi*' -or $_.InterfaceAlias -like '*Wireless*' -or $_.InterfaceAlias -like '*WLAN*' -or $_.IPAddress -like '192.168.*' }).IPAddress | Select-Object -First 1; Write-Host '>> Buka di Browser HP: http://' $ip ':5000' -ForegroundColor Green"
echo.
echo Pastikan HP Anda terhubung ke Wi-Fi / Hotspot yang sama dengan Laptop.
echo ============================================================
echo.
pause
