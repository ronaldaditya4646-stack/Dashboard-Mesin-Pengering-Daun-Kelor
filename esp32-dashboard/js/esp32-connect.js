/**
 * ==============================================================================
 * SISTEM KOMUNIKASI MULTI-MODE ESP32 - DASHBOARD PENGERING DAUN KELOR
 * ==============================================================================
 * Mendukung 4 Jalur Komunikasi:
 * 1. Jaringan Wi-Fi (HTTP REST API / Direct ESP32 Web Server)
 * 2. Kabel Serial USB (Web Serial API - Komunikasi langsung via USB COM Port)
 * 3. Bluetooth Low Energy (Web Bluetooth API - Point-to-Point Wireless)
 * 4. Server Proxy / Ngrok Cloud Relay
 * Dilengkapi Terminal Serial Monitor & Deteksi IP Riil ESP32 Real-Time.
 * ==============================================================================
 */

// State Komunikasi Global
const esp32State = {
    realIp: '192.168.1.50',
    configuredIp: '192.168.1.50',
    port: 80,
    commMode: 'wifi', // 'wifi', 'serial', 'ble', 'proxy'
    baudrate: 115200,
    isOnline: false,
    lastSeen: null,
    rssi: '-65 dBm',
    mac: '24:0A:C4:8B:2F:10',
    serverIp: window.location.hostname || '127.0.0.1',
    serverPort: window.location.port || '5000',
    simulationEnabled: true,
    lastDataTime: 0,
    
    // Web Serial Object
    serialPort: null,
    serialReader: null,
    serialWriter: null,
    isSerialConnected: false,
    serialLineBuffer: '',

    // Web Bluetooth Object
    bleDevice: null,
    bleServer: null,
    bleCharacteristic: null,
    isBleConnected: false
};

// ==============================================================================
// 1. UTILITAS NOTIFIKASI & FEEDBACK
// ==============================================================================

function showToastNotification(title, message, type = 'info') {
    // Manfaatkan fungsi alert/toast bawaan index.html jika tersedia, atau buat floating toast
    if (typeof showAdminToast === 'function') {
        showAdminToast(title, message, type);
        return;
    }
    
    const toastId = 'esp32-floating-toast';
    let toast = document.getElementById(toastId);
    if (!toast) {
        toast = document.createElement('div');
        toast.id = toastId;
        toast.className = 'fixed bottom-5 right-5 z-[9999] max-w-sm p-4 rounded-2xl shadow-2xl transition-all duration-300 flex items-start gap-3 backdrop-blur-md border';
        document.body.appendChild(toast);
    }
    
    const colors = {
        success: 'bg-emerald-900/90 border-emerald-500/50 text-emerald-100',
        error: 'bg-rose-900/90 border-rose-500/50 text-rose-100',
        warning: 'bg-amber-900/90 border-amber-500/50 text-amber-100',
        info: 'bg-[#1a3634]/95 border-emerald-400/40 text-emerald-50'
    };
    
    const icons = {
        success: 'fa-circle-check text-emerald-400',
        error: 'fa-circle-exclamation text-rose-400',
        warning: 'fa-triangle-exclamation text-amber-400',
        info: 'fa-circle-info text-emerald-400'
    };

    toast.className = `fixed bottom-5 right-5 z-[9999] max-w-sm p-4 rounded-2xl shadow-2xl transition-all duration-300 flex items-start gap-3 backdrop-blur-md border ${colors[type] || colors.info}`;
    toast.innerHTML = `
        <i class="fa-solid ${icons[type] || icons.info} text-lg mt-0.5"></i>
        <div class="flex-1">
            <p class="font-bold text-xs uppercase tracking-wider">${title}</p>
            <p class="text-xs opacity-90 mt-0.5 leading-relaxed">${message}</p>
        </div>
    `;
    
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
    
    if (toast._timer) clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
    }, 4500);
}

// ==============================================================================
// 2. SINKRONISASI STATUS ESP32 DENGAN SERVER BACKEND
// ==============================================================================

async function fetchEsp32ServerStatus() {
    try {
        const res = await fetch('/api/esp32/status');
        if (!res.ok) return;
        const data = await res.json();
        
        if (data.status === 'success') {
            esp32State.realIp = data.real_ip || '192.168.1.50';
            esp32State.configuredIp = data.configured_ip || '192.168.1.50';
            esp32State.port = data.port || 80;
            esp32State.commMode = data.comm_mode || 'wifi';
            esp32State.baudrate = data.baudrate || 115200;
            esp32State.rssi = data.rssi || '-65 dBm';
            esp32State.mac = data.mac || '24:0A:C4:8B:2F:10';
            esp32State.lastSeen = data.last_seen;
            esp32State.serverIp = data.server_ip || esp32State.serverIp;
            esp32State.serverPort = data.server_port || 5000;
            const wasSimulationEnabled = esp32State.simulationEnabled;
            esp32State.simulationEnabled = (data.simulation_enabled !== false);
            updateSimulatorModeUI(esp32State.simulationEnabled);
            if (wasSimulationEnabled && !esp32State.simulationEnabled) {
                resetLiveSensorParameters();
            }
            
            // Evaluasi status online: jika ada koneksi Serial/BLE aktif, atau online di jaringan
            const isOnline = esp32State.isSerialConnected || esp32State.isBleConnected || data.is_online;
            esp32State.isOnline = isOnline;

            // Update UI Seluruh Dashboard
            updateGlobalConnectionUI();
        }
    } catch (err) {
        // Backend offline / mode standalone file://
    }
}

