// Fizika UNIRI Hub — Cross-Subject Automatic XP & Streak Bridge
// Shares `fizika_hub_state_v1` across all 5 subject apps on the same origin.
(function () {
  const STATE_KEY = 'fizika_hub_state_v1';
  const DAILY_GOAL = 30;
  const BUILD_VERSION = '__BUILD_VERSION__';
  const SUPABASE_URL = 'https://uxbclscnucbxqdvhxali.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_fC7Dcvwc2RO5-ieBQebB6A_VIOhf0Ap';
  window.FIZIKA_BUILD = BUILD_VERSION;

  function safeGet(k) {
    try { return window.__safeStore ? window.__safeStore.getItem(k) : window.localStorage.getItem(k); } catch (e) { return null; }
  }
  function safeSet(k, v) {
    try {
      if (window.__safeStore) window.__safeStore.setItem(k, v);
      else window.localStorage.setItem(k, v);
    } catch (e) {}
  }
  function isoDay(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function showToast(msg) {
    let el = document.getElementById('hubXpToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'hubXpToast';
      el.style.cssText = 'position:fixed;top:14px;right:14px;z-index:99999;background:#15803d;color:#fff;padding:10px 16px;border-radius:12px;font:700 14px/1.3 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,0.22);opacity:0;transform:translateY(-8px);transition:all 0.25s ease;pointer-events:none;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; });
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(-8px)'; }, 2600);
  }

  function awardHubXP(amount, label, dedupKey) {
    let st = { xpByDay: {}, frozenDays: {}, freezes: 1, totalXp: 0, dailyQDone: {}, lastFreezeGrantStreak: 0, awardedKeys: {} };
    try {
      const raw = safeGet(STATE_KEY);
      if (raw) st = Object.assign(st, JSON.parse(raw));
    } catch (e) {}
    if (!st.awardedKeys) st.awardedKeys = {};
    const tk = isoDay(new Date());
    if (dedupKey) {
      const fullKey = tk + ':' + dedupKey;
      if (st.awardedKeys[fullKey]) return;
      st.awardedKeys[fullKey] = true;
    }
    st.xpByDay[tk] = (st.xpByDay[tk] || 0) + amount;
    st.totalXp = (st.totalXp || 0) + amount;
    delete st.justFroze;
    safeSet(STATE_KEY, JSON.stringify(st));
    const todayXp = st.xpByDay[tk];
    const extra = todayXp >= DAILY_GOAL ? ' · 🎉 Dnevni cilj!' : ` (${todayXp}/${DAILY_GOAL} XP)`;
    showToast(`⭐ +${amount} XP · ${label}${extra}`);
  }

  window.fizikaAwardXP = awardHubXP;

  // Auto-detect study milestones across all 5 apps (tutorials, quizzes, kolokvij)
  document.addEventListener('click', function (e) {
    const btn = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    const txt = (btn.textContent || '').toLowerCase();
    const id = (btn.id || '').toLowerCase();
    const path = location.pathname || '';

    // 1. Marked a tutorial as read (+15 XP once per tutorial per day)
    if ((id.includes('done') || id.includes('read') || txt.includes('označi pročitano') || txt.includes('pročitano')) && !txt.includes('✓')) {
      const title = (document.querySelector('h1, #tutHeaderTitle, #readerTitle') || {}).textContent || path;
      awardHubXP(15, 'Pročitana lekcija', 'tut:' + title.slice(0, 40));
    }
    // 2. Checked / submitted a quiz (+10 XP once per quiz click-group)
    else if (txt.includes('provjeri') || txt.includes('predaj') || txt.includes('završi kviz') || txt.includes('ocjeni')) {
      if (path.includes('kolokvij')) {
        awardHubXP(25, 'Kolokvij trening', 'kol:' + path + ':' + Math.floor(Date.now() / 60000));
      } else if (path.includes('kviz')) {
        awardHubXP(10, 'Riješen kviz', 'kviz:' + path + ':' + Math.floor(Date.now() / 60000));
      }
    }
  }, true);

  function getPageRef() {
    const parts = (location.pathname || '').split('/').filter(Boolean);
    const last = parts[parts.length - 1] || 'index.html';
    const prev = parts[parts.length - 2] || '';
    const knownSubjs = ['la1', 'ma1', 'fiz1', 'om', 'cpp'];
    const isSubj = knownSubjs.includes(prev.toLowerCase());
    if (!isSubj) {
      return { isHub: true, tag: 'HUB', heading: 'Početna ploča' };
    }
    const file = last.replace('.html', '');
    const subj = prev.toUpperCase();
    const pageCode = file === 'index' ? 'TUT' : (file === 'interaktivno' ? 'LAB' : (file === 'kvizovi' ? 'KVIZ' : (file === 'kolokvij_simulacija' ? 'KOL' : file.toUpperCase())));
    const heading = ((document.querySelector('#tutHeaderTitle, #readerTitle, .md-body h1, h1') || {}).textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80);
    return { isHub: false, tag: `${subj}/${pageCode}`, heading };
  }

  function openFeedbackModal(defaultCat) {
    const existing = document.getElementById('fizikaFbOverlay');
    if (existing) existing.remove();
    const ref = getPageRef();
    const overlay = document.createElement('div');
    overlay.id = 'fizikaFbOverlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,0.58);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(3px);';
    overlay.innerHTML = `
      <div style="background:#ffffff;color:#0f172a;width:100%;max-width:440px;border-radius:16px;padding:18px 20px;box-shadow:0 16px 40px rgba(0,0,0,0.28);font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;position:relative;">
        <button id="fbClose" type="button" aria-label="Zatvori" style="position:absolute;top:10px;right:12px;border:none;background:transparent;color:#64748b;font-size:1.1rem;cursor:pointer;padding:4px 6px;">✕</button>
        <h3 style="margin:0 0 4px;font-size:1.05rem;">🐛 Prijavi grešku ili prijedlog</h3>
        <div style="font-size:0.76rem;color:#64748b;margin-bottom:8px;font-family:monospace;">${BUILD_VERSION} · [${ref.tag}]${ref.heading ? ' · ' + ref.heading.replace(/</g, '&lt;') : ''}</div>
        <div style="font-size:0.76rem;color:#15803d;margin-bottom:12px;">🔒 Anonimno — ne traži prijavu ni e-mail; šalje se samo kad klikneš Pošalji.</div>
        <form id="fbForm" style="display:grid;gap:10px;">
          <select id="fbCat" style="padding:8px 10px;border-radius:9px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:0.88rem;font-weight:600;">
            <option value="typo">✏️ Greška u zadatku / formuli / tekstu</option>
            <option value="bug">🐛 Tehnička greška (nešto ne radi)</option>
            <option value="idea">💡 Prijedlog za poboljšanje</option>
            <option value="exam_material">📄 Imam stare kolokvije / bilješke</option>
          </select>
          <textarea id="fbMsg" required minlength="3" maxlength="2000" rows="4" placeholder="Ukratko opiši što si primijetio/la (npr. krivi predznak u 3. zadatku, gumb ne reagira, koji je predmet za priloženi kolokvij...)" style="padding:9px 11px;border-radius:9px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font:inherit;font-size:0.88rem;resize:vertical;"></textarea>
          <label style="display:block;font-size:0.8rem;color:#475569;font-weight:600;">
            📎 Priloži datoteku (neobavezno — PDF ili fotka, maks. 15 MB):
            <input id="fbFile" type="file" accept=".pdf,image/jpeg,image/png,image/webp" style="display:block;margin-top:5px;width:100%;font-size:0.82rem;color:#0f172a;">
          </label>
          <div id="fbStatus" style="font-size:0.82rem;display:none;"></div>
          <button id="fbSubmit" type="submit" style="padding:10px 14px;border-radius:10px;border:none;background:#2563eb;color:#fff;font-weight:700;font-size:0.9rem;cursor:pointer;">Pošalji prijavu</button>
        </form>
      </div>
    `;
    let pointerDownOnOverlay = false;
    overlay.addEventListener('pointerdown', (e) => { pointerDownOnOverlay = (e.target === overlay); });
    overlay.addEventListener('click', (e) => { if (pointerDownOnOverlay && e.target === overlay) overlay.remove(); pointerDownOnOverlay = false; });
    document.body.appendChild(overlay);
    if (defaultCat) {
      const sel = document.getElementById('fbCat');
      if (sel) sel.value = defaultCat;
    }
    document.getElementById('fbClose').onclick = () => overlay.remove();
    document.getElementById('fbMsg').focus();

    document.getElementById('fbForm').onsubmit = async (e) => {
      e.preventDefault();
      const btn = document.getElementById('fbSubmit');
      const stEl = document.getElementById('fbStatus');
      const category = document.getElementById('fbCat').value;
      const message = document.getElementById('fbMsg').value.trim();
      const fileInput = document.getElementById('fbFile');
      const file = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
      if (message.length < 3) return;
      if (file && file.size > 15 * 1024 * 1024) {
        stEl.style.display = 'block';
        stEl.style.color = '#b91c1c';
        stEl.textContent = 'Datoteka je prevelika (maksimum je 15 MB).';
        return;
      }
      btn.disabled = true;
      btn.textContent = file ? 'Učitavam datoteku...' : 'Šaljem...';
      stEl.style.display = 'none';

      let attachmentPath = '';
      try {
        if (file) {
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
          const day = isoDay(new Date());
          const rand = Math.random().toString(36).slice(2, 10);
          attachmentPath = `${day}/${rand}_${safeName}`;
          const upRes = await fetch(`${SUPABASE_URL}/storage/v1/object/student-uploads/${attachmentPath}`, {
            method: 'POST',
            headers: {
              'apikey': SUPABASE_KEY,
              'Content-Type': file.type || 'application/octet-stream',
              'x-upsert': 'false'
            },
            body: file
          });
          if (!upRes.ok) throw new Error('Upload HTTP ' + upRes.status);
          btn.textContent = 'Spremam prijavu...';
        }
        const payload = {
          category,
          message,
          build_version: BUILD_VERSION,
          page_tag: ref.tag,
          section_heading: ref.heading || '',
          page_url: (location.href || '').slice(0, 500),
          device_info: `${window.innerWidth}x${window.innerHeight} · ${(navigator.userAgent || '').slice(0, 140)}`,
          attachment_path: attachmentPath,
          status: 'new'
        };
        const res = await fetch(`${SUPABASE_URL}/rest/v1/feedback_reports`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_KEY,
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        overlay.remove();
        showToast(file ? '✅ Hvala! Prijava i datoteka su spremljene.' : '✅ Hvala! Prijava je spremljena u bazu.');
      } catch (err) {
        stEl.style.display = 'block';
        stEl.style.color = '#b91c1c';
        stEl.textContent = 'Slanje nije uspjelo (provjeri internet ili tip datoteke: PDF/JPG/PNG) — pokušaj ponovno.';
        btn.disabled = false;
        btn.textContent = 'Pokušaj ponovno';
      }
    };
  }
  window.openFizikaFeedback = openFeedbackModal;

  // Add subtle floating "🏠 Hub" + "🐛" report pill on top-level subject pages (not on Hub or inside iframes)
  window.addEventListener('DOMContentLoaded', function () {
    if (window.self !== window.top) return;
    const ref = getPageRef();
    if (ref.isHub) return;
    if (document.getElementById('hubBackPill')) return;
    const wrap = document.createElement('div');
    wrap.id = 'hubBackPill';
    wrap.style.cssText = 'position:fixed;bottom:74px;right:12px;z-index:9999;display:flex;gap:6px;align-items:center;';

    const bug = document.createElement('button');
    bug.type = 'button';
    bug.textContent = '🐛';
    bug.title = `Prijavi grešku (${BUILD_VERSION})`;
    bug.style.cssText = 'border:none;cursor:pointer;background:rgba(15,23,42,0.82);color:#fff;padding:7px 9px;border-radius:999px;font:700 12px/1 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,0.22);backdrop-filter:blur(6px);';
    bug.onclick = openFeedbackModal;

    const a = document.createElement('a');
    a.href = '../index.html';
    a.textContent = '🏠 Hub';
    a.title = `Povratak na početnu ploču (${BUILD_VERSION})`;
    a.style.cssText = 'background:rgba(15,23,42,0.88);color:#fff;text-decoration:none;padding:7px 12px;border-radius:999px;font:700 12px/1 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,0.22);backdrop-filter:blur(6px);';

    wrap.appendChild(bug);
    wrap.appendChild(a);
    document.body.appendChild(wrap);
  });
})();
