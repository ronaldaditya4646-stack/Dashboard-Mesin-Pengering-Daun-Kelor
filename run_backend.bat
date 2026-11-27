@echo off
title Backend Server ESP32 IoT Pengering Kelor
color 0A
echo ========================================================
echo  MENJALANKAN BACKEND PYTHON FLASK & EXCEL EXPORTER
echo  ESP32 IoT Dashboard - Pengering Daun Kelor
echo ========================================================
echo.
cd /d "%~dp0esp32-dashboard"
python app.py
pause