// Simpan preferensi konfigurasi ke database SQLite via Backend
async function saveEsp32ConfigToServer(updates = {}) {
    try {
        const payload = {
            configured_ip: updates.configured_ip || esp32State.configuredIp,
            port: updates.port || esp32State.port,
            comm_mode: updates.comm_mode || esp32State.commMode,
            baudrate: updates.baudrate || esp32State.baudrate,
            simulation_enabled: updates.simulation_enabled !== undefined ? updates.simulation_enabled : esp32State.simulationEnabled
        };

        const res = await fetch('/api/esp32/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        if (res.ok) {
            showToastNotification('Pengaturan Disimpan', 'Konfigurasi komunikasi ESP32 berhasil diperbarui di database.', 'success');
            fetchEsp32ServerStatus();
        }
    } catch (err) {
        showToastNotification('Tersimpan Lokal', 'Pengaturan diterapkan pada memori browser.', 'info');
    }
}

// ==============================================================================
// 3. PING TEST JARINGAN WI-FI ESP32
// ==============================================================================

async function pingEsp32Target() {
    const ipInput = document.getElementById('cfg-wifi-ip');
    const portInput = document.getElementById('cfg-wifi-port');
    const targetIp = (ipInput ? ipInput.value.trim() : esp32State.configuredIp) || esp32State.configuredIp;
    const targetPort = (portInput ? parseInt(portInput.value) : 80) || 80;

    const pingBtn = document.getElementById('btn-ping-test');
    const resultEl = document.getElementById('ping-result-badge');

    if (pingBtn) {
        pingBtn.disabled = true;
        pingBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Menguji Ping...';
    }
    if (resultEl) {
        resultEl.innerHTML = '<span class="text-amber-500"><i class="fa-solid fa-circle-notch fa-spin mr-1"></i> Menghubungi IP ' + targetIp + '...</span>';
    }

    try {
        const res = await fetch('/api/esp32/ping', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ip: targetIp, port: targetPort })
        });
        const data = await res.json();

        if (data.status === 'online') {
            showToastNotification('Ping Berhasil!', `ESP32 merespons di ${targetIp}:${targetPort} (Latensi: ${data.latency_ms} ms)`, 'success');
            if (resultEl) {
                resultEl.innerHTML = `<span class="text-emerald-600 font-semibold"><i class="fa-solid fa-circle-check mr-1"></i> Terhubung (${data.latency_ms} ms)</span>`;
            }
            esp32State.isOnline = true;
            esp32State.realIp = targetIp;
            updateGlobalConnectionUI();
        } else {
            showToastNotification('Ping Gagal', data.message || `Tidak dapat menjangkau ${targetIp}`, 'warning');
            if (resultEl) {
                resultEl.innerHTML = `<span class="text-rose-500 font-semibold"><i class="fa-solid fa-circle-xmark mr-1"></i> Tidak Merespons (${data.latency_ms || '-'} ms)</span>`;
            }
        }
    } catch (err) {
        // Fallback jika backend offline: coba fetch gambar/endpoint ringan
        showToastNotification('Hasil Pengujian Ping', `Menguji koneksi ke http://${targetIp}... Pastikan satu jaringan Wi-Fi.`, 'info');
        if (resultEl) {
            resultEl.innerHTML = `<span class="text-gray-500 font-medium">Uji mandiri browser ke http://${targetIp}</span>`;
        }
    } finally {
        if (pingBtn) {
            pingBtn.disabled = false;
            pingBtn.innerHTML = '<i class="fa-solid fa-satellite-dish mr-1.5"></i> Uji Ping Sekarang';
        }
    }
}

// ==============================================================================
// 4. KABEL SERIAL USB (WEB SERIAL API)
// ==============================================================================

function isWebSerialSupported() {
    return 'serial' in navigator;
}

