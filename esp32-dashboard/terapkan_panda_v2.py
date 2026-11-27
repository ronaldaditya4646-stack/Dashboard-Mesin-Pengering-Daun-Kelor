#!/usr/bin/env python3
"""
Menerapkan desain panda merah Ruru versi 2 ke file dashboard HTML.

Cara pakai (letakkan di folder yang sama dengan index.html):
    python terapkan_panda_v2.py              -> memproses index.html
    python terapkan_panda_v2.py nama.html    -> memproses file lain

File asli otomatis dicadangkan sebagai <nama>.bak
"""
import shutil
import sys

PATH = sys.argv[1] if len(sys.argv) > 1 else "index.html"

NEW_SVG = r'''<svg class="pd-svg" viewBox="0 0 100 100" aria-hidden="true">
    <defs>
        <clipPath id="pdMouthClip"><path id="pd-mclip" d="M 45 47 Q 50 46 55 47 Q 55 53 50 53 Q 45 53 45 47 Z"/></clipPath>
        <clipPath id="pdTailClip"><path d="M 27 87 C 14 84 6 70 6 54 C 6 40 11 33 17 33 C 23 33 25 42 24 54 C 23 64 28 72 34 77 L 34 87 Z"/></clipPath>
    </defs>
    <ellipse id="pd-shadow" cx="50" cy="88" rx="34" ry="4.5" fill="#4a6368" opacity=".32"/>
    <g id="pd-body">
        <g id="pd-tail">
            <path d="M 27 87 C 14 84 6 70 6 54 C 6 40 11 33 17 33 C 23 33 25 42 24 54 C 23 64 28 72 34 77 L 34 87 Z" fill="#7B3C1F"/>
            <g clip-path="url(#pdTailClip)" fill="none" stroke="#F58A45" stroke-width="5.5">
                <path d="M 3 45 Q 14 50 27 43"/>
                <path d="M 3 57 Q 14 62 27 55"/>
                <path d="M 3 69 Q 15 74 30 66"/>
                <path d="M 9 81 Q 20 85 36 76"/>
            </g>
            <path d="M 27 87 C 14 84 6 70 6 54 C 6 40 11 33 17 33 C 23 33 25 42 24 54 C 23 64 28 72 34 77" fill="none" stroke="#2B140B" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
        <path id="pd-torso" d="M 34 50 C 26 58 24 72 25 82 C 26 88 32 88.5 38 88.5 L 62 88.5 C 68 88.5 74 88 75 82 C 76 72 74 58 66 50 Z" fill="#7B3C1F" stroke="#2B140B" stroke-width="1.7" stroke-linejoin="round"/>
        <path d="M 31 60 C 28 68 28 76 29 82 L 33 82 C 32 76 32 68 35 60 Z" fill="#93502C" opacity=".7"/>
        <ellipse cx="50" cy="57" rx="20" ry="5" fill="#5A2A14" opacity=".6"/>
        <g id="pd-legL">
            <ellipse cx="37" cy="85" rx="8.5" ry="3.8" fill="#7B3C1F" stroke="#2B140B" stroke-width="1.5"/>
            <path d="M 41 67 L 41 82" fill="none" stroke="#2B140B" stroke-width="1.6" stroke-linecap="round"/>
            <path d="M 33.5 84 L 33.5 87.5 M 38 85 L 38 88" stroke="#2B140B" stroke-width=".9" stroke-linecap="round"/>
        </g>
        <g id="pd-armR">
            <ellipse cx="63" cy="85" rx="8.5" ry="3.8" fill="#7B3C1F" stroke="#2B140B" stroke-width="1.5"/>
            <path d="M 59 67 L 59 82" fill="none" stroke="#2B140B" stroke-width="1.6" stroke-linecap="round"/>
            <path d="M 66.5 84 L 66.5 87.5 M 62 85 L 62 88" stroke="#2B140B" stroke-width=".9" stroke-linecap="round"/>
        </g>
        <g id="pd-armL" style="display:none;"></g>
        <g id="pd-elbL" style="display:none;"></g>
        <g id="pd-elbR" style="display:none;"></g>
        <g id="pd-head">
            <g id="pd-earL">
                <path d="M 26 31 C 24 20 27 12 33 11 C 39 12 45 16 47 21 Z" fill="#FFFFFF" stroke="#2B140B" stroke-width="1.6" stroke-linejoin="round"/>
                <path d="M 30 27 C 29 20 31 16 34 15.5 C 38 16 41 18 43 22 Z" fill="#7B3C1F"/>
            </g>
            <g id="pd-earR">
                <path d="M 74 31 C 76 20 73 12 67 11 C 61 12 55 16 53 21 Z" fill="#FFFFFF" stroke="#2B140B" stroke-width="1.6" stroke-linejoin="round"/>
                <path d="M 70 27 C 71 20 69 16 66 15.5 C 62 16 59 18 57 22 Z" fill="#7B3C1F"/>
            </g>
            <path d="M 24 40 C 22 24 34 15 50 15 C 66 15 78 24 76 40 C 78 48 70 54 60 55.5 C 54 57 46 57 40 55.5 C 30 54 22 48 24 40 Z" fill="#F47B3A"/>
            <ellipse cx="40" cy="22" rx="10" ry="4" fill="#FA9A5C" opacity=".55" transform="rotate(-15 40 22)"/>
            <path d="M 26 41 C 24 45 27 51 32 53 C 36 51 37 45 34 41 C 31 39 28 39 26 41 Z" fill="#FFFFFF"/>
            <path d="M 74 41 C 76 45 73 51 68 53 C 64 51 63 45 66 41 C 69 39 72 39 74 41 Z" fill="#FFFFFF"/>
            <path d="M 33 38 C 35 35 41 36 42 41 C 42 47 38 52 33 50 C 29 47 29 41 33 38 Z" fill="#7B3C1F"/>
            <path d="M 67 38 C 65 35 59 36 58 41 C 58 47 62 52 67 50 C 71 47 71 41 67 38 Z" fill="#7B3C1F"/>
            <ellipse cx="50" cy="47" rx="11" ry="7.5" fill="#FFFFFF"/>
            <ellipse cx="39" cy="30.5" rx="3.6" ry="1.7" fill="#FFFFFF" transform="rotate(-12 39 30.5)"/>
            <ellipse cx="61" cy="30.5" rx="3.6" ry="1.7" fill="#FFFFFF" transform="rotate(12 61 30.5)"/>
            <g id="pd-eyeL">
                <circle cx="39" cy="38" r="3.4" fill="#2A1810"/>
                <g id="pd-pupL"><circle cx="40" cy="36.8" r="1.2" fill="#FFFFFF"/><circle cx="37.9" cy="39.4" r=".5" fill="#FFFFFF"/></g>
            </g>
            <g id="pd-eyeR">
                <circle cx="61" cy="38" r="3.4" fill="#2A1810"/>
                <g id="pd-pupR"><circle cx="62" cy="36.8" r="1.2" fill="#FFFFFF"/><circle cx="59.9" cy="39.4" r=".5" fill="#FFFFFF"/></g>
            </g>
            <path id="pd-hapL" d="M 35.5 39.5 Q 39 35 42.5 39.5" fill="none" stroke="#2A1810" stroke-width="2.2" stroke-linecap="round" opacity="0"/>
            <path id="pd-hapR" d="M 57.5 39.5 Q 61 35 64.5 39.5" fill="none" stroke="#2A1810" stroke-width="2.2" stroke-linecap="round" opacity="0"/>
            <path id="pd-slpL" d="M 35.5 37.5 Q 39 41.5 42.5 37.5" fill="none" stroke="#2A1810" stroke-width="2" stroke-linecap="round" opacity="0"/>
            <path id="pd-slpR" d="M 57.5 37.5 Q 61 41.5 64.5 37.5" fill="none" stroke="#2A1810" stroke-width="2" stroke-linecap="round" opacity="0"/>
            <ellipse id="pd-tearL" cx="33" cy="45" rx="1.4" ry="2.2" fill="#70c5ff" opacity="0"/>
            <ellipse id="pd-tearR" cx="67" cy="45" rx="1.4" ry="2.2" fill="#70c5ff" opacity="0"/>
            <circle id="pd-chkL" cx="31.5" cy="48" r="3" fill="#ff7a93" opacity=".35"/>
            <circle id="pd-chkR" cx="68.5" cy="48" r="3" fill="#ff7a93" opacity=".35"/>
            <path d="M 47 42 Q 50 40.8 53 42 Q 51.5 45.2 50 45.2 Q 48.5 45.2 47 42 Z" fill="#2A1810"/>
            <path id="pd-smile" d="M 50 45 L 50 47.5 M 44.5 47.5 Q 47.2 50.5 50 47.5 Q 52.8 50.5 55.5 47.5" fill="none" stroke="#2A1810" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
            <path id="pd-mopen" d="M 45 47 Q 50 46 55 47 Q 55 53 50 53 Q 45 53 45 47 Z" fill="#7A2233" stroke="#2A1810" stroke-width="1.2" opacity="0"/>
            <g clip-path="url(#pdMouthClip)"><ellipse id="pd-tongue" cx="50" cy="51.5" rx="3" ry="1.8" fill="#FF7B93" opacity="0"/></g>
            <path d="M 24 40 C 22 24 34 15 50 15 C 66 15 78 24 76 40 C 78 48 70 54 60 55.5 C 54 57 46 57 40 55.5 C 30 54 22 48 24 40 Z" fill="none" stroke="#2B140B" stroke-width="1.7" stroke-linejoin="round"/>
        </g>
    </g>
    <g id="pd-fx"></g>
    <text id="pd-dizzy" x="50" y="10" text-anchor="middle" font-size="15" opacity="0">💫</text>
    <g font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" fill="#ffffff">
        <text id="pd-z0" x="0" y="0" opacity="0">z</text>
        <text id="pd-z1" x="0" y="0" opacity="0">z</text>
        <text id="pd-z2" x="0" y="0" opacity="0">Z</text>
    </g>
</svg>'''

