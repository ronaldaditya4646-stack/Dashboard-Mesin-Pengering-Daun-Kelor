"""
Wrapper launcher untuk menjalankan backend Flask dari root direktori
"""
import os
import sys

# Pindah working directory ke folder esp32-dashboard agar path static dan DB sesuai
dashboard_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "esp32-dashboard")
sys.path.insert(0, dashboard_dir)
os.chdir(dashboard_dir)

import app

if __name__ == "__main__":
    app.init_db()
    local_ip = app.get_local_ip()
    print("=" * 65)
    print(" Server Backend Python Dashboard Daun Kelor Berjalan!")
    print(f" Akses dari Komputer (PC/Laptop): http://127.0.0.1:5000")
    print(f" Akses dari HP / Mobile (Wi-Fi) : http://{local_ip}:5000")
    print("=" * 65)
    app.app.run(host="0.0.0.0", port=5000, debug=True)