async function connectSerialPort() {
    if (!isWebSerialSupported()) {
        showToastNotification(
            'Browser Tidak Mendukung',
            'Web Serial API membutuhkan Google Chrome, Microsoft Edge, Opera, atau Brave terbaru.',
            'error'
        );
        return;
    }

    const baudSelect = document.getElementById('cfg-serial-baud');
    const baudRate = parseInt(baudSelect ? baudSelect.value : esp32State.baudrate) || 115200;

    try {
        appendSerialTerminalLog('sys', `Meminta izin port USB Serial (Baudrate: ${baudRate})...`);
        const port = await navigator.serial.requestPort();
        await port.open({ baudRate });

        esp32State.serialPort = port;
        esp32State.isSerialConnected = true;
        esp32State.baudrate = baudRate;
        esp32State.commMode = 'serial';
        esp32State.isOnline = true;

        appendSerialTerminalLog('sys', `Port Serial Berhasil Terbuka! Mendengarkan data masuk @ ${baudRate} bps...`);
        showToastNotification('USB Serial Terhubung', `ESP32 terhubung melalui kabel USB pada ${baudRate} baud.`, 'success');

        updateGlobalConnectionUI();
        saveEsp32ConfigToServer({ comm_mode: 'serial', baudrate: baudRate });

        // Mulai pembacaan serial secara asynchronous
        readSerialStream(port);

    } catch (err) {
        if (err.name !== 'NotFoundError') {
            appendSerialTerminalLog('sys', `Gagal membuka serial: ${err.message}`);
            showToastNotification('Gagal Serial', err.message, 'error');
        } else {
            appendSerialTerminalLog('sys', 'Pemilihan port USB dibatalkan.');
        }
    }
}

async function disconnectSerialPort() {
    try {
        if (esp32State.serialReader) {
            await esp32State.serialReader.cancel();
            esp32State.serialReader = null;
        }
        if (esp32State.serialPort) {
            await esp32State.serialPort.close();
            esp32State.serialPort = null;
        }
    } catch (e) {
        console.warn('Penutupan port:', e);
    } finally {
        esp32State.isSerialConnected = false;
        appendSerialTerminalLog('sys', 'Koneksi Kabel Serial USB telah diputus.');
        showToastNotification('Serial Terputus', 'Port USB berhasil ditutup.', 'info');
        updateGlobalConnectionUI();
    }
}

async function readSerialStream(port) {
    const textDecoder = new TextDecoderStream();
    const readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
    const reader = textDecoder.readable.getReader();
    esp32State.serialReader = reader;

    let buffer = '';

    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
                buffer += value;
                const lines = buffer.split(/\r?\n/);
                buffer = lines.pop(); // simpan sisa baris yang belum selesai

                for (const line of lines) {
                    const cleanLine = line.trim();
                    if (!cleanLine) continue;
                    
                    appendSerialTerminalLog('rx', cleanLine);
                    processIncomingSerialData(cleanLine);
                }
            }
        }
    } catch (err) {
        appendSerialTerminalLog('sys', `Stream Serial Berhenti: ${err.message}`);
    } finally {
        reader.releaseLock();
    }
}

// Kirim baris teks melalui Serial USB ke ESP32
async function sendSerialCommand(cmdText) {
    if (!esp32State.isSerialConnected || !esp32State.serialPort) {
        showToastNotification('Serial Belum Terhubung', 'Silakan klik tombol "Hubungkan Port USB Serial" terlebih dahulu.', 'warning');
        return;
    }

    const command = cmdText !== undefined ? cmdText : (document.getElementById('serial-send-input')?.value || '');
    if (!command.trim()) return;

    try {
        const textEncoder = new TextEncoderStream();
        const writableStreamClosed = textEncoder.readable.pipeTo(esp32State.serialPort.writable);
        const writer = textEncoder.writable.getWriter();
        await writer.write(command + '\r\n');
        writer.releaseLock();

        appendSerialTerminalLog('tx', command);
        const inputField = document.getElementById('serial-send-input');
        if (inputField) inputField.value = '';
    } catch (err) {
        appendSerialTerminalLog('sys', `Gagal mengirim perintah: ${err.message}`);
    }
}

// ==============================================================================
// 5. BLUETOOTH LOW ENERGY (WEB BLUETOOTH API)
// ==============================================================================

function isWebBluetoothSupported() {
    return 'bluetooth' in navigator;
}

