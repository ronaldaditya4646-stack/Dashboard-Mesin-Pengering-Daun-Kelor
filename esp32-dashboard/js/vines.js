/* ==========================================================================
   SULUR TANAMAN - js/vines.js
   Sulur bergerak masuk dari tepi kiri & kanan layar, lalu terus bergoyang
   halus di semua halaman. Mandiri: tidak menyentuh elemen / skrip lain.
   Ubah CFG di bawah untuk menyesuaikan.
   ========================================================================== */
(function () {
    'use strict';

    var CFG = {
        enabled: true,      // false = matikan sulur sepenuhnya
        drawMs: 4200,       // lama batang tumbuh dari atas ke bawah
        introWaitMax: 9000  // maks. menunggu intro selesai sebelum sulur mulai
    };
    if (!CFG.enabled) return;

    var layer, sides = [], lastW = 0, lastH = 0, built = false, rt = 0;

    function rng(seed) {
        return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    }
    function f(n) { return n.toFixed(1); }

    function sizeOf(w) { return w < 640 ? 54 : (w < 1024 ? 84 : 112); }

    /* posisi tepi: kiri mengikuti sidebar (desktop), kanan menghindari scrollbar */
    function place() {
        var w = window.innerWidth, l = 0, r = 0;
        var sb = document.getElementById('main-sidebar');
        if (w >= 1024 && sb) {
            var b = sb.getBoundingClientRect();
            if (b.width > 0 && b.right > 0) l = Math.round(b.right);
        }
        var mn = document.getElementById('main-scroll-container');
        if (mn) r = Math.max(0, mn.offsetWidth - mn.clientWidth);
        layer.style.setProperty('--vn-w', sizeOf(w) + 'px');
        layer.style.setProperty('--vn-l', l + 'px');
        layer.style.setProperty('--vn-r', r + 'px');
    }

    function stemPath(W, H, base, amp, lam, ph) {
        var d = '', y, x, TP = Math.PI * 2;
        for (y = -10; y <= H + 10; y += 10) {
            x = base + amp * Math.sin(TP * y / lam + ph) + amp * 0.35 * Math.sin(TP * y / (lam * 0.47) + ph * 1.7);
            d += (d ? 'L' : 'M') + f(x) + ' ' + f(y);
        }
        return d;
    }
    function xAt(base, amp, lam, ph, y) {
        var TP = Math.PI * 2;
        return base + amp * Math.sin(TP * y / lam + ph) + amp * 0.35 * Math.sin(TP * y / (lam * 0.47) + ph * 1.7);
    }

    function fill(svg, W, H, seed) {
        var R = rng(seed), k = W / 112, drawS = CFG.drawMs / 1000;
        var spacing = W < 70 ? 58 : 40;
        var stems = [
            { b: W * 0.22, a: W * 0.13, l: 360 + R() * 80, p: R() * 6.28, c: 'vn-s0' },
            { b: W * 0.30, a: W * 0.11, l: 290 + R() * 60, p: 2.4 + R() * 2, c: 'vn-s1' }
        ];
        var out = '<g class="vn-sw">', i, s, y, x, ang, sz, dly, n;

        for (i = 0; i < stems.length; i++) {
            s = stems[i];
            out += '<path class="vn-stem ' + s.c + '" pathLength="1" d="' + stemPath(W, H, s.b, s.a, s.l, s.p) + '"/>';
        }
        for (i = 0; i < stems.length; i++) {
            s = stems[i];
            for (y = 20 + R() * 20, n = 0; y < H - 10; y += spacing * (0.8 + R() * 0.45), n++) {
                x = xAt(s.b, s.a, s.l, s.p, y);
                ang = (n % 2 ? 1 : -1) * (25 + R() * 40) + (R() * 14 - 7);
                sz = (0.7 + R() * 0.55) * k;
                dly = 0.5 + (y / H) * drawS * 0.85 + R() * 0.25;
                var wrap = '<g transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(ang) + ') scale(' + sz.toFixed(2) + ')">' +
                    '<g class="vn-pop" style="--d:' + dly.toFixed(2) + 's"><g class="vn-sway" style="--t:' +
                    (3 + R() * 3.5).toFixed(1) + 's;--sd:-' + (R() * 5).toFixed(1) + 's">';
                out += wrap +
                    '<path class="vn-lf c' + Math.floor(R() * 4) + '" d="M0 0C5-8 20-9 30 0C20 9 5 8 0 0Z"/>' +
                    '<path class="vn-mr" d="M2 0L25 0"/></g></g></g>';
                if (n % 4 === 2) {   /* sulur melingkar kecil */
                    out += wrap.replace(/rotate\([^)]*\)/, 'rotate(' + f(-ang * 0.8) + ')') +
                        '<path class="vn-cu" d="M0 0C9-2 15 5 10 11C6 15-2 12 0 6C2 2 7 3 7 6"/></g></g></g>';
                }
                if (n % 5 === 3) {   /* kuncup bunga kecil */
                    out += '<g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + k.toFixed(2) + ')">' +
                        '<g class="vn-pop" style="--d:' + (dly + 0.4).toFixed(2) + 's"><g class="vn-sway" style="--t:5s;--sd:-' + (R() * 4).toFixed(1) + 's">' +
                        '<circle class="vn-bd" cx="4" cy="-3" r="2.4"/><circle class="vn-bd" cx="8" cy="0" r="1.7"/><circle class="vn-bd" cx="3" cy="3" r="1.4"/></g></g></g>';
                }
            }
        }
        svg.setAttribute('viewBox', '0 0 ' + Math.round(W) + ' ' + Math.round(H));
        svg.innerHTML = out + '</g>';
    }

    function render(grow) {
        var W = sizeOf(window.innerWidth), H = window.innerHeight;
        layer.classList.toggle('vn-nogrow', !grow);
        layer.style.setProperty('--dm', CFG.drawMs + 'ms');
        fill(sides[0], W, H, 20260105);
        fill(sides[1], W, H, 71933711);
        place();
        lastW = window.innerWidth; lastH = H; built = true;
    }

    function create() {
        layer = document.createElement('div');
        layer.id = 'vn-layer';
        layer.setAttribute('aria-hidden', 'true');
        layer.innerHTML =
            '<div class="vn-side vn-l"><svg class="vn-svg" xmlns="http://www.w3.org/2000/svg" focusable="false"></svg></div>' +
            '<div class="vn-side vn-r"><svg class="vn-svg" xmlns="http://www.w3.org/2000/svg" focusable="false"></svg></div>';
        document.body.appendChild(layer);
        sides = layer.querySelectorAll('.vn-svg');
        render(true);

        window.addEventListener('resize', function () {
            clearTimeout(rt);
            rt = setTimeout(function () {
                if (window.innerWidth !== lastW || Math.abs(window.innerHeight - lastH) > 120) render(false);
                else place();
            }, 250);
        });
        var sb = document.getElementById('main-sidebar');
        if (sb && window.MutationObserver) {
            new MutationObserver(function () { setTimeout(place, 340); })
                .observe(sb, { attributes: true, attributeFilter: ['class'] });
        }
        document.addEventListener('visibilitychange', function () {
            layer.classList.toggle('vn-paused', document.hidden);
        });
    }

    /* tunggu intro (.ix-root) selesai agar sulur tumbuh saat dashboard terlihat */
    function start() {
        var t0 = Date.now();
        (function wait() {
            if (!document.querySelector('.ix-root') || Date.now() - t0 > CFG.introWaitMax) { create(); return; }
            setTimeout(wait, 150);
        })();
    }
    function boot() { setTimeout(start, 500); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();