# (teks lama, teks baru) untuk script maskot
REPLACEMENTS = [
    ("' 64 76)');",
     "' 28 82)');"),
    ("rotate(' + f(stepL) + ' 31 82)",
     "rotate(' + f(stepL) + ' 41 67)"),
    ("var waveAng = -35 + Math.sin(s.time * 11) * 20 * s.waveAmt;",
     "var waveAng = -45 + Math.sin(s.time * 11) * 18 * s.waveAmt;"),
    ("rotate(' + f(waveAng) + ' 41 62)",
     "rotate(' + f(waveAng) + ' 59 67)"),
    ("rotate(' + f(stepR) + ' 41 82)",
     "rotate(' + f(stepR) + ' 59 67)"),
    ("rotate(' + f(hr) + ' 41 48)",
     "rotate(' + f(hr) + ' 50 52)"),
    ("rotate(' + f(-s.earA) + ' 25 28)",
     "rotate(' + f(-s.earA) + ' 36 24)"),
    ("rotate(' + f(s.earA) + ' 57 28)",
     "rotate(' + f(s.earA) + ' 64 24)"),
    ("'translate(34 38) scale(1 ' + f(open) + ') translate(-34 -38)'",
     "'translate(39 38) scale(1 ' + f(open) + ') translate(-39 -38)'"),
    ("'translate(48 38) scale(1 ' + f(open) + ') translate(-48 -38)'",
     "'translate(61 38) scale(1 ' + f(open) + ') translate(-61 -38)'"),
    ("f(s.time * 360) + ' 41 12)'",
     "f(s.time * 360) + ' 50 12)'"),
    ("f(56 + Math.sin(age * 6) * 3 + age * 8)",
     "f(68 + Math.sin(age * 6) * 3 + age * 8)"),
    ("p.x = 41 + Math.cos(a) * 14;",
     "p.x = 50 + Math.cos(a) * 14;"),
]