async function connectBleDevice() {
    if (!isWebBluetoothSupported()) {
        showToastNotification(
            'Browser Tidak Mendukung BLE',
            'Web Bluetooth API membutuhkan browser Google Chrome atau Microsoft Edge dengan Bluetooth aktif.',
            'error'
        );
        return;
    }

    const bleBtn = document.getElementById('btn-ble-connect');
    if (bleBtn) {
        bleBtn.disabled = true;
        bleBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Memindai Perangkat...';
    }

    try {
        appendSerialTerminalLog('sys', 'Memindai perangkat Bluetooth ESP32...');
        
        // Menerima perangkat BLE dengan nama mengandung "ESP32" atau menerima semua perangkat
        const device = await navigator.bluetooth.requestDevice({
            acceptAllDevices: true,
            optionalServices: [
                'battery_service',
                '0000ffe0-0000-1000-8000-00805f9b34fb', // Generic Serial Service
                '6e400001-b5a3-f393-e0a9-e50e24dcca9e'  // Nordic UART Service (biasa dipakai ESP32)
            ]
        });

        appendSerialTerminalLog('sys', `Perangkat ditemukan: ${device.name || 'ESP32 Device'}. Menyambungkan GATT Server...`);
        const server = await device.gatt.connect();

        esp32State.bleDevice = device;
        esp32State.bleServer = server;
        esp32State.isBleConnected = true;
        esp32State.commMode = 'ble';
        esp32State.isOnline = true;

        device.addEventListener('gattserverdisconnected', onBleDisconnected);

        showToastNotification('Bluetooth Terhubung', `Terhubung ke ${device.name || 'ESP32 BLE'}`, 'success');
        appendSerialTerminalLog('sys', `Sukses terhubung ke BLE ${device.name || 'ESP32'}`);

        updateGlobalConnectionUI();
        saveEsp32ConfigToServer({ comm_mode: 'ble' });

    } catch (err) {
        if (err.name !== 'NotFoundError') {
            showToastNotification('Gagal Bluetooth', err.message, 'error');
            appendSerialTerminalLog('sys', `BLE Error: ${err.message}`);
        } else {
            appendSerialTerminalLog('sys', 'Pemindaian Bluetooth dibatalkan.');
        }
    } finally {
        if (bleBtn) {
            bleBtn.disabled = false;
            bleBtn.innerHTML = '<i class="fa-brands fa-bluetooth-b mr-1.5"></i> Pindai & Pasangkan Bluetooth';
        }
    }
}

function onBleDisconnected() {
    esp32State.isBleConnected = false;
    showToastNotification('Bluetooth Terputus', 'Koneksi BLE ke ESP32 terputus.', 'warning');
    appendSerialTerminalLog('sys', 'Koneksi Bluetooth Low Energy terputus.');
    updateGlobalConnectionUI();
}

function disconnectBleDevice() {
    if (esp32State.bleDevice && esp32State.bleDevice.gatt.connected) {
        esp32State.bleDevice.gatt.disconnect();
    }
    esp32State.isBleConnected = false;
    updateGlobalConnectionUI();
}

// ==============================================================================
// 6. TERMINAL SERIAL MONITOR LOG & PARSER
// ==============================================================================

function appendSerialTerminalLog(type, text) {
    const terminal = document.getElementById('serial-terminal-body');
    if (!terminal) return;

    const time = new Date().toLocaleTimeString();
    const line = document.createElement('div');
    line.className = 'font-mono text-xs leading-relaxed flex items-start gap-2 py-0.5 border-b border-gray-800/40';

    let tagBadge = '';
    if (type === 'rx') {
        tagBadge = '<span class="text-emerald-400 font-bold shrink-0">[RX]</span>';
    } else if (type === 'tx') {
        tagBadge = '<span class="text-sky-400 font-bold shrink-0">[TX]</span>';
    } else {
        tagBadge = '<span class="text-amber-400 font-bold shrink-0">[SYS]</span>';
    }

    line.innerHTML = `
        <span class="text-gray-500 select-none shrink-0">${time}</span>
        ${tagBadge}
        <span class="break-all ${type === 'rx' ? 'text-gray-200' : type === 'tx' ? 'text-sky-200' : 'text-amber-200'}">${escapeHtml(text)}</span>
    `;

    terminal.appendChild(line);

    // Batasi maksimum 150 baris di terminal agar ringan
    while (terminal.children.length > 150) {
        terminal.removeChild(terminal.firstChild);
    }

    const autoScroll = document.getElementById('serial-autoscroll-chk');
    if (!autoScroll || autoScroll.checked) {
        terminal.scrollTop = terminal.scrollHeight;
    }
}

function clearSerialTerminal() {
    const terminal = document.getElementById('serial-terminal-body');
    if (terminal) {
        terminal.innerHTML = '<div class="text-gray-500 italic p-2 text-xs">Terminal dibersihkan. Menunggu data serial masuk...</div>';
    }
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Parsing data masuk dari Serial / BLE: deteksi format JSON
function processIncomingSerialData(rawText) {
    let jsonStr = rawText.trim();
    if (jsonStr.startsWith('{') && jsonStr.endsWith('}')) {
        try {
            const data = JSON.parse(jsonStr);
            ingestSensorTelemetry(data, 'serial');
            
            // Teruskan ke SQLite backend agar otomatis tercatat ke riwayat log skripsi
            fetch('/api/logs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...data, comm_mode: esp32State.commMode })
            }).catch(() => {});
        } catch (e) {
            // Bukan format JSON murni, tetap tampil di serial log
        }
    }
}

// ==============================================================================
// 7. INGEST DATA SENSOR KE SELURUH KARTU DASHBOARD & GRAFIK
// ==============================================================================

