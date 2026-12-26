#!/usr/bin/env python3
"""Build the unified Fizika UNIRI 1st-Semester PWA Hub into ./site/."""
import glob
import hashlib
import os
import re
import shutil
import struct
import subprocess
import sys
import zlib

HUB_DIR = os.path.dirname(os.path.abspath(__file__))
WORKSPACE_DIR = os.path.dirname(HUB_DIR)
SITE_DIR = os.path.join(HUB_DIR, "site")


def find_app_dir(folder_name):
    """Locate the web app/ directory (containing index.html) inside a sibling course folder."""
    base = os.path.join(WORKSPACE_DIR, folder_name)
    candidates = [os.path.join(base, "app")] + sorted(glob.glob(os.path.join(base, "*", "app")))
    for candidate in candidates:
        if os.path.isfile(os.path.join(candidate, "index.html")):
            return candidate
    raise FileNotFoundError(f"Could not find web app directory (with index.html) under {base}")


SUBJECTS = [
    ("la1", os.path.join(WORKSPACE_DIR, "Linearna_Algebra_1"), find_app_dir("Linearna_Algebra_1")),
    ("ma1", os.path.join(WORKSPACE_DIR, "Matematicka_Analiza_1"), find_app_dir("Matematicka_Analiza_1")),
    ("fiz1", os.path.join(WORKSPACE_DIR, "Fizika_1"), find_app_dir("Fizika_1")),
    ("om", os.path.join(WORKSPACE_DIR, "Osnove_Matematike"), find_app_dir("Osnove_Matematike")),
    ("cpp", None, find_app_dir("Programming")),
]

def write_png_badge(path, size, bg_rgb=(37, 99, 235)):
    """Pure-Python crisp rounded-square PNG icon with white U1 monogram."""
    w = h = size
    r = int(size * 0.22)
    rows = []
    # Simple geometric white 'U' + '1' strokes in normalized [0..1]
    for y in range(h):
        row = bytearray([0])
        ny = y / h
        for x in range(w):
            nx = x / w
            # Rounded corner alpha
            dx = max(r - x, 0, x - (w - 1 - r))
            dy = max(r - y, 0, y - (h - 1 - r))
            inside = (dx * dx + dy * dy) <= r * r
            if not inside:
                row.extend((0, 0, 0, 0))
                continue
            # Subtle vertical gradient
            t = ny * 0.25
            cr = max(0, min(255, int(bg_rgb[0] * (1 - t) + 15 * t)))
            cg = max(0, min(255, int(bg_rgb[1] * (1 - t) + 23 * t)))
            cb = max(0, min(255, int(bg_rgb[2] * (1 - t) + 42 * t)))
            # Draw crisp white 'U' (left) and '1' (right)
            in_u = (
                (0.20 <= nx <= 0.29 and 0.26 <= ny <= 0.68) or
                (0.45 <= nx <= 0.54 and 0.26 <= ny <= 0.68) or
                (0.20 <= nx <= 0.54 and 0.63 <= ny <= 0.74)
            )
            in_one = (
                (0.68 <= nx <= 0.77 and 0.26 <= ny <= 0.74) or
                (0.61 <= nx <= 0.72 and 0.28 <= ny <= 0.36) or
                (0.61 <= nx <= 0.83 and 0.66 <= ny <= 0.74)
            )
            if in_u or in_one:
                row.extend((255, 255, 255, 255))
            else:
                row.extend((cr, cg, cb, 255))
        rows.append(bytes(row))
    raw = b"".join(rows)
    def chunk(tag, data):
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", zlib.crc32(tag + data) & 0xffffffff)
    ihdr = struct.pack("!IIBBBBB", w, h, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)

def get_build_version():
    """Return ('v<count> (<short_hash>)', '<short_hash>') from git, or fallback."""
    try:
        cnt = subprocess.check_output(["git", "rev-list", "--count", "HEAD"], cwd=HUB_DIR, text=True).strip()
        sha = subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=HUB_DIR, text=True).strip()
        return f"v{cnt} ({sha})", sha
    except Exception:
        return "v0 (local)", "local"

