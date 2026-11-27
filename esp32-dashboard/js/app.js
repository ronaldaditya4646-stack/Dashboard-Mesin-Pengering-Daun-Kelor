// Variable Global Instance Chart.js
let chartArusInstance = null;
let chartDayaInstance = null;
let chartShtInstance = null;
let chartLatencyInstance = null;
let chartPowerTempInstance = null;
let chartDryingRhInstance = null;
let chartEnergyCostInstance = null;

// Label waktu awal grafik
const initialLabels = ['10:00', '10:01', '10:02', '10:03', '10:04', '10:05', '10:06', '10:07'];

// ==========================================================================
// KONTROL SIDEBAR RESPONSIVE (MOBILE DRAWER vs DESKTOP)
// ==========================================================================
function toggleSidebar() {
    const sidebar = document.getElementById('main-sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    const isMobile = window.innerWidth < 1024;

    if (sidebar) {
        if (isMobile) {
            sidebar.classList.toggle('active-mobile');
            if (overlay) overlay.classList.toggle('hidden');
        } else {
            sidebar.classList.toggle('collapsed');
        }
    }
}

function closeSidebarMobile() {
    const sidebar = document.getElementById('main-sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    
    if (sidebar) sidebar.classList.remove('active-mobile');
    if (overlay) overlay.classList.add('hidden');
}

// State untuk pencegahan lag dan stuttering saat pergantian slide / navigasi
let isProgrammaticScrolling = false;
let scrollFinishTimeout = null;
const visitedSections = new Set();

function updateNavActiveUI(sectionId) {
    document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('active');
        nav.classList.add('text-gray-300');
    });

    const activeNav = document.getElementById(`nav-${sectionId}`);
    if (activeNav) {
        activeNav.classList.add('active');
        activeNav.classList.remove('text-gray-300');
    }

    const titleElement = document.getElementById('page-title');
    if (titleElement && pageTitles[sectionId]) {
        titleElement.innerText = pageTitles[sectionId];
    }
}

// Navigasi Scroll Presisi Cepat & Ringan (Bebas Lag / 60 FPS)
function scrollToSection(sectionId) {
    const targetSection = document.getElementById(`section-${sectionId}`);
    const scrollContainer = document.getElementById('main-scroll-container');
    
    if (targetSection && scrollContainer) {
        // 1. Kunci ScrollSpy agar tidak memicu reflow / animasi di section perantara
        isProgrammaticScrolling = true;
        clearTimeout(scrollFinishTimeout);

        // 2. Update UI Navigasi seketika agar terasa instan & responsif
        updateNavActiveUI(sectionId);

        // 3. Scroll mulus ke target
        const headerOffset = window.innerWidth < 640 ? 60 : 70;
        const targetPosition = targetSection.offsetTop - headerOffset;
        
        scrollContainer.scrollTo({
            top: Math.max(0, targetPosition),
            behavior: 'smooth'
        });

        if (window.innerWidth < 1024) {
            closeSidebarMobile();
        }

        // 4. Jalankan trigger HANYA untuk section tujuan setelah scroll selesai
        scrollFinishTimeout = setTimeout(() => {
            isProgrammaticScrolling = false;
            handleSectionActivation(sectionId);
        }, 400);
    }
}

// Judul Header per Section
const pageTitles = {
    'overview': 'Overview',
    'monitoring': 'Monitoring Detail Sensor',
    'control': 'Kontrol Perangkat & Aktuator',
    'logs': 'Riwayat & Data Log',
    'analytics': 'Analisis Kinerja Sistem',
    'settings': 'Pengaturan Jaringan ESP32'
};

// ==========================================================================
// SCRAMBLE ANIMATION (EFEK ANGKAN ACAK)
// ==========================================================================
function scrambleNumber(elementId, finalVal, decimals = 1, duration = 300) {
    const el = document.getElementById(elementId);
    if (!el) return;

    const target = parseFloat(finalVal);
    if (isNaN(target)) return;

    if (el._scrambleTimer) clearInterval(el._scrambleTimer);

    // Langsung tampilkan angka target jika device lambat / singkat durasi
    const fps = 15;
    const interval = 1000 / fps;
    const totalSteps = Math.max(1, Math.floor(duration / interval));
    let step = 0;

    el._scrambleTimer = setInterval(() => {
        step++;
        if (step >= totalSteps) {
            el.innerText = target.toFixed(decimals);
            clearInterval(el._scrambleTimer);
            delete el._scrambleTimer;
        } else {
            const randomVal = (target * (0.85 + Math.random() * 0.3)).toFixed(decimals);
            el.innerText = randomVal;
        }
    }, interval);
}

