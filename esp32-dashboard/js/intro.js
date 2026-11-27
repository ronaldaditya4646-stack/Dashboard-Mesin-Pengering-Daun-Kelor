/* ==========================================================================
   INTRO DASHBOARD - Pengering Daun Kelor
   --------------------------------------------------------------------------
   Satu file mandiri (CSS + HTML + animasi ada di sini).
   Pasang di <head> index.html SETELAH css/style.css:

       <script src="js/intro.js"></script>

   Alur (± 6,5 detik):
   1. Daun kelor tergambar helai demi helai, judul muncul huruf per huruf.
   2. Daun "dikeringkan": warna berubah dari hijau segar ke kuning kering,
      suhu naik dari 28,0 °C menuju set point fuzzy (nilai tersimpan Anda).
   3. Layar membuka seperti iris dan langsung menampilkan halaman Overview.

   Tips:
   - Tambahkan ?nointro pada URL untuk melewati intro (berguna saat coding).
   - Ubah CONFIG di bawah untuk mengatur durasi / tampil sekali per sesi.
   ========================================================================== */
(function () {
    'use strict';

    var CONFIG = {
        oncePerSession: false,   // true = intro hanya tampil sekali per tab/sesi
        dryMs: 3800,             // durasi fase pengeringan (suhu naik + progress)
        dryStartMs: 1900,        // kapan fase pengeringan dimulai
        holdMs: 500,             // jeda setelah 100% sebelum layar membuka
        irisMs: 1150,            // durasi layar membuka
        startTemp: 28.0,         // suhu awal pada angka yang berhitung
        defaultSetpoint: 60.0,   // dipakai jika belum ada set point tersimpan
        title: 'Pengering Daun Kelor',
        subtitle: 'Kontrol suhu fuzzy dan monitoring ESP32 secara real-time'
    };

    /* ---------- Syarat tampil ---------- */
    if (/[?&]nointro\b/.test(location.search)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
        if (CONFIG.oncePerSession) {
            if (sessionStorage.getItem('introSeen') === '1') return;
            sessionStorage.setItem('introSeen', '1');
        }
    } catch (e) { /* storage diblokir: tampilkan saja */ }

    /* ---------- Utilitas ---------- */
    function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
    function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function rgb(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }

    function savedSetpoint() {
        try {
            var v = parseFloat(localStorage.getItem('fuzzySetpoint'));
            if (isFinite(v) && v >= 0 && v <= 100) return v;
        } catch (e) { /* abaikan */ }
        return CONFIG.defaultSetpoint;
    }

    var SETPOINT = savedSetpoint();

    var FRESH = [134, 201, 143];
    var DRY = [217, 162, 75];
    var RACH_FRESH = [92, 158, 108];
    var RACH_DRY = [150, 106, 52];

    var STATUS = [
        { at: 0.00, text: 'Menyambungkan ke ESP32' },
        { at: 0.25, text: 'Membaca sensor suhu dan kelembapan' },
        { at: 0.50, text: 'Membaca daya listrik dari PZEM' },
        { at: 0.75, text: 'Menyiapkan kontrol fuzzy' },
        { at: 1.00, text: 'Dashboard siap' }
    ];

    /* ---------- CSS ---------- */
    var css = '' +
    '.ix-root{position:fixed;inset:0;z-index:10000;overflow:hidden;color:#eef3ec;' +
        'font-family:"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif;' +
        'background:radial-gradient(120% 90% at 50% 38%,#1d423d 0%,#0f2623 55%,#081615 100%);' +
        'animation:ixIn .6s ease both;-webkit-font-smoothing:antialiased}' +
    '.ix-root.ix-leaving{pointer-events:none}' +
    '.ix-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '.ix-glow{position:absolute;left:50%;top:36%;width:min(92vmin,740px);height:min(92vmin,740px);' +
        'transform:translate(-50%,-50%);border-radius:50%;pointer-events:none}' +
    '.ix-glow-cool{background:radial-gradient(circle,rgba(134,201,143,.26) 0%,rgba(134,201,143,0) 62%)}' +
    '.ix-glow-warm{opacity:0;background:radial-gradient(circle,rgba(240,168,78,.30) 0%,rgba(232,100,58,.12) 34%,rgba(232,100,58,0) 64%)}' +

    '.ix-stage{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
        'text-align:center;gap:clamp(8px,1.8vh,16px);' +
        'padding:max(24px,env(safe-area-inset-top)) 24px max(24px,env(safe-area-inset-bottom));' +
        'transition:transform .65s cubic-bezier(.5,0,.2,1),opacity .5s ease,filter .65s ease}' +
    '.ix-leaving .ix-stage{opacity:0;transform:translateY(-18px) scale(1.06);filter:blur(5px)}' +

    '.ix-leaf{height:clamp(180px,37vh,350px);width:auto;overflow:visible}' +
    '.ix-rachis{fill:none;stroke-width:3;stroke-linecap:round;animation:ixDraw 1.15s cubic-bezier(.45,.05,.3,1) .25s forwards}' +
    '.ix-sway{transform-origin:150px 340px;animation:ixSway 5s ease-in-out 2.2s infinite}' +
    '.ix-leaflet{transform-origin:0 0;opacity:0;animation:ixPop .75s cubic-bezier(.3,1.35,.5,1) both}' +
    '.ix-leaflet ellipse{stroke:rgba(0,0,0,.22);stroke-width:.7}' +
    '.ix-vein{stroke:rgba(0,0,0,.26);stroke-width:.8;stroke-linecap:round}' +
    '.ix-stalk{stroke-width:1.6;stroke-linecap:round}' +
    '.ix-coil{fill:none;stroke:#f08a4b;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;opacity:0;' +
        'filter:drop-shadow(0 0 6px rgba(240,120,60,.9))}' +
    '.ix-heat{fill:none;stroke:#e9b968;stroke-width:2;stroke-linecap:round;opacity:0}' +
    '.ix-drying .ix-heat{animation:ixRise 2.6s ease-in infinite}' +

    '.ix-temp{display:flex;align-items:baseline;justify-content:center;gap:6px;animation:ixIn .8s ease 1.5s both}' +
    '.ix-temp-num{font-size:clamp(44px,9vw,60px);font-weight:800;letter-spacing:-.03em;line-height:1;' +
        'font-variant-numeric:tabular-nums;min-width:3.4ch;text-align:right}' +
    '.ix-temp-unit{font-size:clamp(18px,3.6vw,24px);font-weight:600;color:rgba(238,243,236,.6)}' +
    '.ix-setpoint{font-size:12.5px;color:rgba(238,243,236,.55);margin-top:-4px;animation:ixIn .8s ease 1.7s both}' +

    '.ix-title{margin:clamp(6px,1.4vh,14px) 0 0;font-size:clamp(26px,5.6vw,42px);font-weight:800;letter-spacing:-.025em;line-height:1.1}' +
    '.ix-word{display:inline-block;white-space:nowrap}' +
    '.ix-ch{display:inline-block;opacity:0;animation:ixLetter .95s cubic-bezier(.2,.7,.2,1) both;' +
        'animation-delay:calc(1.45s + var(--i) * 42ms)}' +
    '.ix-sub{margin:0;max-width:34ch;font-size:clamp(13px,2.4vw,15px);line-height:1.5;color:rgba(238,243,236,.62);' +
        'animation:ixLift 1s cubic-bezier(.2,.7,.2,1) 2.3s both}' +

    '.ix-progress{width:min(360px,100%);margin-top:clamp(10px,2.4vh,22px);animation:ixIn .8s ease 1.8s both}' +
    '.ix-track{position:relative;height:3px;border-radius:3px;background:rgba(238,243,236,.13);overflow:hidden}' +
    '.ix-fill{position:absolute;inset:0;border-radius:3px;clip-path:inset(0 100% 0 0);' +
        'background:linear-gradient(90deg,#86c98f 0%,#d9a24b 62%,#e8643a 100%)}' +
    '.ix-row{display:flex;justify-content:space-between;gap:12px;margin-top:10px;font-size:12.5px;color:rgba(238,243,236,.62)}' +
    '.ix-status{transition:opacity .18s ease;text-align:left}' +
    '.ix-pct{font-variant-numeric:tabular-nums}' +

    '.ix-skip{position:absolute;top:max(18px,env(safe-area-inset-top));right:max(18px,env(safe-area-inset-right));' +
        'padding:8px 16px;border-radius:999px;border:1px solid rgba(238,243,236,.22);background:rgba(238,243,236,.06);' +
        'color:rgba(238,243,236,.8);font-weight:600;font-size:12.5px;line-height:1;font-family:inherit;cursor:pointer;' +
        '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);' +
        'transition:background .2s ease,color .2s ease,opacity .3s ease;animation:ixIn .6s ease 1.2s both}' +
    '.ix-skip:hover{background:rgba(238,243,236,.14);color:#fff}' +
    '.ix-skip:focus-visible{outline:2px solid #86c98f;outline-offset:3px}' +
    '.ix-leaving .ix-skip{opacity:0}' +

    '@keyframes ixIn{from{opacity:0}to{opacity:1}}' +
    '@keyframes ixLift{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
    '@keyframes ixDraw{to{stroke-dashoffset:0}}' +
    '@keyframes ixPop{0%{opacity:0;transform:scale(0)}25%{opacity:1}70%{transform:scale(1.14)}100%{opacity:1;transform:scale(1)}}' +
    '@keyframes ixLetter{from{opacity:0;transform:translateY(.45em);filter:blur(10px)}to{opacity:1;transform:none;filter:blur(0)}}' +
    '@keyframes ixRise{0%{transform:translateY(0);opacity:0}25%{opacity:.55}100%{transform:translateY(-78px);opacity:0}}' +
    '@keyframes ixSway{0%,100%{transform:rotate(-1.3deg)}50%{transform:rotate(1.3deg)}}' +

    '@media (max-height:520px){.ix-sub,.ix-setpoint{display:none}.ix-leaf{height:30vh}.ix-title{font-size:22px}}';

    var styleEl = document.createElement('style');
    styleEl.id = 'ix-style';
    styleEl.textContent = css;
    document.documentElement.appendChild(styleEl);

    /* ---------- DOM ---------- */
    var root = document.createElement('div');
    root.className = 'ix-root';
    root.setAttribute('role', 'status');
    root.setAttribute('aria-label', 'Memuat dashboard');

    root.innerHTML = '' +
        '<canvas class="ix-canvas"></canvas>' +
        '<div class="ix-glow ix-glow-cool"></div>' +
        '<div class="ix-glow ix-glow-warm"></div>' +
        '<button type="button" class="ix-skip">Lewati</button>' +
        '<div class="ix-stage">' +
            '<svg class="ix-leaf" viewBox="0 0 300 372" aria-hidden="true">' +
                '<g class="ix-heats"></g>' +
                '<path class="ix-coil" d="M101 358 l14 -9 l14 18 l14 -18 l14 18 l14 -18 l14 18 l14 -9"></path>' +
                '<g class="ix-sway">' +
                    '<path class="ix-rachis" d="M150 340 C 138 264, 166 178, 152 46"></path>' +
                    '<g class="ix-leaflets"></g>' +
                '</g>' +
            '</svg>' +
            '<div class="ix-temp"><span class="ix-temp-num">' + CONFIG.startTemp.toFixed(1) + '</span><span class="ix-temp-unit">°C</span></div>' +
            '<div class="ix-setpoint">Set point ' + SETPOINT.toFixed(1) + ' °C</div>' +
            '<h1 class="ix-title"></h1>' +
            '<p class="ix-sub"></p>' +
            '<div class="ix-progress">' +
                '<div class="ix-track"><div class="ix-fill"></div></div>' +
                '<div class="ix-row"><span class="ix-status">Menyiapkan dashboard</span><span class="ix-pct">0%</span></div>' +
            '</div>' +
        '</div>';

    document.documentElement.appendChild(root);

    function $(sel) { return root.querySelector(sel); }

    var elTempNum = $('.ix-temp-num');
    var elFill = $('.ix-fill');
    var elStatus = $('.ix-status');
    var elPct = $('.ix-pct');
    var elWarm = $('.ix-glow-warm');
    var elCool = $('.ix-glow-cool');
    var elCoil = $('.ix-coil');
    var elRachis = $('.ix-rachis');
    var elSkip = $('.ix-skip');

    /* ---------- Judul huruf-per-huruf ---------- */
    (function buildTitle() {
        var h = $('.ix-title');
        var idx = 0;
        CONFIG.title.split(' ').forEach(function (word, wi, arr) {
            var w = document.createElement('span');
            w.className = 'ix-word';
            for (var i = 0; i < word.length; i++) {
                var c = document.createElement('span');
                c.className = 'ix-ch';
                c.style.setProperty('--i', idx++);
                c.textContent = word[i];
                w.appendChild(c);
            }
            h.appendChild(w);
            if (wi < arr.length - 1) { h.appendChild(document.createTextNode(' ')); idx++; }
        });
        h.setAttribute('aria-label', CONFIG.title);
        $('.ix-sub').textContent = CONFIG.subtitle;
    })();

    /* ---------- Daun kelor (majemuk menyirip) ---------- */
    var SVG_NS = 'http://www.w3.org/2000/svg';
    var leafFills = [];   // { els:[ellipse...], stalks:[line...], order:n }

    (function buildLeaf() {
        var L = elRachis.getTotalLength();
        elRachis.style.strokeDasharray = L;
        elRachis.style.strokeDashoffset = L;

        var holder = $('.ix-leaflets');
        var PAIRS = 8;

        function addLeaflet(l, angleOffset, len, delay, order) {
            var p = elRachis.getPointAtLength(l);
            var p2 = elRachis.getPointAtLength(Math.min(L, l + 0.6));
            var theta = Math.atan2(p2.y - p.y, p2.x - p.x) * 180 / Math.PI;

            var outer = document.createElementNS(SVG_NS, 'g');
            outer.setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') rotate(' + (theta + angleOffset).toFixed(2) + ')');

            var inner = document.createElementNS(SVG_NS, 'g');
            inner.setAttribute('class', 'ix-leaflet');
            inner.style.animationDelay = delay.toFixed(2) + 's';

            var stalk = document.createElementNS(SVG_NS, 'line');
            stalk.setAttribute('class', 'ix-stalk');
            stalk.setAttribute('x1', 0); stalk.setAttribute('y1', 0);
            stalk.setAttribute('x2', 6); stalk.setAttribute('y2', 0);

            var el = document.createElementNS(SVG_NS, 'ellipse');
            el.setAttribute('cx', (6 + len / 2).toFixed(2));
            el.setAttribute('cy', 0);
            el.setAttribute('rx', (len / 2).toFixed(2));
            el.setAttribute('ry', (len * 0.31).toFixed(2));

            var vein = document.createElementNS(SVG_NS, 'line');
            vein.setAttribute('class', 'ix-vein');
            vein.setAttribute('x1', 6); vein.setAttribute('y1', 0);
            vein.setAttribute('x2', (6 + len * 0.92).toFixed(2)); vein.setAttribute('y2', 0);

            inner.appendChild(stalk);
            inner.appendChild(el);
            inner.appendChild(vein);
            outer.appendChild(inner);
            holder.appendChild(outer);

            leafFills.push({ el: el, stalk: stalk, order: order });
        }

        for (var i = 0; i < PAIRS; i++) {
            var l = L * (0.16 + i * 0.1);
            var len = 48 - i * 3.7;
            var d = 0.55 + i * 0.12;
            addLeaflet(l, -62, len, d, i);
            addLeaflet(l, 62, len, d + 0.05, i);
        }
        addLeaflet(L * 0.985, 0, 26, 0.55 + PAIRS * 0.12, PAIRS);

        /* Gelombang panas */
        var heats = $('.ix-heats');
        [[74, 0.0], [110, 0.9], [190, 0.4], [226, 1.3]].forEach(function (cfg) {
            var g = document.createElementNS(SVG_NS, 'g');
            g.setAttribute('transform', 'translate(' + cfg[0] + ' 318)');
            var path = document.createElementNS(SVG_NS, 'path');
            path.setAttribute('class', 'ix-heat');
            path.setAttribute('d', 'M0 0 C 7 -12, -7 -24, 0 -36 S 7 -60, 0 -72');
            path.style.animationDelay = cfg[1] + 's';
            g.appendChild(path);
            heats.appendChild(g);
        });

        applyDrying(0);
    })();

    /* Terapkan warna "kering" sesuai kemajuan t (0..1) */
    function applyDrying(t) {
        var N = 8;
        for (var i = 0; i < leafFills.length; i++) {
            var f = leafFills[i];
            var ti = clamp(t * 1.5 - (f.order / N) * 0.5, 0, 1);
            f.el.style.fill = rgb(mix(FRESH, DRY, ti));
            f.stalk.style.stroke = rgb(mix(RACH_FRESH, RACH_DRY, ti));
        }
        elRachis.style.stroke = rgb(mix(RACH_FRESH, RACH_DRY, t));
        elWarm.style.opacity = t.toFixed(3);
        elCool.style.opacity = (1 - t * 0.65).toFixed(3);
        elCoil.style.opacity = clamp(t * 1.4, 0, 1).toFixed(3);
    }

    /* ---------- Partikel debu / serbuk halus ---------- */
    var cv = $('.ix-canvas');
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, DPR = 1;
    var heat = 0;
    var motes = [];
    var rafParticles = 0;
    var lastTs = 0;

    function resizeCanvas() {
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth; H = window.innerHeight;
        cv.width = Math.round(W * DPR);
        cv.height = Math.round(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    (function seed() {
        var n = W < 640 ? 26 : 46;
        for (var i = 0; i < n; i++) {
            motes.push({
                x: Math.random() * W, y: Math.random() * H,
                r: Math.random() * 1.7 + 0.6,
                v: Math.random() * 0.22 + 0.07,
                a: Math.random() * 0.45 + 0.15,
                ph: Math.random() * 6.283
            });
        }
    })();

    function particlesFrame(ts) {
        rafParticles = requestAnimationFrame(particlesFrame);
        var dt = lastTs ? Math.min(40, ts - lastTs) : 16;
        lastTs = ts;
        var k = dt / 16.67;

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = rgb(mix(FRESH, [246, 190, 100], heat));

        for (var i = 0; i < motes.length; i++) {
            var m = motes[i];
            m.y -= m.v * (1 + heat * 2.4) * k;
            m.x += Math.sin(ts * 0.0006 + m.ph) * 0.18 * k;
            if (m.y < -10) { m.y = H + 10; m.x = Math.random() * W; }
            ctx.globalAlpha = m.a * (0.65 + 0.35 * Math.sin(ts * 0.002 + m.ph));
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, 6.2832);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
    rafParticles = requestAnimationFrame(particlesFrame);

    /* ---------- Fase pengeringan ---------- */
    var timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }

    var rafDry = 0;
    var leaving = false;
    var currentStatus = -1;

    function setStatus(i) {
        if (i === currentStatus) return;
        currentStatus = i;
        elStatus.style.opacity = '0';
        setTimeout(function () {
            elStatus.textContent = STATUS[i].text;
            elStatus.style.opacity = '1';
        }, 170);
    }

    function startDrying() {
        if (leaving) return;
        root.classList.add('ix-drying');
        var t0 = performance.now();

        function step(now) {
            if (leaving) return;
            var raw = clamp((now - t0) / CONFIG.dryMs, 0, 1);
            var e = easeInOutCubic(raw);

            var temp = CONFIG.startTemp + (SETPOINT - CONFIG.startTemp) * e;
            elTempNum.textContent = temp.toFixed(1);
            elPct.textContent = Math.round(e * 100) + '%';
            elFill.style.clipPath = 'inset(0 ' + ((1 - e) * 100).toFixed(2) + '% 0 0)';
            heat = e;
            applyDrying(e);

            var si = 0;
            for (var i = 0; i < STATUS.length; i++) { if (e >= STATUS[i].at - 0.0001) si = i; }
            if (raw >= 1) si = STATUS.length - 1;
            setStatus(si);

            if (raw < 1) {
                rafDry = requestAnimationFrame(step);
            } else {
                later(leave, CONFIG.holdMs);
            }
        }
        rafDry = requestAnimationFrame(step);
    }

    /* ---------- Keluar: layar membuka seperti iris ---------- */
    function revealDashboard() {
        var sc = document.getElementById('main-scroll-container');
        if (sc && sc.scrollTo) sc.scrollTo({ top: 0, behavior: 'instant' });
        if (typeof triggerSectionMorphAnimation === 'function') triggerSectionMorphAnimation('section-overview');
        if (typeof triggerOverviewScramble === 'function') triggerOverviewScramble();
    }

    function cleanup() {
        cancelAnimationFrame(rafParticles);
        cancelAnimationFrame(rafDry);
        window.removeEventListener('resize', resizeCanvas);
        document.removeEventListener('keydown', onKey);
        if (root.parentNode) root.parentNode.removeChild(root);
        if (styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
    }

    function leave() {
        if (leaving) return;
        leaving = true;
        clearTimers();
        cancelAnimationFrame(rafDry);
        root.classList.add('ix-leaving');

        later(function () {
            revealDashboard();

            var feather = 150;
            var maxR = Math.hypot(window.innerWidth, window.innerHeight) / 2 + 60;
            var t0 = performance.now();

            function iris(now) {
                var raw = clamp((now - t0) / CONFIG.irisMs, 0, 1);
                var e = easeInOutCubic(raw);
                var r = -feather + (maxR + feather) * e;
                var g = 'radial-gradient(circle at 50% 50%, transparent ' + r.toFixed(1) +
                        'px, #000 ' + (r + feather).toFixed(1) + 'px)';
                root.style.webkitMaskImage = g;
                root.style.maskImage = g;
                if (raw < 1) { requestAnimationFrame(iris); } else { cleanup(); }
            }
            requestAnimationFrame(iris);
        }, 300);
    }

    /* ---------- Kontrol: lewati ---------- */
    function onKey(ev) {
        if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            leave();
        }
    }
    document.addEventListener('keydown', onKey);
    elSkip.addEventListener('click', leave);

    /* ---------- Mulai ---------- */
    later(startDrying, CONFIG.dryStartMs);
})();