function ingestSensorTelemetry(data, source = 'network') {
    esp32State.lastDataTime = Date.now();
    esp32State.isOnline = true;

    // Nilai SHT-31 Daun Kelor
    if (data.sht1_temp !== undefined) updateElementText('sht1-temp', parseFloat(data.sht1_temp).toFixed(1));
    if (data.sht1_rh !== undefined) {
        updateElementText('sht1-rh', parseFloat(data.sht1_rh).toFixed(1));
        updateElementText('val-overview-rh1', parseFloat(data.sht1_rh).toFixed(1));
    }
    if (data.sht2_temp !== undefined) updateElementText('sht2-temp', parseFloat(data.sht2_temp).toFixed(1));
    if (data.sht2_rh !== undefined) {
        updateElementText('sht2-rh', parseFloat(data.sht2_rh).toFixed(1));
        updateElementText('val-overview-rh2', parseFloat(data.sht2_rh).toFixed(1));
    }
    if (data.sht1_rh !== undefined && data.sht2_rh !== undefined) {
        const dRh = (parseFloat(data.sht1_rh) - parseFloat(data.sht2_rh)).toFixed(1);
        updateElementText('val-overview-rh-delta', (dRh > 0 ? `+${dRh}` : dRh));
    }

    // Suhu Heater Ruang Pengering
    if (data.sht1_temp !== undefined) updateElementText('val-heater-temp', parseFloat(data.sht1_temp).toFixed(1));

    // Nilai PZEM-004T Kelistrikan
    if (data.voltage !== undefined) {
        updateElementText('val-voltage', parseFloat(data.voltage).toFixed(1));
        updateElementText('pzem-v', parseFloat(data.voltage).toFixed(1));
    }
    if (data.current !== undefined) {
        updateElementText('val-current', parseFloat(data.current).toFixed(2));
        updateElementText('pzem-i', parseFloat(data.current).toFixed(2));
    }
    if (data.power !== undefined) {
        updateElementText('val-power', Math.round(data.power));
        updateElementText('pzem-p', Math.round(data.power));
    }
    if (data.frequency !== undefined) {
        updateElementText('val-frequency', parseFloat(data.frequency).toFixed(1));
        updateElementText('pzem-f', parseFloat(data.frequency).toFixed(1));
    }
    if (data.pf !== undefined) {
        updateElementText('val-pf', parseFloat(data.pf).toFixed(2));
        updateElementText('pzem-pf', parseFloat(data.pf).toFixed(2));
    }
    if (data.energy !== undefined) {
        updateElementText('pzem-e', parseFloat(data.energy).toFixed(2));
    }

    // Hitung Error Set Point Fuzzy terhadap Suhu Aktual
    if (data.sht1_temp !== undefined) {
        const currentTemp = parseFloat(data.sht1_temp);
        const sp = typeof getSavedSetpoint === 'function' ? getSavedSetpoint() : 60.0;
        const errPercent = Math.abs((sp - currentTemp) / (sp || 1) * 100).toFixed(1);
        updateElementText('val-error-percent', errPercent);
    }

    // Update Chart.js secara dinamis jika tersedia
    pushTelemetryToCharts(data);

    // Tandai IP Riil jika terbawa dalam paket data
    if (data.esp_ip || data.ip) {
        esp32State.realIp = data.esp_ip || data.ip;
    }
    if (data.rssi || data.wifi_rssi) {
        esp32State.rssi = `${data.rssi || data.wifi_rssi} dBm`;
    }

    updateGlobalConnectionUI();
}

function updateElementText(id, text) {
    const el = document.getElementById(id);
    if (el) el.innerText = text;
}

function pushTelemetryToCharts(data) {
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    // Grafik SHT Daun Kelor
    if (typeof chartShtInstance !== 'undefined' && chartShtInstance) {
        const shtValues = [data.sht1_temp, data.sht2_temp, data.sht1_rh, data.sht2_rh];
        if (shtValues.some(value => value !== undefined)) {
            if (chartShtInstance.data.labels.length >= 12) {
                chartShtInstance.data.labels.shift();
                chartShtInstance.data.datasets.forEach(ds => ds.data.shift());
            }
            chartShtInstance.data.labels.push(timeNow);
            chartShtInstance.data.datasets.forEach((dataset, index) => {
                dataset.data.push(shtValues[index] === undefined ? null : Number(shtValues[index]));
            });
            chartShtInstance.update('none');
        }
    }

    // Grafik Arus & Daya PZEM
    if (typeof chartArusInstance !== 'undefined' && chartArusInstance && data.current !== undefined) {
        if (chartArusInstance.data.labels.length >= 12) {
            chartArusInstance.data.labels.shift();
            chartArusInstance.data.datasets[0].data.shift();
        }
        chartArusInstance.data.labels.push(timeNow);
        chartArusInstance.data.datasets[0].data.push(data.current);
        chartArusInstance.update('none');
    }

    if (typeof chartDayaInstance !== 'undefined' && chartDayaInstance && data.power !== undefined) {
        if (chartDayaInstance.data.labels.length >= 12) {
            chartDayaInstance.data.labels.shift();
            chartDayaInstance.data.datasets[0].data.shift();
        }
        chartDayaInstance.data.labels.push(timeNow);
        chartDayaInstance.data.datasets[0].data.push(data.power);
        chartDayaInstance.update('none');
    }
}