// Ambil set point fuzzy yang tersimpan (default 60.0)
function getSavedSetpoint() {
    try {
        const saved = parseFloat(localStorage.getItem('fuzzySetpoint'));
        if (Number.isFinite(saved) && saved >= 0 && saved <= 100) return saved;
    } catch (e) { /* localStorage tidak tersedia */ }
    return 60.0;
}

function triggerOverviewScramble() {
    if (typeof esp32State !== 'undefined' && !esp32State.simulationEnabled) return;

    scrambleNumber('val-heater-temp', '55.4', 1, 800);
    scrambleNumber('val-fuzzy-setpoint', getSavedSetpoint().toFixed(1), 1, 600);
    scrambleNumber('val-error-percent', '7.6', 1, 850);
    scrambleNumber('val-voltage', '220.5', 1, 700);
    scrambleNumber('val-current', '2.10', 2, 800);
    scrambleNumber('val-power', '463', 0, 900);
    scrambleNumber('val-frequency', '50.0', 1, 650);
    scrambleNumber('val-pf', '0.95', 2, 750);
}

function triggerMonitoringScramble() {
    if (typeof esp32State !== 'undefined' && !esp32State.simulationEnabled) return;

    scrambleNumber('pzem-v', '220.5', 1, 750);
    scrambleNumber('pzem-i', '2.10', 2, 800);
    scrambleNumber('pzem-p', '463', 0, 850);
    scrambleNumber('pzem-f', '50.0', 1, 600);
    scrambleNumber('pzem-pf', '0.95', 2, 700);
    scrambleNumber('pzem-e', '1.24', 2, 900);

    scrambleNumber('sht1-temp', '55.4', 1, 800);
    scrambleNumber('sht1-rh', '32.1', 1, 850);
    scrambleNumber('sht2-temp', '38.2', 1, 750);
    scrambleNumber('sht2-rh', '54.8', 1, 800);
}

function animateChartsOnView() {
    // Animasi chart hanya saat awal dimuat agar tidak stutter saat scroll
    if (!visitedSections.has('monitoring_charts')) {
        visitedSections.add('monitoring_charts');
        if (chartArusInstance) chartArusInstance.update();
        if (chartDayaInstance) chartDayaInstance.update();
        if (chartShtInstance) chartShtInstance.update();
    }
}

// Animasi masuk GPU-accelerated: hanya dijalankan satu kali saat section pertama kali dilihat
function triggerSectionMorphAnimation(sectionId) {
    if (visitedSections.has(sectionId)) return;
    visitedSections.add(sectionId);

    const morphCards = document.querySelectorAll(`#${sectionId} .morph-card`);
    morphCards.forEach((card, index) => {
        card.style.animationDelay = `${index * 0.05}s`;
        card.classList.add('animate-morph');
    });
}

function handleSectionActivation(sectionId) {
    triggerSectionMorphAnimation(sectionId);

    if (sectionId === 'overview') {
        if (!visitedSections.has('scramble_overview')) {
            visitedSections.add('scramble_overview');
            triggerOverviewScramble();
        }
    } else if (sectionId === 'monitoring') {
        if (!visitedSections.has('scramble_monitoring')) {
            visitedSections.add('scramble_monitoring');
            triggerMonitoringScramble();
            animateChartsOnView();
        }
    } else if (sectionId === 'analytics') {
        if (!visitedSections.has('analytics_loaded')) {
            visitedSections.add('analytics_loaded');
            if (typeof loadAnalyticsData === 'function') loadAnalyticsData();
        }
    }
}

// ScrollSpy: Deteksi Section Aktif Saat Di-scroll secara Manual
function initScrollSpy() {
    const scrollContainer = document.getElementById('main-scroll-container');
    const sections = document.querySelectorAll('.page-section');
    
    if (!scrollContainer) return;

    const observerOptions = {
        root: scrollContainer,
        threshold: 0.25
    };

    const observer = new IntersectionObserver((entries) => {
        // Abaikan saat scrolling otomatis (klik menu) sedang berlangsung
        if (isProgrammaticScrolling) return;

        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const sectionId = entry.target.id.replace('section-', '');
                updateNavActiveUI(sectionId);
                handleSectionActivation(sectionId);
            }
        });
    }, observerOptions);

    sections.forEach(section => observer.observe(section));
}