def main():
    build_ver, build_sha = get_build_version()
    print(f"Building Fizika UNIRI Hub {build_ver} ...")

    # 1. Refresh tutorials_data.js for the 4 new subjects
    for slug, proj_root, _ in SUBJECTS:
        if proj_root:
            script = os.path.join(proj_root, "build_app.py")
            if os.path.exists(script):
                subprocess.run([sys.executable, script], cwd=proj_root, check=True)

    # 2. Prepare site/ cleanly without removing the root directory (avoids Google Drive rmtree race)
    os.makedirs(SITE_DIR, exist_ok=True)
    for entry in os.listdir(SITE_DIR):
        p = os.path.join(SITE_DIR, entry)
        if os.path.isdir(p):
            shutil.rmtree(p, ignore_errors=True)
        else:
            try:
                os.remove(p)
            except OSError:
                pass

    # Copy shared local XP bridge (with injected build version) — zero auth / zero tracking
    with open(os.path.join(HUB_DIR, "hub_xp_bridge.js"), "r", encoding="utf-8") as f:
        bridge_js = f.read().replace("__BUILD_VERSION__", build_ver)
    with open(os.path.join(SITE_DIR, "hub_xp_bridge.js"), "w", encoding="utf-8") as f:
        f.write(bridge_js)

    # Copy local static assets (e.g. click-to-play video poster thumbnails for offline PWA cache)
    assets_src = os.path.join(HUB_DIR, "assets")
    assets_dst = os.path.join(SITE_DIR, "assets")
    bundled_assets = []
    if os.path.isdir(assets_src):
        os.makedirs(assets_dst, exist_ok=True)
        for fname in sorted(os.listdir(assets_src)):
            src_f = os.path.join(assets_src, fname)
            if os.path.isfile(src_f):
                shutil.copy2(src_f, os.path.join(assets_dst, fname))
                bundled_assets.append(f"./assets/{fname}")

    # Copy each subject's app/ into site/<slug>/ and inject hub_xp_bridge.js
    bridge_tag = '<script src="../hub_xp_bridge.js"></script>\n</body>'
    for slug, _, app_dir in SUBJECTS:
        dst = os.path.join(SITE_DIR, slug)
        os.makedirs(dst, exist_ok=True)
        for fname in os.listdir(app_dir):
            if fname.endswith(".apk"):
                continue
            src_f = os.path.join(app_dir, fname)
            dst_f = os.path.join(dst, fname)
            if os.path.isfile(src_f):
                if fname.endswith(".html"):
                    with open(src_f, "r", encoding="utf-8") as f:
                        html = f.read()
                    if "hub_xp_bridge.js" not in html:
                        html = html.replace("</body>", bridge_tag, 1)
                    with open(dst_f, "w", encoding="utf-8") as f:
                        f.write(html)
                else:
                    shutil.copy2(src_f, dst_f)
        print(f"Packaged subject: {slug} -> {dst}")

    # 3. Build site/index.html from START_OVDJE.html with rewritten relative paths + PWA manifest/SW
    with open(os.path.join(WORKSPACE_DIR, "START_OVDJE.html"), "r", encoding="utf-8") as f:
        hub_html = f.read()

    rewrites = [
        (r"\./Linearna_Algebra_1/[^/\"']+/app/", "./la1/"),
        (r"\./Matematicka_Analiza_1/[^/\"']+/app/", "./ma1/"),
        (r"\./Fizika_1/[^/\"']+/app/", "./fiz1/"),
        (r"\./Osnove_Matematike/[^/\"']+/app/", "./om/"),
        (r"\./Programming/[^/\"']+/app/", "./cpp/"),
        (r"\./Mikula_UNIRI_Hub/assets/", "./assets/"),
    ]
    for pattern, repl in rewrites:
        hub_html = re.sub(pattern, repl, hub_html)

    pwa_head = """<meta name="theme-color" content="#2563eb">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<link rel="manifest" href="./manifest.json">
<link rel="icon" type="image/png" href="./icon-192.png">
<link rel="apple-touch-icon" href="./icon-192.png">
</head>"""
    hub_html = hub_html.replace("</head>", pwa_head, 1)

    hub_html = hub_html.replace("__BUILD_VERSION__", build_ver)
    hub_html = re.sub(
        r'<div class="merlin-box" id="merlinBox">[\s\S]*?</div>',
        '<div class="merlin-box" id="merlinBox"><strong>📥 Imaš stare kolokvije, zadatke s vježbi ili prijedlog?</strong> <button type="button" onclick="window.openFizikaFeedback && window.openFizikaFeedback(\'exam_material\')" style="border:none;background:transparent;color:inherit;font:inherit;font-weight:800;text-decoration:underline;cursor:pointer;padding:0;">Javi nam ovdje u 1 klik</button> pa ćemo ih ubaciti u kvizove i simulacije za cijelu generaciju!</div>',
        hub_html,
        count=1,
    )

    with open(os.path.join(SITE_DIR, "hub_xp_bridge.js"), "rb") as f:
        br_hash = hashlib.md5(f.read()).hexdigest()[:8]

    hub_html = re.sub(
        r"\./[^/\"']+/site/hub_xp_bridge\.js",
        f"./hub_xp_bridge.js?v={br_hash}",
        hub_html,
    )

    sw_reg = """<script>
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
</script>
</body>"""
    hub_html = hub_html.replace("</body>", sw_reg, 1)

    with open(os.path.join(SITE_DIR, "index.html"), "w", encoding="utf-8") as f:
        f.write(hub_html)

    # 4. Write unified manifest.json, network-first sw.js, and icons
    manifest = """{
  "name": "Fizika UNIRI — 1. godina",
  "short_name": "Fizika UNIRI",
  "description": "Svi predmeti 1. semestra Fizike (LA1, MA1, Fizika 1, C++, OM) — vizualni tutorijali, laboratoriji, kvizovi i kolokviji (100% lokalno i offline, bez prijave i praćenja).",
  "start_url": "./index.html",
  "display": "standalone",
  "orientation": "portrait-primary",
  "background_color": "#f6f7fb",
  "theme_color": "#2563eb",
  "icons": [
    { "src": "./icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable" },
    { "src": "./icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ]
}
"""
    with open(os.path.join(SITE_DIR, "manifest.json"), "w", encoding="utf-8") as f:
        f.write(manifest)

    core_list = ['./', './index.html', './manifest.json', './hub_xp_bridge.js', './icon-192.png', './icon-512.png'] + bundled_assets
    core_js = "[" + ", ".join(f"'{p}'" for p in core_list) + "]"
    sw = """const CACHE_NAME = 'fizika-uniri-hub-__BUILD_SHA__';
const CORE = __CORE_LIST__;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Cache-first for KaTeX CDN assets so math renders offline
  if (url.hostname.includes('jsdelivr.net')) {
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        const cp = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(e.request, cp));
        return res;
      }))
    );
    return;
  }
  // Never intercept cross-origin embeds (e.g. youtube-nocookie.com on explicit Play click)
  if (url.origin !== self.location.origin) return;
  // Network-first for app files so every GitHub Pages push auto-updates on student devices
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res && res.status === 200) {
        const cp = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(e.request, cp));
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
"""
    with open(os.path.join(SITE_DIR, "sw.js"), "w", encoding="utf-8") as f:
        f.write(sw.replace("__BUILD_SHA__", build_sha).replace("__CORE_LIST__", core_js))

    write_png_badge(os.path.join(SITE_DIR, "icon-192.png"), 192)
    write_png_badge(os.path.join(SITE_DIR, "icon-512.png"), 512)
    print("Hub build complete ->", SITE_DIR)

if __name__ == "__main__":
    main()