// ==============================================================================
// 8. UPDATE UI GLOBAL HEADER, SIDEBAR, & KARTU PENGATURAN
// ==============================================================================

function updateGlobalConnectionUI() {
    // 1. Header Bar: IP & RSSI
    const headerIp = document.getElementById('esp-ip');
    const headerRssi = document.getElementById('wifi-rssi');
    if (headerIp) {
        if (esp32State.commMode === 'serial') {
            headerIp.innerText = 'Serial USB';
        } else if (esp32State.commMode === 'ble') {
            headerIp.innerText = 'Bluetooth BLE';
        } else {
            headerIp.innerText = esp32State.realIp || '192.168.1.50';
        }
    }
    if (headerRssi) {
        if (esp32State.commMode === 'serial') {
            headerRssi.innerText = `${esp32State.baudrate} bps`;
        } else if (esp32State.commMode === 'ble') {
            headerRssi.innerText = 'BLE Connected';
        } else {
            headerRssi.innerText = esp32State.rssi || '-65 dBm';
        }
    }

    // 2. Sidebar: Status Dot & Text
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');
    if (statusDot && statusText) {
        if (esp32State.isOnline) {
            statusDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse';
            let label = 'ESP32 Terhubung';
            if (esp32State.commMode === 'serial') label = 'USB Serial Terhubung';
            if (esp32State.commMode === 'ble') label = 'Bluetooth Terhubung';
            statusText.innerText = label;
            statusText.className = 'text-emerald-300 font-medium';
        } else {
            statusDot.className = 'w-2.5 h-2.5 rounded-full bg-amber-400';
            statusText.innerText = 'Mode Simulasi (Siap)';
            statusText.className = 'text-amber-300 font-medium';
        }
    }

    // 3. Settings Section: IP Riil & Kartu Status Utama
    const realIpBadge = document.getElementById('settings-real-ip');
    if (realIpBadge) realIpBadge.innerText = esp32State.realIp || '192.168.1.50';

    const connModeBadge = document.getElementById('settings-active-mode-badge');
    if (connModeBadge) {
        const modeLabels = {
            wifi: '<i class="fa-solid fa-wifi mr-1"></i> Wi-Fi Jaringan',
            serial: '<i class="fa-solid fa-plug mr-1"></i> Kabel Serial USB',
            ble: '<i class="fa-brands fa-bluetooth-b mr-1"></i> Bluetooth BLE',
            proxy: '<i class="fa-solid fa-globe mr-1"></i> Cloud / Ngrok'
        };
        connModeBadge.innerHTML = modeLabels[esp32State.commMode] || modeLabels.wifi;
    }

    const onlineBadge = document.getElementById('settings-online-status-badge');
    if (onlineBadge) {
        if (esp32State.isOnline) {
            onlineBadge.innerHTML = '<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300"><span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span> ONLINE (Terhubung)</span>';
        } else {
            onlineBadge.innerHTML = '<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300"><span class="w-2 h-2 rounded-full bg-amber-500"></span> STANDBY / SIMULASI</span>';
        }
    }

    const rssiDisplay = document.getElementById('settings-rssi-val');
    if (rssiDisplay) rssiDisplay.innerText = esp32State.rssi || '-65 dBm';

    const macDisplay = document.getElementById('settings-mac-val');
    if (macDisplay) macDisplay.innerText = esp32State.mac || '24:0A:C4:8B:2F:10';

    const lastSeenDisplay = document.getElementById('settings-last-seen-val');
    if (lastSeenDisplay) lastSeenDisplay.innerText = esp32State.lastSeen || 'Tersambung Aktif';

    const serverEndpoint = document.getElementById('settings-server-endpoint-url');
    if (serverEndpoint) {
        serverEndpoint.innerText = `http://${esp32State.serverIp}:${esp32State.serverPort}/api/logs`;
    }

    // Tombol Serial Connect / Disconnect State
    const btnConnectSerial = document.getElementById('btn-serial-connect');
    const btnDisconnectSerial = document.getElementById('btn-serial-disconnect');
    const serialStatusBadge = document.getElementById('serial-status-badge');

    if (btnConnectSerial && btnDisconnectSerial && serialStatusBadge) {
        if (esp32State.isSerialConnected) {
            btnConnectSerial.classList.add('hidden');
            btnDisconnectSerial.classList.remove('hidden');
            serialStatusBadge.innerHTML = '<span class="text-emerald-600 font-bold"><i class="fa-solid fa-circle-check mr-1"></i> USB Port Terbuka (' + esp32State.baudrate + ' baud)</span>';
        } else {
            btnConnectSerial.classList.remove('hidden');
            btnDisconnectSerial.classList.add('hidden');
            serialStatusBadge.innerHTML = '<span class="text-gray-500"><i class="fa-solid fa-circle-pause mr-1"></i> Belum Terhubung</span>';
        }
    }

    // Tombol BLE State
    const btnBleConnect = document.getElementById('btn-ble-connect');
    const btnBleDisconnect = document.getElementById('btn-ble-disconnect');
    const bleStatusBadge = document.getElementById('ble-status-badge');
    if (btnBleConnect && btnBleDisconnect && bleStatusBadge) {
        if (esp32State.isBleConnected) {
            btnBleConnect.classList.add('hidden');
            btnBleDisconnect.classList.remove('hidden');
            bleStatusBadge.innerHTML = '<span class="text-sky-600 font-bold"><i class="fa-brands fa-bluetooth mr-1"></i> BLE Terpasang (' + (esp32State.bleDevice?.name || 'ESP32') + ')</span>';
        } else {
            btnBleConnect.classList.remove('hidden');
            btnBleDisconnect.classList.add('hidden');
            bleStatusBadge.innerHTML = '<span class="text-gray-500"><i class="fa-solid fa-circle-pause mr-1"></i> BLE Standby</span>';
        }
    }
}