// Inisialisasi Chart.js
function initCharts() {
    const ctxArus = document.getElementById('chart-arus')?.getContext('2d');
    if (ctxArus) {
        chartArusInstance = new Chart(ctxArus, {
            type: 'line',
            data: {
                labels: [...initialLabels],
                datasets: [{
                    label: 'Arus (A)',
                    data: [2.10, 2.12, 2.08, 2.15, 2.11, 2.09, 2.10, 2.13],
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.35,
                    pointRadius: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 1000 },
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: false, grid: { color: 'rgba(0,0,0,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });
    }

    const ctxDaya = document.getElementById('chart-daya')?.getContext('2d');
    if (ctxDaya) {
        chartDayaInstance = new Chart(ctxDaya, {
            type: 'bar',
            data: {
                labels: [...initialLabels],
                datasets: [{
                    label: 'Daya (W)',
                    data: [460, 465, 458, 470, 463, 459, 462, 468],
                    backgroundColor: '#d97706',
                    borderRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 1000 },
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });
    }

    const ctxSht = document.getElementById('chart-sht31')?.getContext('2d');
    if (ctxSht) {
        chartShtInstance = new Chart(ctxSht, {
            type: 'line',
            data: {
                labels: [...initialLabels],
                datasets: [
                    {
                        label: 'Suhu SHT1 (°C)',
                        data: [52.1, 53.0, 54.2, 54.8, 55.1, 55.4, 55.6, 55.4],
                        borderColor: '#dc2626',
                        borderWidth: 2,
                        tension: 0.3,
                        pointRadius: 2
                    },
                    {
                        label: 'Suhu SHT2 (°C)',
                        data: [35.2, 36.0, 36.8, 37.4, 37.9, 38.2, 38.4, 38.2],
                        borderColor: '#d97706',
                        borderWidth: 2,
                        tension: 0.3,
                        pointRadius: 2
                    },
                    {
                        label: 'RH SHT1 (%)',
                        data: [42.0, 39.5, 37.1, 35.0, 33.4, 32.5, 32.1, 32.1],
                        borderColor: '#2563eb',
                        borderDash: [4, 4],
                        borderWidth: 2,
                        tension: 0.3,
                        pointRadius: 2
                    },
                    {
                        label: 'RH SHT2 (%)',
                        data: [62.0, 60.1, 58.4, 57.0, 55.8, 55.0, 54.8, 54.8],
                        borderColor: '#4f46e5',
                        borderDash: [4, 4],
                        borderWidth: 2,
                        tension: 0.3,
                        pointRadius: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 1200 },
                plugins: { legend: { display: false } },
                scales: {
                    y: { grid: { color: 'rgba(0,0,0,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });
    }
}

function initClickPopoutAnimation() {
    const popoutCards = document.querySelectorAll('.click-popout');
    popoutCards.forEach(card => {
        card.addEventListener('click', () => {
            card.classList.add('is-popped');
            setTimeout(() => {
                card.classList.remove('is-popped');
            }, 300);
        });
    });
}

// Kalender Datalog
let currentDate = new Date(2026, 4, 1);
const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function renderCalendar() {
    const monthYearText = document.getElementById('calendar-month-year');
    const daysContainer = document.getElementById('calendar-days');
    
    if (!monthYearText || !daysContainer) return;

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    monthYearText.innerText = `${monthNames[month]} ${year}`;
    daysContainer.innerHTML = '';

    const firstDayIndex = new Date(year, month, 1).getDay();
    const lastDay = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDayIndex; i++) {
        daysContainer.appendChild(document.createElement('div'));
    }

    for (let day = 1; day <= lastDay; day++) {
        const dayBtn = document.createElement('button');
        dayBtn.innerText = day;
        dayBtn.className = "py-1.5 sm:py-2 rounded-lg hover:bg-emerald-100 hover:text-[#1a3634] transition text-gray-700 font-medium active:scale-95";
        
        if (day === 15 && month === 4 && year === 2026) {
            dayBtn.className = "py-1.5 sm:py-2 rounded-lg bg-[#1a3634] text-white font-bold shadow-md";
        }

        dayBtn.onclick = (e) => {
            e.stopPropagation();
            selectLogDate(day, month, year);
        };
        daysContainer.appendChild(dayBtn);
    }
}

function changeMonth(step) {
    currentDate.setMonth(currentDate.getMonth() + step);
    renderCalendar();
}

function selectLogDate(day, monthIndex, year) {
    const formattedDate = `${day} ${monthNames[monthIndex]} ${year}`;
    const filterEl = document.getElementById('log-filter-date');
    if (filterEl) filterEl.innerText = formattedDate;

    scrollToSection('logs');
}

// Inisialisasi Aplikasi Saat DOM Siap

// ==========================================================================
// ANALISIS KINERJA SISTEM & KOMUNIKASI SENSOR (CHART.JS)
// ==========================================================================

const analyticsLabelsDefault = ['09:50', '09:52', '09:54', '09:56', '09:58', '10:00', '10:02', '10:04', '10:06', '10:08'];

function initAnalyticsCharts() {
    // 1. Grafik Latensi Komunikasi Sensor & ESP32
    const ctxLatency = document.getElementById('chart-latency')?.getContext('2d');
    if (ctxLatency) {
        chartLatencyInstance = new Chart(ctxLatency, {
            type: 'line',
            data: {
                labels: [...analyticsLabelsDefault],
                datasets: [
                    {
                        label: 'SHT-31 Ruang (I2C Bus)',
                        data: [4.2, 4.5, 4.1, 4.3, 4.6, 4.2, 4.4, 4.3, 4.2, 4.3],
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.08)',
                        borderWidth: 2,
                        tension: 0.35,
                        fill: true,
                        pointRadius: 3
                    },
                    {
                        label: 'PZEM-004T (Modbus UART)',
                        data: [14.1, 13.8, 14.5, 14.0, 13.9, 14.2, 14.4, 14.1, 14.0, 14.2],
                        borderColor: '#f59e0b',
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        borderDash: [4, 4],
                        tension: 0.35,
                        pointRadius: 3
                    },
                    {
                        label: 'Transmisi Web / Wi-Fi',
                        data: [24.5, 22.0, 26.2, 21.8, 23.5, 22.1, 25.0, 23.2, 22.8, 23.0],
                        borderColor: '#0284c7',
                        backgroundColor: 'transparent',
                        borderWidth: 1.8,
                        tension: 0.35,
                        pointRadius: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: { font: { size: 10, family: 'Plus Jakarta Sans' }, boxWidth: 12 }
                    },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: ${ctx.raw} ms`
                        }
                    }
                },
                scales: {
                    y: {
                        title: { display: true, text: 'Latensi (ms)', font: { size: 10 } },
                        beginAtZero: false,
                        grid: { color: 'rgba(0,0,0,0.05)' }
                    },
                    x: { grid: { display: false } }
                }
            }
        });
    }

    // 2. Grafik Korelasi Daya Heater vs Suhu Ruang (Dual Axis)
    const ctxPowerTemp = document.getElementById('chart-power-temp')?.getContext('2d');
    if (ctxPowerTemp) {
        chartPowerTempInstance = new Chart(ctxPowerTemp, {
            type: 'line',
            data: {
                labels: [...analyticsLabelsDefault],
                datasets: [
                    {
                        label: 'Suhu Aktual (°C)',
                        data: [52.1, 53.4, 54.8, 55.6, 56.2, 56.8, 57.4, 58.1, 58.8, 59.4],
                        borderColor: '#ef4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.08)',
                        borderWidth: 2.2,
                        yAxisID: 'yTemp',
                        tension: 0.35,
                        fill: true,
                        pointRadius: 3
                    },
                    {
                        label: 'Target Setpoint (60°C)',
                        data: [60.0, 60.0, 60.0, 60.0, 60.0, 60.0, 60.0, 60.0, 60.0, 60.0],
                        borderColor: '#9ca3af',
                        borderWidth: 1.5,
                        borderDash: [5, 5],
                        yAxisID: 'yTemp',
                        pointRadius: 0
                    },
                    {
                        label: 'Daya Heater (Watt)',
                        data: [478, 475, 472, 468, 465, 463, 461, 460, 458, 456],
                        borderColor: '#d97706',
                        backgroundColor: 'rgba(217, 119, 6, 0.12)',
                        borderWidth: 2,
                        yAxisID: 'yPower',
                        tension: 0.35,
                        fill: true,
                        pointRadius: 3
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: { font: { size: 10, family: 'Plus Jakarta Sans' }, boxWidth: 12 }
                    }
                },
                scales: {
                    yTemp: {
                        type: 'linear',
                        position: 'left',
                        title: { display: true, text: 'Suhu (°C)', font: { size: 10 } },
                        min: 40,
                        max: 70,
                        grid: { color: 'rgba(0,0,0,0.05)' }
                    },
                    yPower: {
                        type: 'linear',
                        position: 'right',
                        title: { display: true, text: 'Daya Heater (Watt)', font: { size: 10 } },
                        min: 400,
                        max: 520,
                        grid: { display: false }
                    },
                    x: { grid: { display: false } }
                }
            }
        });
    }

    // 3. Laju Penurunan Kelembapan (Drying RH Rate)
    const ctxDrying = document.getElementById('chart-drying-rh')?.getContext('2d');
    if (ctxDrying) {
        chartDryingRhInstance = new Chart(ctxDrying, {
            type: 'line',
            data: {
                labels: [...analyticsLabelsDefault],
                datasets: [
                    {
                        label: 'RH Ruang Daun Kelor (%)',
                        data: [58.2, 54.0, 49.5, 45.2, 41.8, 38.4, 35.6, 33.2, 31.8, 30.5],
                        borderColor: '#0284c7',
                        backgroundColor: 'rgba(2, 132, 199, 0.1)',
                        borderWidth: 2.2,
                        tension: 0.35,
                        fill: true,
                        pointRadius: 3
                    },
                    {
                        label: 'RH Lingkungan Luar (%)',
                        data: [55.0, 55.2, 54.8, 55.1, 54.9, 55.3, 55.0, 54.8, 55.2, 55.1],
                        borderColor: '#6b7280',
                        backgroundColor: 'transparent',
                        borderWidth: 1.8,
                        borderDash: [4, 4],
                        tension: 0.35,
                        pointRadius: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: { font: { size: 10, family: 'Plus Jakarta Sans' }, boxWidth: 12 }
                    }
                },
                scales: {
                    y: {
                        title: { display: true, text: 'Kelembapan Relatif (%)', font: { size: 10 } },
                        min: 20,
                        max: 80,
                        grid: { color: 'rgba(0,0,0,0.05)' }
                    },
                    x: { grid: { display: false } }
                }
            }
        });
    }

    // 4. Akumulasi Energi Listrik (kWh) & Estimasi
    const ctxEnergy = document.getElementById('chart-energy-cost')?.getContext('2d');
    if (ctxEnergy) {
        chartEnergyCostInstance = new Chart(ctxEnergy, {
            type: 'bar',
            data: {
                labels: [...analyticsLabelsDefault],
                datasets: [
                    {
                        label: 'Energi Kumulatif (kWh)',
                        data: [0.15, 0.28, 0.42, 0.56, 0.70, 0.84, 0.98, 1.12, 1.25, 1.38],
                        backgroundColor: 'rgba(16, 185, 129, 0.75)',
                        borderRadius: 4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: { font: { size: 10, family: 'Plus Jakarta Sans' }, boxWidth: 12 }
                    }
                },
                scales: {
                    y: {
                        title: { display: true, text: 'Energi (kWh)', font: { size: 10 } },
                        beginAtZero: true,
                        grid: { color: 'rgba(0,0,0,0.05)' }
                    },
                    x: { grid: { display: false } }
                }
            }
        });
    }
}

// Memuat data ringkasan analitik dari Backend Flask
async function loadAnalyticsData() {
    const refreshBtn = document.getElementById('btn-refresh-analytics');
    if (refreshBtn) {
        refreshBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Memperbarui...';
        refreshBtn.disabled = true;
    }

    try {
        const res = await fetch('/api/analytics/summary');
        if (!res.ok) return;
        const data = await res.json();

        if (data.status === 'success') {
            const kpi = data.kpi;
            
            // Update KPI Cards
            const elLat = document.getElementById('kpi-latency-val');
            if (elLat) elLat.innerText = `${kpi.avg_latency_ms} ms`;

            const elPdr = document.getElementById('kpi-packet-rate-val');
            if (elPdr) elPdr.innerText = `${kpi.packet_delivery_rate}%`;

            const elPwr = document.getElementById('kpi-power-eff-val');
            if (elPwr) elPwr.innerText = `${kpi.avg_power_watt} W`;

            const elCost = document.getElementById('kpi-cost-hour-val');
            if (elCost) elCost.innerText = `Rp ${kpi.cost_per_hour_idr} / jam`;

            const elSteady = document.getElementById('kpi-steady-err-val');
            if (elSteady) elSteady.innerText = `±${kpi.steady_state_error}°C`;

            const elHeap = document.getElementById('kpi-free-heap-val');
            if (elHeap) elHeap.innerText = `${kpi.free_heap_kb} KB`;

            // Update Charts Data
            const c = data.charts;
            if (chartLatencyInstance && c.labels && c.latency_sht) {
                chartLatencyInstance.data.labels = c.labels;
                chartLatencyInstance.data.datasets[0].data = c.latency_sht;
                chartLatencyInstance.data.datasets[1].data = c.latency_pzem;
                chartLatencyInstance.data.datasets[2].data = c.latency_net;
                chartLatencyInstance.update();
            }

            if (chartPowerTempInstance && c.labels && c.temp) {
                chartPowerTempInstance.data.labels = c.labels;
                chartPowerTempInstance.data.datasets[0].data = c.temp;
                chartPowerTempInstance.data.datasets[1].data = c.setpoint;
                chartPowerTempInstance.data.datasets[2].data = c.power;
                chartPowerTempInstance.update();
            }

            if (chartDryingRhInstance && c.labels && c.rh1) {
                chartDryingRhInstance.data.labels = c.labels;
                chartDryingRhInstance.data.datasets[0].data = c.rh1;
                chartDryingRhInstance.data.datasets[1].data = c.rh2;
                chartDryingRhInstance.update();
            }

            if (chartEnergyCostInstance && c.labels && c.energy) {
                chartEnergyCostInstance.data.labels = c.labels;
                chartEnergyCostInstance.data.datasets[0].data = c.energy;
                chartEnergyCostInstance.update();
            }
        }
    } catch (err) {
        console.warn('Load analytics error:', err);
    } finally {
        if (refreshBtn) {
            refreshBtn.innerHTML = '<i class="fa-solid fa-arrows-rotate mr-1.5"></i> Perbarui Data Analisis';
            refreshBtn.disabled = false;
        }
    }
}

// ==========================================================================
// MODAL AKSES MOBILE (HP) & AUTO-DETECT NGROK
// ==========================================================================

function openMobileAccessModal() {
    const modal = document.getElementById('mobile-access-modal');
    if (modal) {
        modal.classList.add('active');
        modal.setAttribute('aria-hidden', 'false');
        loadMobileAccessInfo();
    }
}

function closeMobileAccessModal() {
    const modal = document.getElementById('mobile-access-modal');
    if (modal) {
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
    }
}

async function loadMobileAccessInfo() {
    const wifiIpDisplay = document.getElementById('modal-wifi-url');
    const qrImg = document.getElementById('modal-mobile-qr-img');
    const ngrokBadge = document.getElementById('modal-ngrok-status-badge');
    const ngrokUrlInput = document.getElementById('modal-ngrok-url');

    try {
        const res = await fetch('/api/network/mobile-access');
        if (!res.ok) return;
        const data = await res.json();

        const localUrl = data.local_url || `http://${window.location.hostname || '192.168.1.5'}:5000`;
        if (wifiIpDisplay) wifiIpDisplay.value = localUrl;

        // Render QR Code untuk Wi-Fi Lokal
        if (qrImg) {
            qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(localUrl)}`;
        }

        // Ngrok Status
        if (data.ngrok_online && data.ngrok_url) {
            if (ngrokBadge) {
                ngrokBadge.innerHTML = '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> ONLINE</span>';
            }
            if (ngrokUrlInput) {
                ngrokUrlInput.value = data.ngrok_url;
                ngrokUrlInput.disabled = false;
            }
        } else {
            if (ngrokBadge) {
                ngrokBadge.innerHTML = '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800"><span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span> OFFLINE</span>';
            }
            if (ngrokUrlInput) {
                ngrokUrlInput.value = 'Jalankan run_semua_plus_ngrok.bat untuk mengaktifkan link publik';
            }
        }
    } catch (e) {
        const fallbackUrl = `http://${window.location.hostname || '192.168.1.5'}:5000`;
        if (wifiIpDisplay) wifiIpDisplay.value = fallbackUrl;
        if (qrImg) qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(fallbackUrl)}`;
    }
}


document.addEventListener('DOMContentLoaded', () => {
    renderCalendar();
    initClickPopoutAnimation();
    initCharts();
    initAnalyticsCharts();
    initScrollSpy();
    loadMobileAccessInfo();

    // Resize handler untuk penyesuaian sidebar otomatis saat merotasi layar HP
    window.addEventListener('resize', () => {
        if (window.innerWidth >= 1024) {
            closeSidebarMobile();
        }
    });
});