def main():
    try:
        with open(PATH, "r", encoding="utf-8") as fh:
            html = fh.read()
    except FileNotFoundError:
        sys.exit(f"File '{PATH}' tidak ditemukan. Jalankan skrip di folder yang sama dengan index.html.")

    # 1) Ganti SVG maskot di dalam #pd-walker
    w = html.find('id="pd-walker"')
    a = html.find('<svg class="pd-svg"', w) if w != -1 else -1
    b = html.find("</svg>", a) if a != -1 else -1
    if a == -1 or b == -1:
        sys.exit("SVG maskot (#pd-walker) tidak ditemukan. Tidak ada yang diubah.")
    html = html[:a] + NEW_SVG + html[b + len("</svg>"):]
    print("[OK] SVG maskot diganti ke versi 2")

    # 2) Sesuaikan titik putar di script
    for old, new in REPLACEMENTS:
        n = html.count(old)
        if n == 0:
            print(f"[LEWAT] sudah diubah / tidak ditemukan: {old[:55]}...")
            continue
        html = html.replace(old, new)
        print(f"[OK] {n}x  {old[:55]}...")

    shutil.copyfile(PATH, PATH + ".bak")
    with open(PATH, "w", encoding="utf-8") as fh:
        fh.write(html)
    print(f"\nSelesai. Cadangan asli: {PATH}.bak")


if __name__ == "__main__":
    main()