// Salin teks ke Clipboard dengan feedback
function copyToClipboard(text, successMsg = 'Teks berhasil disalin!') {
    navigator.clipboard.writeText(text).then(() => {
        showToastNotification('Berhasil Disalin', successMsg, 'success');
    }).catch(() => {
        const temp = document.createElement('textarea');
        temp.value = text;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        showToastNotification('Berhasil Disalin', successMsg, 'success');
    });
}

// ==============================================================================
// 9. SIMULATOR SENSOR REALISTIS (Bila Alat Fisik Sedang Tidak Terhubung)
// ==============================================================================

function resetLiveSensorParameters() {
    const values = {
        'sht1-temp': '0.0',
        'sht1-rh': '0.0',
        'sht2-temp': '0.0',
        'sht2-rh': '0.0',
        'val-heater-temp': '0.0',
        'val-error-percent': '0.0',
        'val-voltage': '0.0',
        'pzem-v': '0.0',
        'val-current': '0.00',
        'pzem-i': '0.00',
        'val-power': '0',
        'pzem-p': '0',
        'val-frequency': '0.0',
        'pzem-f': '0.0',
        'val-pf': '0.00',
        'pzem-pf': '0.00',
        'pzem-e': '0.00'
    };

    Object.entries(values).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (!element) return;
        if (element._scrambleTimer) {
            clearInterval(element._scrambleTimer);
            delete element._scrambleTimer;
        }
        element.textContent = value;
    });

    [chartShtInstance, chartArusInstance, chartDayaInstance].forEach(chart => {
        if (!chart) return;
        chart.data.labels = [];
        chart.data.datasets.forEach(dataset => {
            dataset.data = [];
        });
        chart.update('none');
    });
}

function updateSimulatorModeUI(enabled) {
    const chk = document.getElementById('sim-mode-toggle');
    const label = document.getElementById('sim-mode-status-text');
    if (chk) chk.checked = enabled;
    if (!label) return;

    label.innerText = enabled
        ? 'Simulator Aktif (Data otomatis di-generate bila offline)'
        : 'Simulator Nonaktif (Parameter direset, menunggu data riil ESP32)';
    label.className = enabled
        ? 'text-xs font-semibold text-emerald-600'
        : 'text-xs font-semibold text-gray-500';
}

function runSimulationTick() {
    // Jangan overwrite data bila sedang ada data riil masuk dalam 8 detik terakhir
    if (esp32State.isSerialConnected || esp32State.isBleConnected) return;
    if (Date.now() - esp32State.lastDataTime < 8000) return;
    if (!esp32State.simulationEnabled) return;

    const baseTemp = 55.0;
    const temp1 = (baseTemp + Math.sin(Date.now() / 9000) * 1.8 + (Math.random() * 0.4)).toFixed(1);
    const rh1 = (32.0 - Math.sin(Date.now() / 9000) * 1.5 + (Math.random() * 0.5)).toFixed(1);
    const temp2 = (38.0 + Math.sin(Date.now() / 11000) * 1.2 + (Math.random() * 0.3)).toFixed(1);
    const rh2 = (54.5 - Math.sin(Date.now() / 11000) * 1.0 + (Math.random() * 0.4)).toFixed(1);

    const voltage = (220.0 + (Math.random() * 1.8 - 0.9)).toFixed(1);
    const current = (2.10 + (Math.random() * 0.08 - 0.04)).toFixed(2);
    const power = Math.round(parseFloat(voltage) * parseFloat(current) * 0.95);

    const simulatedData = {
        sht1_temp: parseFloat(temp1),
        sht1_rh: parseFloat(rh1),
        sht2_temp: parseFloat(temp2),
        sht2_rh: parseFloat(rh2),
        voltage: parseFloat(voltage),
        current: parseFloat(current),
        power: power,
        frequency: 50.0,
        pf: 0.95,
        energy: 1.25
    };

    ingestSensorTelemetry(simulatedData, 'sim');
}

