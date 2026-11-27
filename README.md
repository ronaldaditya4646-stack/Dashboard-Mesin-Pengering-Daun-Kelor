<div align="center">

# 🌿 Dashboard Mesin Pengering Daun Kelor

### Smart Monitoring berbasis IoT untuk proses pengeringan daun kelor (*Moringa oleifera*)

![ESP32](https://img.shields.io/badge/Hardware-ESP32-E7352C?style=for-the-badge&logo=espressif&logoColor=white)
![Python](https://img.shields.io/badge/Backend-Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![IoT](https://img.shields.io/badge/Type-IoT%20Monitoring-2E7D32?style=for-the-badge)
![ngrok](https://img.shields.io/badge/Remote%20Access-ngrok-1F1E37?style=for-the-badge&logo=ngrok&logoColor=white)
![Status](https://img.shields.io/badge/Status-Active-brightgreen?style=for-the-badge)

*Pantau kondisi mesin pengering kapan saja, di mana saja, langsung dari HP atau laptop.*

</div>

---

## 📖 Tentang Proyek

Daun kelor kaya akan nutrisi, tetapi kualitasnya sangat dipengaruhi oleh proses pengeringan. Suhu yang terlalu tinggi merusak kandungan gizi, sedangkan suhu yang terlalu rendah membuat pengeringan lambat dan rawan jamur.

**Dashboard Mesin Pengering Daun Kelor** adalah sistem *smart monitoring* yang menghubungkan mesin pengering dengan dashboard web. Mikrokontroler **ESP32** membaca kondisi mesin dan mengirimkannya ke backend, lalu data ditampilkan secara *real-time* sehingga proses pengeringan bisa dipantau tanpa harus berdiri di samping mesin.

## ✨ Fitur

<!-- SESUAIKAN: hapus / ubah fitur sesuai kondisi sebenarnya -->

- 📡 **Monitoring real-time** kondisi mesin pengering
- 🌡️ **Pembacaan sensor** (misalnya suhu & kelembapan) melalui ESP32
- 📊 **Dashboard web** yang bisa dibuka dari laptop maupun HP
- 📱 **Akses dari HP** lewat jaringan lokal (Wi-Fi yang sama)
- 🌍 **Akses dari mana saja** melalui tunnel ngrok
- ⚡ **Script `.bat` siap pakai** untuk menjalankan semuanya dengan sekali klik (Windows)

## 🏗️ Arsitektur Sistem

```
┌──────────────┐   Wi-Fi / HTTP   ┌────────────────┐   Browser   ┌──────────────┐
│    ESP32     │ ───────────────▶ │  Backend       │ ◀────────── │  Dashboard   │
│  + Sensor    │                  │  (app.py)      │             │  (Laptop/HP) │
└──────────────┘                  └───────┬────────┘             └──────────────┘
                                          │
                                          ▼
                                  ┌────────────────┐
                                  │  ngrok tunnel  │  → akses dari internet
                                  └────────────────┘
```

## 📁 Struktur Repositori

```
Dashboard-Mesin-Pengering-Daun-Kelor/
├── esp32-dashboard/          # Kode untuk ESP32 / sisi dashboard
├── app.py                    # Backend server
├── run_backend.bat           # Menjalankan backend
├── run_ngrok.bat             # Menjalankan tunnel ngrok
├── run_semua_plus_ngrok.bat  # Menjalankan backend + ngrok sekaligus
├── izinkan_akses_hp.bat      # Membuka akses agar HP bisa terhubung
└── .gitignore
```

## 🧰 Kebutuhan

| Komponen | Keterangan |
|---|---|
| Board | ESP32 (+ sensor yang digunakan) |
| Python | 3.8 atau lebih baru |
| Sistem operasi | Windows (untuk script `.bat`) |
| ngrok | Opsional, untuk akses dari luar jaringan lokal |
| Jaringan | ESP32 dan komputer di Wi-Fi yang sama |

<!-- SESUAIKAN: tambahkan daftar sensor & library (mis. DHT22, DS18B20, dll.) -->

## 🚀 Cara Menjalankan

### 1. Clone repositori

```bash
git clone https://github.com/ronaldaditya4646-stack/Dashboard-Mesin-Pengering-Daun-Kelor.git
cd Dashboard-Mesin-Pengering-Daun-Kelor
```

### 2. Install dependensi Python

```bash
pip install -r requirements.txt
```

<!-- SESUAIKAN: jika belum ada requirements.txt, sebutkan library yang dipakai app.py (mis. flask) -->

### 3. Jalankan backend

Klik dua kali **`run_backend.bat`**, atau jalankan manual:

```bash
python app.py
```

### 4. Upload program ke ESP32

Buka folder `esp32-dashboard/`, sesuaikan **SSID**, **password Wi-Fi**, dan **alamat IP backend**, lalu upload ke board ESP32 (Arduino IDE / PlatformIO).

### 5. Buka dashboard

Buka di browser: `http://localhost:5000`

<!-- SESUAIKAN: ganti port jika app.py memakai port lain -->

## 📱 Akses dari HP

**Satu jaringan Wi-Fi (lokal):**
1. Jalankan **`izinkan_akses_hp.bat`** (sebagai Administrator) agar firewall mengizinkan koneksi masuk.
2. Cek alamat IP komputer dengan `ipconfig`.
3. Di HP, buka `http://<IP-KOMPUTER>:5000`.

**Dari mana saja (via ngrok):**
1. Pasang [ngrok](https://ngrok.com/download) dan daftarkan *authtoken*.
2. Jalankan **`run_semua_plus_ngrok.bat`** untuk menyalakan backend sekaligus tunnel.
3. Buka URL `https://xxxx.ngrok-free.app` yang tampil di jendela ngrok.

> ⚠️ **Catatan keamanan:** URL ngrok bersifat publik. Jangan menyimpan password atau token di repositori, dan pertimbangkan menambahkan autentikasi pada dashboard.

## 🛠️ Teknologi

- **ESP32**: pembacaan sensor dan pengiriman data
- **Python**: backend server
- **HTML / CSS / JavaScript**: antarmuka dashboard
- **ngrok**: akses jarak jauh

## 🗺️ Rencana Pengembangan

- [ ] Grafik riwayat suhu & kelembapan
- [ ] Notifikasi saat suhu melewati batas aman
- [ ] Kontrol mesin (on/off, set suhu target) dari dashboard
- [ ] Penyimpanan data ke database
- [ ] Ekspor data ke CSV / Excel
- [ ] Login pengguna

## 🤝 Kontribusi

Saran dan *pull request* sangat diterima!

1. Fork repositori ini
2. Buat branch fitur: `git checkout -b fitur/nama-fitur`
3. Commit perubahan: `git commit -m "Tambah fitur ..."`
4. Push: `git push origin fitur/nama-fitur`
5. Buka Pull Request

## 📄 Lisensi

<!-- SESUAIKAN: pilih lisensi, mis. MIT -->
Belum ditentukan. Tambahkan file `LICENSE` jika ingin proyek ini digunakan secara terbuka.

## 👤 Pengembang

**ronaldaditya4646-stack**
GitHub: [@ronaldaditya4646-stack](https://github.com/ronaldaditya4646-stack)

---

<div align="center">

🌱 *Dibuat untuk membantu proses pengeringan daun kelor yang lebih cerdas dan efisien.*

</div>