// ==============================================================================
// 10. INISIALISASI SETELAH DOM READY
// ==============================================================================

document.addEventListener('DOMContentLoaded', () => {
    // Ambil status awal dari backend
    fetchEsp32ServerStatus();

    // Polling status backend setiap 5 detik
    setInterval(fetchEsp32ServerStatus, 5000);

    // Jalankan siklus simulator setiap 3.5 detik (jika tidak ada data riil)
    setInterval(runSimulationTick, 3500);

    // Deteksi jika Web Serial / Web Bluetooth didukung browser
    const serialSupportNotice = document.getElementById('webserial-support-tag');
    if (serialSupportNotice) {
        if (isWebSerialSupported()) {
            serialSupportNotice.innerHTML = '<span class="text-emerald-600 font-semibold text-xs"><i class="fa-solid fa-circle-check"></i> Browser Anda Mendukung Web Serial</span>';
        } else {
            serialSupportNotice.innerHTML = '<span class="text-amber-600 font-semibold text-xs"><i class="fa-solid fa-triangle-exclamation"></i> Buka via Google Chrome / Edge untuk fitur USB Serial</span>';
        }
    }

    const bleSupportNotice = document.getElementById('webble-support-tag');
    if (bleSupportNotice) {
        if (isWebBluetoothSupported()) {
            bleSupportNotice.innerHTML = '<span class="text-emerald-600 font-semibold text-xs"><i class="fa-solid fa-circle-check"></i> Browser Anda Mendukung Web Bluetooth</span>';
        } else {
            bleSupportNotice.innerHTML = '<span class="text-amber-600 font-semibold text-xs"><i class="fa-solid fa-triangle-exclamation"></i> Fitur BLE memerlukan Chrome/Edge & modul Bluetooth aktif</span>';
        }
    }
});


// ==============================================================================
// 11. TAB SWITCHER & SIMULATOR TOGGLE
// ==============================================================================

function switchCommTab(tabName) {
    esp32State.commMode = tabName;
    
    // Tab buttons
    const tabs = ['wifi', 'serial', 'ble', 'proxy'];
    tabs.forEach(t => {
        const btn = document.getElementById(`tab-btn-${t}`);
        const panel = document.getElementById(`tab-panel-${t}`);
        if (btn) {
            if (t === tabName) {
                btn.className = 'tab-comm-btn active-tab flex-1 py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm text-center transition flex items-center justify-center gap-1.5 shadow-sm bg-[#1a3634] text-white';
            } else {
                btn.className = 'tab-comm-btn flex-1 py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm text-center transition flex items-center justify-center gap-1.5 text-gray-600 hover:bg-gray-100 bg-white/70';
            }
        }
        if (panel) {
            if (t === tabName) {
                panel.classList.remove('hidden');
            } else {
                panel.classList.add('hidden');
            }
        }
    });

    updateGlobalConnectionUI();
    saveEsp32ConfigToServer({ comm_mode: tabName });
}

function switchFirmwareTab(tabName) {
    const tabs = ['wifi-code', 'serial-code', 'json-code'];
    tabs.forEach(t => {
        const btn = document.getElementById(`btn-fw-${t}`);
        const panel = document.getElementById(`panel-fw-${t}`);
        if (btn) {
            if (t === tabName) {
                btn.className = 'py-1.5 px-3 rounded-lg text-xs font-bold bg-[#1a3634] text-white transition';
            } else {
                btn.className = 'py-1.5 px-3 rounded-lg text-xs font-semibold text-gray-500 hover:text-gray-800 transition';
            }
        }
        if (panel) {
            if (t === tabName) {
                panel.classList.remove('hidden');
            } else {
                panel.classList.add('hidden');
            }
        }
    });
}

function toggleSimulatorMode() {
    const chk = document.getElementById('sim-mode-toggle');
    if (!chk) return;
    esp32State.simulationEnabled = chk.checked;
    
    updateSimulatorModeUI(chk.checked);
    if (chk.checked) {
        showToastNotification('Mode Simulator Aktif', 'Data suhu dan daya sensor akan otomatis berfluktuasi realistis untuk pengujian tampilan.', 'info');
    } else {
        resetLiveSensorParameters();
        showToastNotification('Mode Simulator Nonaktif', 'Parameter direset ke nol dan dashboard siap menerima data riil dari ESP32.', 'warning');
    }

    saveEsp32ConfigToServer({ simulation_enabled: chk.checked });
}
