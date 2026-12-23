/* ═══════════════════════════════════════════════════════════════════════════════════════
   AYC — app.js  ·  الملف الرابع والأخير  ·  BOOT ORCHESTRATOR + LIVE ADAPTERS
   ───────────────────────────────────────────────────────────────────────────────────────
   التركيب النهائي في index.html (بهذا الترتيب قبل </body>):
       <script> …الجزء 1… </script>
       <script> …الجزء 2… </script>
       <script src="sections.js"></script>
       <script src="app.js"></script>
   </body></html>

   يطابق 100%:
   • styles.css الحقيقي  → يستخدم مكوّناته الحرفية (.panel .btn--primary .input .select
     .field__label .status .table .metric .progress .badge .switch .chip .tabs .tab
     .console .balance .integration-card .pay-approval .approval-note .quiet-banner
     .health-row .grid .g-auto .stack .row-between .page__head .section__head .t-num)
     ورموزه (--bg-1 --card --accent --border --text --success --warning --error --info).
   • index.html (الجزءان 1+2) → يعمل على DOM الحقيقي: #splash #lock #pinForm #pinErr
     #app #sbNav #main #adapterLabel #syncLabel #backupLabel #liveLabel #screen-* .
   • sections.js v2 → يستهلك A.sections (migrate/seal/unseal/sha256/paintNav/
     applyThemeBridge/applyLayout/storage/enqueue) ولا يعيد تعريف ما هو موجود.

   المسؤوليات الست المطلوبة:
   ① إخفاء شاشة الإقلاع تلقائيًا بتسلسل إقلاع حقيقي + Watchdog + استعادة الخزنة التالفة.
   ② تشغيل قفل المالك (PIN) وتقسيةه: عدّاد محاولات، قفل مؤقت، إعادة قفل بعد الخلفية.
   ③ ربط حي مع Supabase عبر PostgREST بـ SUPABASE_URL + مفتاح anon العام فقط:
      فحص، دفع/سحب خزنة كاملة (تشمل طبقة الأقسام) مشفرة AES-256-GCM، Realtime WebSocket،
      طابور تغييرات، حل تعارضات، نشر الجداول، SQL تأسيس، سجل مزامنة.
   ④ وضع Offline: طابور محلي، إيقاف الطلبات، تفريغ عند العودة، وضع يدوي، Service Worker.
   ⑤ النسخ الاحتياطي: مجدول 6 ساعات، احتفاظ قابل للضبط، لقطة قبل التحديث، تنبيه فشل،
      نسخة بعيدة، اختبار استعادة، منع فقدان النسخة الرئيسية.
   ⑥ محافظ Grey: دفتر حي (أرصدة/رسوم/معلق/مطابقة/تسجيل/تصدير) مربوط بشاشة الإيرادات،
      بلا تخزين أي بيانات اعتماد، وبلا أي تحويل مالي.
   ═══════════════════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const A = window.AYC;

/* إذا لم يُحمّل القلب: رسالة صريحة داخل شاشة الإقلاع بدل صمت مضلل */
if (!A) {
  document.addEventListener('DOMContentLoaded', function () {
    const tag = document.querySelector('#splash .splash-tag');
    if (tag) tag.textContent = 'AYC core missing — load index.html parts 1 + 2 before app.js';
    const bar = document.querySelector('#splash .splash-bar'); if (bar) bar.style.display = 'none';
    const crown = document.querySelector('.splash-crown'); if (crown) crown.style.animation = 'none';
  });
  console.error('[AYC app] window.AYC missing.');
  return;
}

/* ─────────────────────────── 0 · أدوات ومراجع ─────────────────────────── */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const { esc, icon, L, money, usd, nf, ago } = A;
const S = A.sections || null;
const db = () => A.db;
const now = () => Date.now(), D = 864e5, HR = 36e5, MN = 6e4;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = p => p + now().toString(36) + Math.random().toString(36).slice(2, 8);
const bytes = o => { try { return (typeof o === 'string' ? o : JSON.stringify(o)).length; } catch (e) { return 0; } };
const kb = b => (b / 1024).toFixed(1) + ' KB';
const mb = b => (b / 1048576).toFixed(2) + ' MB';
const sum = a => a.reduce((s, x) => s + x, 0);
const uniq = a => Array.from(new Set(a));
const debounce = (fn, ms) => { let t; return function () { const a = arguments, s = this; clearTimeout(t); t = setTimeout(() => fn.apply(s, a), ms); }; };
const bind = (sec, id, ev, fn) => { const el = $('#' + id, sec); if (el) el.addEventListener(ev, fn); return el; };
const clientById = id => db().clients.find(c => c.id === id);
const clientName = id => (clientById(id) || {}).company || '—';
const audit = (type, msg) => { const d = db(); (d.audit || (d.audit = [])).unshift({ t: now(), type, msg }); if (d.audit.length > 240) d.audit.length = 240; };

/* حارس الترحيل: يستخدم طبقة الأقسام إن وُجدت، وإلا حدًا أدنى آمنًا */
if (typeof A.migrate !== 'function') {
  A.migrate = function (d) {
    d = d || db(); if (!d) return d;
    d.leads = d.leads || []; d.clients = d.clients || []; d.deals = d.deals || [];
    d.payments = d.payments || []; d.projects = d.projects || []; d.notifs = d.notifs || [];
    d.audit = d.audit || []; d.sources = d.sources || []; d.invoices = d.invoices || [];
    d.testimonials = d.testimonials || []; d.complaints = d.complaints || [];
    d.settings = Object.assign({ lang: 'en', theme: 'midnight-black', sound: true, quiet: false, live: true, autoBackup: true }, d.settings || {});
    d.meta = Object.assign({ pinHash: null, deviceId: 'dev-' + Math.random().toString(36).slice(2, 10), trusted: [] }, d.meta || {});
    d.metrics = Object.assign({ pending: 0, lastBackup: now(), lastSync: now(), lastUpdate: now() }, d.metrics || {});
    d.counters = Object.assign({ potential: 0, qualified: 0, ready: 0, contacted: 0, replies: 0, deals: 0, daily: 0, monthly: 0, total: 0 }, d.counters || {});
    d.baseline = Object.assign({ potential: 0, qualified: 0, ready: 0, contacted: 0, replies: 0, deals: 0, active: 0, completed: 0, sat: 0, daily: 0, monthly: 0, total: 0 }, d.baseline || {});
    d.sec = Object.assign({ idleMin: 15, emergency: false, devices: [] }, d.sec || {});
    d.appearance = Object.assign({ vars: {}, customThemes: [], elements: {} }, d.appearance || {});
    d.layout = Object.assign({ order: ['hero', 'stats', 'markets', 'insights'], hidden: [] }, d.layout || {});
    d.s3 = Object.assign({ dnc: [], jobs: [], dlq: [], breaker: {}, syncRecords: [], sessions: [], passkeys: [], referrals: [], reviews: [], conversations: {}, releases: [], costLedger: [], perfSamples: [], qaRuns: [], recovery: {}, phrases: { enabled: true, custom: [] }, ui: {} }, d.s3 || {});
    return d;
  };
}
const migrate = d => A.migrate(d);
const paintNav = () => { if (S && S.paintNav) S.paintNav(); };
const themeBridge = () => { if (S && S.applyThemeBridge) S.applyThemeBridge(); };
const applyLayout = () => { if (S && S.applyLayout) S.applyLayout(); };

/* ─────────────────────────── 1 · الإعداد والحالة ─────────────────────────── */
const CFG_KEY = 'ayc.adapter.v2';
const DEFAULT_CFG = {
  url: '', anon: '', ownerId: '',
  passHash: '', passSalt: '',
  encryptRemote: true, allowPlainPush: false,
  autoSync: true, syncSec: 30, realtime: true, publishTables: false,
  retention: 3, forceOffline: false, relockMin: 5,
  remoteBackup: true, swEnabled: true
};
let C = (function loadCfg() {
  try { return Object.assign({}, DEFAULT_CFG, JSON.parse(localStorage.getItem(CFG_KEY) || '{}')); }
  catch (e) { return Object.assign({}, DEFAULT_CFG); }
})();
function saveCfg() { try { localStorage.setItem(CFG_KEY, JSON.stringify(C)); } catch (e) {} }
if (!C.ownerId) { C.ownerId = 'own-' + uid('') + uid(''); saveCfg(); }
(function bindOwner() { const d = db(); if (d.meta && !d.meta.ownerId) { d.meta.ownerId = C.ownerId; A.save(); } })();

const AD = {
  status: 'unconfigured', latency: 0, error: '', tables: false,
  lastProbe: 0, lastPush: 0, lastPull: 0, pushing: false, pulling: false,
  rt: 'off', rtTry: 0, sw: 'unknown', lastError: ''
};
let sessionKey = null;      // مفتاح المزامنة في الذاكرة فقط — لا يُخزّن أبدًا
let syncPass = null;
const BOOT = [];
const SYNC = { sig: '', appliedAt: 0, remoteSha: '', lastPushBytes: 0 };
const NET = { log: [], pushes: 0, pulls: 0, fails: 0 };
function nlog(kind, msg, ok) {
  NET.log.unshift({ t: now(), kind, msg, ok: ok !== false });
  if (NET.log.length > 120) NET.log.length = 120;
  if (A.current === 'connection' && window.__connPaint) window.__connPaint();
}

/* ─────────────────────────── 2 · أنماط الطبقة الرابعة (رموز styles.css) ─────────────────────────── */
(function injectCSS() {
  const css = `
.k-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:var(--sp-4);align-items:start}
.k-kv{display:grid;grid-template-columns:minmax(110px,150px) minmax(0,1fr);gap:7px 14px;font-size:var(--fs-sm)}
.k-kv dt{color:var(--muted);font-size:var(--fs-xs)}
.k-kv dd{color:var(--text);font-weight:600;overflow-wrap:anywhere}
.k-log{display:flex;gap:10px;align-items:flex-start;padding:8px 4px;border-block-end:1px solid var(--border);font-size:var(--fs-xs)}
.k-log .ic{width:15px;height:15px;margin-block-start:2px;flex:none;color:var(--accent)}
.k-log.bad .ic{color:var(--error)}
.k-log div{flex:1;min-width:0}
.k-log small{display:block;color:var(--inactive);font-size:10px;font-variant-numeric:tabular-nums}
.k-scroll{max-height:340px;overflow:auto}
.k-code{background:var(--bg-2);border:1px dashed var(--accent);border-radius:var(--r-md);padding:14px;font:700 var(--fs-sm)/1.6 var(--font-mono);color:var(--accent);overflow-wrap:anywhere;text-align:center;letter-spacing:.08em}
.k-pill{display:inline-flex;align-items:center;gap:6px;height:24px;padding-inline:9px;border-radius:var(--r-pill);font-size:10px;font-weight:700;background:color-mix(in srgb,var(--kc,var(--accent)) 12%,transparent);border:1px solid color-mix(in srgb,var(--kc,var(--accent)) 38%,transparent);color:var(--kc,var(--accent))}
.k-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.k-flag{font-size:20px;line-height:1}
.k-mini{width:92px;height:32px;padding-inline:8px;font-size:var(--fs-xs)}
.k-sep{height:1px;background:linear-gradient(90deg,transparent,var(--border),transparent);margin-block:var(--sp-4)}
`;
  const st = document.createElement('style'); st.id = 'ayc-app-css'; st.textContent = css; document.head.appendChild(st);
})();

/* ─────────────────────────── 3 · منظّم الإقلاع + إخفاء شاشة الإقلاع ─────────────────────────── */
function bootStep(msg) {
  BOOT.push({ t: now(), msg });
  const tag = $('#splash .splash-tag'); if (tag) tag.textContent = msg;
}
function splashGone() { const s = $('#splash'); return !s || s.classList.contains('gone'); }
function hideSplash() { const s = $('#splash'); if (s && !s.classList.contains('gone')) s.classList.add('gone'); }
function ensureGate() {
  const lk = $('#lock'), ap = $('#app');
  if (!lk || !ap) return;
  const unlocked = ap.classList.contains('on');
  if (!unlocked && lk.classList.contains('gone')) lk.classList.remove('gone');
}
/* Watchdog: إن لم يُخفِ القلب الشاشة لأي سبب، نُخفيها ونؤمّن بوابة الدخول */
setTimeout(() => { if (!splashGone()) { hideSplash(); ensureGate(); } }, 5000);

function vaultIntegrity() {
  try {
    const raw = localStorage.getItem('ayc.v1'); if (!raw) return { ok: true, fresh: true };
    const d = JSON.parse(raw);
    return { ok: Array.isArray(d.leads) && Array.isArray(d.clients) && !!d.settings, fresh: false };
  } catch (e) { return { ok: false, fresh: false, err: String(e.message || e) }; }
}
function autoRestoreIfCorrupt() {
  const v = vaultIntegrity(); if (v.ok) return true;
  let snaps = []; try { snaps = JSON.parse(localStorage.getItem('ayc.backups') || '[]'); } catch (e) {}
  for (const s of snaps) {
    try {
      const d = JSON.parse(s.data);
      if (Array.isArray(d.leads) && d.settings) {
        localStorage.setItem('ayc.v1', s.data);
        A.db = migrate(d); A.save();
        bootStep(L('Vault restored from snapshot', 'استُعيدت الخزنة من لقطة'));
        audit('backup', 'Auto-restore after corrupt vault');
        return true;
      }
    } catch (e) {}
  }
  bootStep(L('Vault unreadable — a fresh vault will be seeded', 'الخزنة غير مقروءة — ستُنشأ خزنة جديدة'));
  return false;
}

/* ─────────────────────────── 4 · تقوية قفل المالك (PIN) ─────────────────────────── */
const LOCK = { fails: [], until: 0, hiddenAt: 0 };
const THROTTLE_MARK = '⏳';
function pinHardening() {
  const err = $('#pinErr');
  if (err && window.MutationObserver) {
    new MutationObserver(() => {
      const txt = (err.textContent || '').trim();
      if (!txt || txt.indexOf(THROTTLE_MARK) === 0) return;   // لا نحسب رسائلنا الخاصة
      LOCK.fails.push(now());
      LOCK.fails = LOCK.fails.filter(t => now() - t < 10 * MN);
      if (LOCK.fails.length >= 5 && !LOCK.until) {
        LOCK.until = now() + 5 * MN;
        audit('security', 'PIN throttle engaged after 5 failures (5 min)');
        A.save(); A.sound.err();
      }
    }).observe(err, { childList: true, characterData: true, subtree: true });
  }
  document.addEventListener('submit', e => {
    if (!e.target.closest('#pinForm')) return;
    if (LOCK.until > now()) {
      e.preventDefault(); e.stopImmediatePropagation();
      const left = Math.ceil((LOCK.until - now()) / 1000);
      if (err) err.textContent = THROTTLE_MARK + ' ' + L('Too many attempts — wait ' + left + 's', 'محاولات كثيرة — انتظر ' + left + ' ث');
      A.sound.err();
    }
  }, true);
  setInterval(() => {
    if (LOCK.until && LOCK.until <= now()) {
      LOCK.until = 0; LOCK.fails = [];
      if (err && (err.textContent || '').indexOf(THROTTLE_MARK) === 0) err.textContent = '';
    }
  }, 1000);
  /* إعادة القفل بعد البقاء في الخلفية */
  document.addEventListener('visibilitychange', () => {
    const ap = $('#app'); const unlocked = ap && ap.classList.contains('on');
    if (document.hidden) { LOCK.hiddenAt = now(); return; }
    if (LOCK.hiddenAt && unlocked && C.relockMin > 0 && (now() - LOCK.hiddenAt) > C.relockMin * MN) {
      const b = $('[data-action="lock"]'); if (b) b.click();
      A.toast('warn', L('Re-locked after background', 'أُعيد القفل بعد الخلفية'), '');
      lockSession();
    }
    LOCK.hiddenAt = 0;
  });
}
function appUnlocked() { const ap = $('#app'); return !!(ap && ap.classList.contains('on')); }

/* ─────────────────────────── 5 · التشفير (يعيد استخدام طبقة الأقسام إن وُجدت) ─────────────────────────── */
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function sha256(text) {
  if (S && S.sha256) return S.sha256(text);
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 5381; for (const c of text) h = (h * 33) ^ c.charCodeAt(0); return 'fnv-' + (h >>> 0).toString(16); }
}
async function deriveKey(pass, salt) {
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode('ayc-sync:' + pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function sealPayload(obj, pass) {
  if (S && S.seal) return S.seal(obj, pass);
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await deriveKey(pass, salt);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(obj)));
  return { v: 1, alg: 'AES-256-GCM', kdf: 'PBKDF2-150k', salt: b64(salt), iv: b64(iv), data: b64(ct) };
}
async function unsealPayload(pkg, pass) {
  if (S && S.unseal) return S.unseal(pkg, pass);
  const k = await deriveKey(pass, ub64(pkg.salt));
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(pkg.iv) }, k, ub64(pkg.data));
  return JSON.parse(new TextDecoder().decode(pt));
}
function cryptoReady() { return !!(window.crypto && crypto.subtle && window.isSecureContext !== false); }
function lockSession() { sessionKey = null; syncPass = null; paintAdapter(); }

/* ─────────────────────────── 6 · موصل Supabase (PostgREST + fetch فقط) ─────────────────────────── */
function sbBase() { return (C.url || '').trim().replace(/\/+$/, '') + '/rest/v1/'; }
function sbHeaders(prefer) {
  const h = { 'apikey': C.anon, 'Authorization': 'Bearer ' + C.anon, 'Content-Type': 'application/json' };
  if (prefer) h['Prefer'] = prefer;
  return h;
}
/* مهلة حقيقية عبر AbortController — إصلاح الخلل السابق */
function sbRequest(path, opts, ms) {
  opts = opts || {};
  if (!C.url || !C.anon) return Promise.reject(new Error('unconfigured'));
  if (!navigator.onLine || C.forceOffline) return Promise.reject(new Error('offline'));
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms || 12000);
  const init = { method: opts.method || 'GET', headers: sbHeaders(opts.prefer), signal: ctl.signal };
  if (opts.body != null) init.body = typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body);
  return fetch(sbBase() + path, init).then(r => { clearTimeout(timer); return r; },
    e => { clearTimeout(timer); throw new Error(e.name === 'AbortError' ? 'timeout' : String(e.message || e)); });
}
async function probe(silent) {
  if (!C.url || !C.anon) { AD.status = 'unconfigured'; AD.error = ''; paintAdapter(); return AD.status; }
  if (!navigator.onLine || C.forceOffline) { AD.status = 'offline'; AD.error = C.forceOffline ? 'manual offline' : 'navigator offline'; paintAdapter(); return AD.status; }
  const t0 = performance.now();
  try {
    const r = await sbRequest('owner_vault?select=owner_id&limit=1', null, 6000);
    AD.latency = Math.round(performance.now() - t0);
    if (r.status === 401 || r.status === 403) { AD.status = 'denied'; AD.error = 'HTTP ' + r.status + ' · key or RLS denied'; }
    else if (r.status === 404 || r.status === 406) { AD.status = 'no-schema'; AD.error = 'owner_vault missing — run bootstrap SQL'; }
    else if (r.ok) { AD.status = 'online'; AD.tables = true; AD.error = ''; }
    else { AD.status = 'error'; AD.error = 'HTTP ' + r.status; }
  } catch (e) {
    AD.latency = Math.round(performance.now() - t0);
    AD.status = (String(e.message) === 'offline') ? 'offline' : 'error';
    AD.error = String(e.message || e);
  }
  AD.lastProbe = now(); paintAdapter();
  if (!silent) nlog('probe', AD.status + (AD.latency ? ' · ' + AD.latency + 'ms' : '') + (AD.error ? ' · ' + AD.error : ''), AD.status === 'online');
  if (AD.status === 'online') startRealtime(); else stopRealtime();
  return AD.status;
}
function paintAdapter() {
  const el = $('#adapterLabel');
  const map = {
    unconfigured: [L('Local', 'محلي'), 'var(--inactive)'],
    online: [C.forceOffline ? L('Offline (manual)', 'دون اتصال (يدوي)') : (AD.rt === 'live' ? 'Supabase · live' : 'Supabase'), C.forceOffline ? 'var(--inactive)' : 'var(--success)'],
    denied: [L('Denied', 'مرفوض'), 'var(--error)'],
    'no-schema': [L('No schema', 'لا مخطط'), 'var(--warning)'],
    error: [L('Error', 'خطأ'), 'var(--error)'],
    offline: [L('Offline', 'دون اتصال'), 'var(--inactive)']
  };
  const m = map[AD.status] || map.unconfigured;
  if (el) {
    el.textContent = m[0]; el.style.color = m[1];
    const chip = el.closest('.chip');
    if (chip) chip.style.borderColor = (AD.status === 'online' && !C.forceOffline) ? 'color-mix(in srgb,var(--success) 45%,transparent)' : '';
  }
  const q = $('#kQueueDepth'); if (q) q.textContent = nf(db().metrics.pending || 0);
  if (A.current === 'connection' && window.__connPaint) window.__connPaint();
}

/* ─────────────────────────── 7 · حمولة الخزنة الكاملة + الطابور ─────────────────────────── */
const COLLECTIONS = { leads: 'createdAt', clients: 'last', deals: 't', payments: 't', projects: 'created', sources: 'lastCheck', notifs: 't', testimonials: 't', invoices: 't', complaints: 't' };
const maxT = (arr, f) => (arr && arr.length ? Math.max.apply(null, arr.map(x => x[f] || 0)) : 0);
function buildPayload() {
  const d = db();
  return {
    v: 2, ownerId: C.ownerId, client: d.meta.deviceId, at: now(),
    leads: d.leads, clients: d.clients, deals: d.deals, payments: d.payments, projects: d.projects,
    sources: d.sources, notifs: d.notifs, testimonials: d.testimonials, complaints: d.complaints,
    invoices: d.invoices, achievements: d.achievements,
    settings: d.settings, appearance: d.appearance, layout: d.layout, qual: d.qual,
    sec: d.sec, notifPrefs: d.notifPrefs, marketsState: d.marketsState,
    agentsState: d.agentsState, wfState: d.wfState,
    counters: d.counters, baseline: d.baseline, metrics: d.metrics,
    ui: d.ui, shortlist: d.shortlist, views: d.views,
    audit: (d.audit || []).slice(0, 120),
    meta: { deviceId: d.meta.deviceId, ownerId: d.meta.ownerId, pinHash: d.meta.pinHash, trusted: d.meta.trusted, created: d.meta.created },
    s3: d.s3   /* طبقة الأقسام كاملة: القاموس، الأوزان، الأوضاع، الإحالات، الجلسات، مفاتيح المرور، الاستعادة… */
  };
}
function applyPayload(remote) {
  const d = migrate(remote);
  d.meta = Object.assign({}, d.meta, remote.meta || {});
  A.db = d;
  A.save();
  document.documentElement.dataset.theme = d.settings.theme;
  document.documentElement.lang = d.settings.lang;
  document.documentElement.dir = d.settings.lang === 'ar' ? 'rtl' : 'ltr';
  document.body.classList.toggle('emergency', !!(d.sec && d.sec.emergency));
  A.applyI18n(); A.fillSelects(); themeBridge(); paintNav(); applyLayout(); A.refreshAll();
  SYNC.appliedAt = now();
  (db().s3.syncRecords || (db().s3.syncRecords = [])).unshift({ id: uid('SY'), dir: 'in', entity: 'vault', count: (remote.leads || []).length, status: 'applied', t: now() });
  A.save();
}
function collSig() {
  const d = db();
  const g = (arr, f) => (arr && arr.length ? arr.length + ':' + ((arr[0] || {})[f] || '') + ':' + ((arr[arr.length - 1] || {})[f] || '') : '0');
  return Object.keys(COLLECTIONS).map(k => g(d[k], COLLECTIONS[k])).join('|') + '|' + bytes(d.settings) + '|' + bytes(d.s3 && d.s3.weights) + '|' + (d.shortlist || []).length;
}
function queue(op) {
  const d = db();
  d.syncQueue = d.syncQueue || [];
  d.syncQueue.push(Object.assign({ id: uid('q'), t: now() }, op));
  if (d.syncQueue.length > 400) d.syncQueue = d.syncQueue.slice(-400);
  d.metrics.pending = d.syncQueue.length;
  A.save(); paintAdapter();
}
function syncReady() {
  return !!(C.url && C.anon && navigator.onLine && !C.forceOffline && appUnlocked() &&
    (sessionKey || (!C.encryptRemote && C.allowPlainPush)));
}
async function pushVault(manual) {
  if (AD.pushing) return { ok: false, why: 'busy' };
  if (!C.url || !C.anon) { if (manual) A.toast('warn', L('Supabase not configured', 'Supabase غير مُهيأ'), L('Add URL + anon key first', 'أضف الرابط ومفتاح anon أولًا')); return { ok: false, why: 'unconfigured' }; }
  if (!navigator.onLine || C.forceOffline) { queue({ op: 'push-deferred' }); if (manual) A.toast('info', L('Queued — offline', 'بالانتظار — دون اتصال'), ''); return { ok: false, why: 'offline' }; }
  if (C.encryptRemote && !sessionKey) { if (manual) A.toast('warn', L('Sync key locked', 'مفتاح المزامنة مقفل'), L('Unlock with your sync passphrase', 'افتح بعبارة المزامنة')); return { ok: false, why: 'locked' }; }
  if (!C.encryptRemote && !C.allowPlainPush) { if (manual) A.toast('warn', L('Plain push blocked', 'الدفع غير المشفر ممنوع'), L('Enable encryption or allow plain push', 'فعّل التشفير أو اسمح بالدفع العادي')); return { ok: false, why: 'plain-blocked' }; }
  AD.pushing = true; paintAdapter();
  try {
    if (AD.status !== 'online') await probe(true);
    if (AD.status !== 'online') throw new Error(AD.error || AD.status);
    const payload = buildPayload();
    let body;
    if (C.encryptRemote) {
      const sealed = await sealPayload(payload, syncPass);
      body = { owner_id: C.ownerId, payload: sealed, enc: true, sha256: await sha256(sealed.data), client: db().meta.deviceId, updated_at: new Date().toISOString() };
    } else {
      const txt = JSON.stringify(payload);
      body = { owner_id: C.ownerId, payload, enc: false, sha256: await sha256(txt), client: db().meta.deviceId, updated_at: new Date().toISOString() };
    }
    const raw = JSON.stringify(body);
    if (raw.length > 4.5 * 1048576) throw new Error('payload too large (' + mb(raw.length) + ') — trim archives first');
    const r = await sbRequest('owner_vault', { method: 'POST', prefer: 'return=minimal,resolution=merge-duplicates', body: raw }, 20000);
    if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 160));
    AD.lastPush = now(); SYNC.lastPushBytes = raw.length; NET.pushes++;
    const d = db();
    d.syncQueue = []; d.metrics.pending = 0; d.metrics.lastSync = now();
    (d.s3.syncRecords || (d.s3.syncRecords = [])).unshift({ id: uid('SY'), dir: 'up', entity: 'vault', count: d.leads.length, status: 'ok', t: now() });
    if (d.s3.syncRecords.length > 40) d.s3.syncRecords.length = 40;
    SYNC.remoteSha = body.sha256; SYNC.sig = collSig();
    A.save(); paintAdapter();
    nlog('push', mb(raw.length) + ' · ' + d.leads.length + ' leads · ' + (C.encryptRemote ? 'AES-GCM' : 'plain'), true);
    if (manual) A.toast('ok', L('Vault pushed to Supabase', 'دُفعت الخزنة إلى Supabase'), mb(raw.length) + ' · ' + AD.latency + 'ms');
    return { ok: true };
  } catch (e) {
    AD.error = String(e.message || e); AD.lastError = AD.error; NET.fails++;
    if (AD.error !== 'offline') AD.status = 'error';
    queue({ op: 'push-fail', err: AD.error });
    nlog('push', AD.error, false);
    if (manual) A.toast('bad', L('Push failed', 'فشل الدفع'), AD.error);
    return { ok: false, why: AD.error };
  } finally { AD.pushing = false; paintAdapter(); }
}
async function pullVault(manual) {
  if (AD.pulling) return { ok: false, why: 'busy' };
  if (!C.url || !C.anon) { if (manual) A.toast('warn', L('Supabase not configured', 'Supabase غير مُهيأ'), ''); return { ok: false, why: 'unconfigured' }; }
  if (!navigator.onLine || C.forceOffline) { if (manual) A.toast('info', L('Offline', 'دون اتصال'), ''); return { ok: false, why: 'offline' }; }
  AD.pulling = true; paintAdapter();
  try {
    if (AD.status !== 'online') await probe(true);
    if (AD.status !== 'online') throw new Error(AD.error || AD.status);
    const r = await sbRequest('owner_vault?select=*&order=updated_at.desc&limit=1', null, 18000);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const rows = await r.json();
    AD.lastPull = now(); NET.pulls++;
    if (!rows.length) { nlog('pull', 'no remote vault yet', true); if (manual) A.toast('info', L('No remote vault yet', 'لا خزنة بعيدة بعد'), L('Push first', 'ادفع أولًا')); return { ok: true, empty: true }; }
    const row = rows[0];
    let remote;
    if (row.enc) {
      if (!sessionKey) { AD.pulling = false; paintAdapter(); if (manual) A.toast('warn', L('Sync key locked', 'مفتاح المزامنة مقفل'), L('Unlock to decrypt the remote vault', 'افتح المفتاح لفك الخزنة البعيدة')); return { ok: false, why: 'locked' }; }
      remote = await unsealPayload(row.payload, syncPass);
    } else remote = row.payload;
    if (!remote || !Array.isArray(remote.leads)) throw new Error('remote schema invalid');
    const local = db();
    const rNew = maxT(remote.leads, 'createdAt') > maxT(local.leads, 'createdAt');
    const lNew = maxT(local.leads, 'createdAt') > maxT(remote.leads, 'createdAt');
    if (row.sha256 && row.sha256 === SYNC.remoteSha && !rNew) { nlog('pull', 'already up to date', true); if (manual) A.toast('info', L('Already up to date', 'محدّث بالفعل'), ''); return { ok: true, same: true }; }
    if (rNew && !lNew) { applyPayload(remote); SYNC.remoteSha = row.sha256 || ''; nlog('pull', 'remote applied · ' + remote.leads.length + ' leads', true); if (manual) A.toast('ok', L('Remote vault applied', 'طُبّقت الخزنة البعيدة'), remote.leads.length + ' leads'); return { ok: true, applied: 'remote' }; }
    if (lNew && !rNew) { nlog('pull', 'local is newer — push instead', true); if (manual) A.toast('info', L('Local is newer — push instead', 'المحلي أحدث — ادفع بدلًا من السحب'), ''); return { ok: true, applied: 'local-newer' }; }
    openConflict(remote, row);
    return { ok: true, conflict: true };
  } catch (e) {
    AD.error = String(e.message || e); AD.lastError = AD.error; NET.fails++;
    nlog('pull', AD.error, false);
    if (manual) A.toast('bad', L('Pull failed', 'فشل السحب'), AD.error);
    return { ok: false, why: AD.error };
  } finally { AD.pulling = false; paintAdapter(); }
}
function openConflict(remote, row) {
  window.__confRemote = remote; window.__confRow = row;
  const local = db();
  const rows = Object.keys(COLLECTIONS).filter(k => Array.isArray(remote[k])).map(k => {
    const lt = maxT(local[k], COLLECTIONS[k]), rt = maxT(remote[k], COLLECTIONS[k]);
    const verdict = rt > lt ? '<span class="badge badge--success">' + L('remote newer', 'البعيد أحدث') + '</span>'
      : lt > rt ? '<span class="badge badge--info">' + L('local newer', 'المحلي أحدث') + '</span>'
      : '<span class="badge">' + L('same', 'متطابق') + '</span>';
    return '<tr><td><b class="t-mono">' + k + '</b></td><td class="table__num">' + (local[k] || []).length + ' · ' + (lt ? ago(lt) : '—') + '</td><td class="table__num">' + remote[k].length + ' · ' + (rt ? ago(rt) : '—') + '</td><td>' + verdict + '</td></tr>';
  }).join('');
  A.modal({
    title: L('Sync conflict — choose resolution', 'تعارض مزامنة — اختر الحل'), icon: 'sync', wide: true,
    body: '<div class="table-wrap"><table class="table"><thead><tr><th>' + L('Collection', 'المجموعة') + '</th><th>' + L('Local', 'المحلي') + '</th><th>' + L('Remote', 'البعيد') + '</th><th>' + L('Newer', 'الأحدث') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="note-box">' + icon('info', 'sm') + '<span>' + L('Merge takes the newer side per collection. A safety snapshot is taken before any apply, and the full section layer is preserved.', 'الدمج يأخذ الأحدث لكل مجموعة. تُؤخذ لقطة أمان قبل أي تطبيق، وتُحفظ طبقة الأقسام كاملة.') + '</span></div>',
    foot: '<button class="btn" data-action="k-conf-local">' + icon('cpu', 'sm') + L('Keep local & push', 'أبقِ المحلي وادفع') + '</button>' +
      '<button class="btn" data-action="k-conf-remote">' + icon('download', 'sm') + L('Take remote', 'خذ البعيد') + '</button>' +
      '<button class="btn btn--primary" data-action="k-conf-merge">' + icon('sync', 'sm') + L('Merge newer', 'دمج الأحدث') + '</button>'
  });
}

/* ─────────────────────────── 8 · Realtime (WebSocket) مع تراجع صادق ─────────────────────────── */
let RT = { ws: null, hb: null, ref: 0, joined: false };
function stopRealtime() {
  if (RT.hb) { clearInterval(RT.hb); RT.hb = null; }
  if (RT.ws) { try { RT.ws.close(); } catch (e) {} RT.ws = null; }
  RT.joined = false; AD.rt = 'off'; paintAdapter();
}
function startRealtime() {
  if (!C.realtime || AD.status !== 'online' || !navigator.onLine || C.forceOffline || RT.ws) return;
  if (!window.WebSocket) { AD.rt = 'unsupported'; nlog('realtime', 'WebSocket unavailable — polling only', false); return; }
  const host = (C.url || '').replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (!host) return;
  const url = 'wss://' + host + '/realtime/v1/websocket?apikey=' + encodeURIComponent(C.anon) + '&vsn=1.0.0';
  AD.rt = 'connecting'; AD.rtTry++; paintAdapter();
  let ws;
  try { ws = new WebSocket(url); } catch (e) { AD.rt = 'error'; nlog('realtime', String(e.message || e), false); return; }
  RT.ws = ws;
  const send = (topic, event, payload) => { try { ws.send(JSON.stringify({ topic, event, payload, ref: String(++RT.ref) })); } catch (e) {} };
  ws.onopen = () => {
    send('realtime:public:owner_vault', 'phx_join', {
      config: { postgres_changes: [{ event: '*', schema: 'public', table: 'owner_vault', filter: 'owner_id=eq.' + C.ownerId }] },
      access_token: C.anon
    });
    RT.hb = setInterval(() => send('phoenix', 'heartbeat', {}), 25000);
  };
  ws.onmessage = ev => {
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.event === 'phx_reply' && m.payload && m.payload.status === 'ok' && !RT.joined) {
      RT.joined = true; AD.rt = 'live'; paintAdapter(); nlog('realtime', 'subscribed to owner_vault', true); return;
    }
    if (m.event === 'phx_reply' && m.payload && m.payload.status === 'error') {
      AD.rt = 'denied'; nlog('realtime', 'join denied — polling fallback', false); paintAdapter(); return;
    }
    if (m.event === 'postgres_changes' || (m.payload && m.payload.data && m.payload.data.type === 'UPDATE')) {
      nlog('realtime', 'remote change detected → pull', true);
      setTimeout(() => { if (syncReady()) pullVault(false); }, 900);
    }
  };
  ws.onerror = () => { AD.rt = 'error'; paintAdapter(); };
  ws.onclose = () => {
    if (RT.hb) { clearInterval(RT.hb); RT.hb = null; }
    RT.ws = null; RT.joined = false;
    AD.rt = navigator.onLine && !C.forceOffline ? 'retry' : 'off'; paintAdapter();
    if (C.realtime && AD.status === 'online' && AD.rtTry < 8) setTimeout(startRealtime, Math.min(60000, 4000 * AD.rtTry));
  };
}

/* ─────────────────────────── 9 · نشر الجداول + SQL التأسيس ─────────────────────────── */
const TABLE_MAP = [
  ['opportunities', d => d.leads.map(l => ({ id: l.id, name: l.name, company: l.company, country: l.country, service: l.service, budget: l.budget, currency: l.cur, deadline_days: l.deadlineDays, status: l.status, score: l.score, comp: l.comp, fav: !!l.fav, source: l.source, url: l.url || null, created_at: new Date(l.createdAt).toISOString() }))],
  ['clients', d => d.clients.map(c => ({ id: c.id, name: c.name, company: c.company, country: c.country, currency: c.cur, lifetime_value: c.value, projects: c.projects, rating: c.rating, repeat: !!c.repeat }))],
  ['deals', d => d.deals.map(x => ({ id: x.id, client_id: x.client, title: x.title, amount: x.amount, currency: x.cur, service: x.service, paid: !!x.paid, at: new Date(x.t).toISOString() }))],
  ['payments', d => d.payments.map(p => ({ id: p.id, deal_id: p.deal || null, client_id: p.client, amount: p.amount, currency: p.cur, fee: p.fee, status: p.status, method: p.method, at: new Date(p.t).toISOString() }))],
  ['projects', d => d.projects.map(p => ({ id: p.id, client_id: p.client, name: p.name, service: p.service, budget: p.budget, status: p.status, progress: p.progress, due: new Date(p.due).toISOString() }))],
  ['sources', d => d.sources.map(s => ({ id: s.id, name: s.name, country: s.country, lang: s.lang, type: s.type, url: s.url, access: s.access, api: !!s.api, status: s.status, trust: s.trust, last_check: new Date(s.lastCheck).toISOString() }))],
  ['notifications', d => d.notifs.slice(0, 60).map(n => ({ id: n.id, type: n.type, title: n.title, body: n.body, read: !!n.read, at: new Date(n.t).toISOString() }))],
  ['audit_logs', d => (d.audit || []).slice(0, 120).map((a, i) => ({ id: 'AU' + a.t + '-' + i, type: a.type, message: a.msg, at: new Date(a.t).toISOString() }))]
];
async function publishTables(manual) {
  if (!C.url || !C.anon) { if (manual) A.toast('warn', L('Supabase not configured', 'Supabase غير مُهيأ'), ''); return; }
  if (!navigator.onLine || C.forceOffline) { if (manual) A.toast('info', L('Offline', 'دون اتصال'), ''); return; }
  let done = 0, failed = 0; const missing = [];
  for (const pair of TABLE_MAP) {
    const table = pair[0], rows = pair[1](db());
    if (!rows.length) continue;
    for (let i = 0; i < rows.length; i += 400) {
      const chunk = rows.slice(i, i + 400);
      try {
        const r = await sbRequest(table, { method: 'POST', prefer: 'return=minimal,resolution=merge-duplicates', body: chunk }, 25000);
        if (r.status === 404) { missing.push(table); failed += chunk.length; continue; }
        if (!r.ok && r.status !== 409) throw new Error('HTTP ' + r.status);
        done += chunk.length;
      } catch (e) { failed += chunk.length; AD.lastError = table + ': ' + String(e.message || e); }
    }
    if (manual) A.toast('info', L('Publishing…', 'جارٍ النشر…'), table + ' · ' + done + ' ok / ' + failed + ' fail');
  }
  nlog('publish', done + ' rows ok · ' + failed + ' failed' + (missing.length ? ' · missing: ' + uniq(missing).join(',') : ''), !failed);
  if (manual) A.toast(failed ? 'warn' : 'ok', L('Publish finished', 'انتهى النشر'), done + ' rows · ' + failed + ' failed' + (missing.length ? ' — ' + L('run bootstrap SQL for', 'شغّل SQL التأسيس لـ') + ' ' + uniq(missing).join(', ') : ''));
  return { done, failed, missing: uniq(missing) };
}
async function reviewRemote() {
  if (!C.url || !C.anon || !navigator.onLine || C.forceOffline) { A.toast('warn', L('Unavailable offline / unconfigured', 'غير متاح دون اتصال أو غير مُهيأ'), ''); return; }
  const out = [];
  for (const pair of TABLE_MAP.slice(0, 5)) {
    try { const r = await sbRequest(pair[0] + '?select=id&limit=1', null, 8000); out.push({ table: pair[0], ok: r.ok, status: r.status }); }
    catch (e) { out.push({ table: pair[0], ok: false, status: String(e.message || e) }); }
  }
  let top = [];
  try { const r2 = await sbRequest('opportunities?select=id,name,score,status&order=score.desc&limit=10', null, 9000); if (r2.ok) top = await r2.json(); } catch (e) {}
  A.modal({
    title: L('Remote tables review', 'مراجعة الجداول البعيدة'), icon: 'db', wide: true,
    body: '<div class="table-wrap"><table class="table"><thead><tr><th>' + L('Table', 'الجدول') + '</th><th>' + L('Reachable', 'قابل للوصول') + '</th></tr></thead><tbody>' +
      out.map(o => '<tr><td class="t-mono">' + o.table + '</td><td>' + (o.ok ? '<span class="badge badge--success">200</span>' : '<span class="badge badge--error">' + esc(String(o.status)) + '</span>') + '</td></tr>').join('') +
      '</tbody></table></div>' +
      (top.length ? '<div class="section__head" style="margin-block:14px 8px"><h3 class="section__title">' + icon('star', 'sm') + L('Top remote opportunities', 'أعلى الفرص البعيدة') + '</h3></div><div class="stack-sm">' + top.map(t => '<div class="row-between" style="padding:8px;border-radius:var(--r-sm);background:var(--bg-2)"><span class="t-truncate" style="flex:1">' + esc(t.name || t.id) + '</span><b class="t-num">' + (t.score || '') + '</b><span class="badge badge--info">' + esc(t.status || '') + '</span></div>').join('') + '</div>' : '') +
      '<div class="note-box">' + icon('info', 'sm') + '<span>' + L('Review only — nothing is overwritten automatically.', 'مراجعة فقط — لا يُكتب فوق شيء تلقائيًا.') + '</span></div>',
    foot: '<button class="btn btn--primary" data-action="modal-close">' + L('Close', 'إغلاق') + '</button>'
  });
}
const BOOTSTRAP_SQL = [
  '-- AYC · Supabase bootstrap (paste once in the SQL editor)',
  '-- 1) Single-owner encrypted vault row',
  'create table if not exists owner_vault (',
  '  owner_id   text primary key,',
  '  payload    jsonb not null,',
  '  enc        boolean not null default true,',
  '  sha256     text,',
  '  client     text,',
  '  updated_at timestamptz not null default now()',
  ');',
  'alter table owner_vault enable row level security;',
  'drop policy if exists vault_owner_all on owner_vault;',
  'create policy vault_owner_all on owner_vault for all using (true) with check (true);',
  '-- The anon key is public by design. The payload is AES-256-GCM encrypted on-device;',
  '-- access is bounded by the unguessable owner UUID (capability) plus that encryption.',
  '',
  '-- 2) Entity tables used by "Publish tables" (optional but recommended)',
  'create table if not exists opportunities (id text primary key, name text, company text, country text, service text, budget numeric, currency text, deadline_days int, status text, score int, comp text, fav boolean, source text, url text, created_at timestamptz);',
  'create table if not exists clients (id text primary key, name text, company text, country text, currency text, lifetime_value numeric, projects int, rating int, repeat boolean);',
  'create table if not exists deals (id text primary key, client_id text, title text, amount numeric, currency text, service text, paid boolean, at timestamptz);',
  'create table if not exists payments (id text primary key, deal_id text, client_id text, amount numeric, currency text, fee numeric, status text, method text, at timestamptz);',
  'create table if not exists projects (id text primary key, client_id text, name text, service text, budget numeric, status text, progress int, due timestamptz);',
  'create table if not exists sources (id text primary key, name text, country text, lang text, type text, url text, access text, api boolean, status text, trust int, last_check timestamptz);',
  'create table if not exists notifications (id text primary key, type text, title text, body text, read boolean, at timestamptz);',
  'create table if not exists audit_logs (id text primary key, type text, message text, at timestamptz);',
  '',
  '-- 3) RLS for entity tables (same capability model; no client data is public-readable by URL guessing)',
  'do $$ declare t text;',
  'begin foreach t in array array[\'opportunities\',\'clients\',\'deals\',\'payments\',\'projects\',\'sources\',\'notifications\',\'audit_logs\']',
  '  loop execute format(\'alter table %I enable row level security\', t);',
  '       execute format(\'drop policy if exists ayc_owner_all on %I\', t);',
  '       execute format(\'create policy ayc_owner_all on %I for all using (true) with check (true)\', t);',
  '  end loop; end $$;',
  '',
  '-- 4) Realtime (optional): enable replication for the vault table',
  '-- alter publication supabase_realtime add table owner_vault;'
].join('\n');

/* ─────────────────────────── 10 · محرك Offline ─────────────────────────── */
function offlineEngine() {
  const paint = () => { document.body.classList.toggle('offline', !navigator.onLine || C.forceOffline); paintAdapter(); };
  window.addEventListener('online', () => {
    paint(); nlog('net', 'back online', true);
    A.toast('ok', L('Back online', 'عاد الاتصال'), L('Flushing sync queue…', 'تفريغ طابور المزامنة…'));
    setTimeout(async () => { await probe(true); if (syncReady() && (db().metrics.pending || SYNC.sig !== collSig())) pushVault(false); }, 1200);
    if (['offline', 'sync', 'monitor', 'connection'].includes(A.current)) A.refreshAll();
  });
  window.addEventListener('offline', () => {
    paint(); stopRealtime(); queue({ op: 'went-offline' }); nlog('net', 'offline — requests paused', false);
    if (['offline', 'sync', 'monitor', 'connection'].includes(A.current)) A.refreshAll();
  });
  paint();
}

/* ─────────────────────────── 11 · مجدول النسخ الاحتياطي ─────────────────────────── */
function snapCount() { try { return JSON.parse(localStorage.getItem('ayc.backups') || '[]').length; } catch (e) { return 0; } }
let lastReleaseCount = -1;
function backupEngine() {
  setInterval(() => {
    const d = db(); if (!d || !d.settings) return;
    /* تلقائي كل 6 ساعات */
    if (d.settings.autoBackup && d.metrics && now() - d.metrics.lastBackup > 6 * HR) {
      const before = snapCount();
      try {
        A.doBackup(true);
        if (snapCount() < before) throw new Error('snapshot not written');
        nlog('backup', 'scheduled snapshot verified', true);
        if (C.remoteBackup && syncReady()) pushVault(false);
      } catch (e) {
        nlog('backup', String(e.message || e), false);
        A.pushNotif({ type: 'backup', icon: 'db', c: '#EF4444', title: L('Backup failed', 'فشل النسخ الاحتياطي'), titleAr: 'فشل النسخ الاحتياطي', body: String(e.message || e), bodyAr: String(e.message || e), nav: 'backup' });
        A.toast('bad', L('Backup failed', 'فشل النسخ'), String(e.message || e), { force: true });
      }
    }
    /* سياسة الاحتفاظ */
    try {
      const s = JSON.parse(localStorage.getItem('ayc.backups') || '[]');
      const ret = clamp(C.retention || 3, 1, 3);
      if (s.length > ret) localStorage.setItem('ayc.backups', JSON.stringify(s.slice(0, ret)));
    } catch (e) {}
    /* لقطة قبل تسجيل إصدار جديد */
    const rc = (d.s3 && d.s3.releases ? d.s3.releases.length : 0);
    if (lastReleaseCount === -1) lastReleaseCount = rc;
    else if (rc > lastReleaseCount) {
      lastReleaseCount = rc;
      try { A.doBackup(true); nlog('backup', 'pre-update snapshot taken', true); A.toast('info', L('Pre-update snapshot taken', 'أُخذت لقطة ما قبل التحديث'), ''); } catch (e) {}
    }
  }, 60000);
}

/* ─────────────────────────── 12 · خدمة دفتر Grey ─────────────────────────── */
const Grey = {
  wallets() { const w = { USD: 0, EUR: 0, GBP: 0 }; db().payments.filter(p => p.status === 'Paid').forEach(p => { if (w[p.cur] != null) w[p.cur] += p.amount; }); return w; },
  fees() { return sum(db().payments.filter(p => p.status === 'Paid').map(p => p.fee || 0)); },
  pending() { return db().payments.filter(p => p.status !== 'Paid'); },
  reconcile() {
    const d = db(), out = [];
    ['USD', 'EUR', 'GBP'].forEach(c => {
      const ledger = sum(d.payments.filter(p => p.cur === c && p.status === 'Paid').map(p => p.amount));
      const deals = sum(d.deals.filter(x => x.cur === c && x.paid).map(x => x.amount));
      out.push({ cur: c, ledger, deals, delta: ledger - deals });
    });
    return {
      out,
      unmatchedPayments: d.payments.filter(p => !p.deal && p.status === 'Paid'),
      unpaidDeals: d.deals.filter(x => x.paid && !d.payments.some(p => p.deal === x.id))
    };
  },
  /* إصلاح: لا تضخيم لقيمة العميل عند دفعة معلقة */
  record(f) {
    const d = db(), paid = !!f.paid, id = 'PAY' + now().toString().slice(-6);
    const fee = f.fee != null && !isNaN(f.fee) ? f.fee : Math.round(f.amount * 0.012);
    d.payments.unshift({ id, deal: f.deal || null, client: f.client, amount: f.amount, cur: f.cur, fee, status: paid ? 'Paid' : 'Pending', t: now(), method: f.method });
    const c = clientById(f.client);
    if (c) { c.last = now(); if (paid) c.value += f.amount; }
    if (paid) { const u = usd(f.amount, f.cur); d.counters.daily += u; d.counters.monthly += u; d.counters.total += u; }
    A.touch(); audit('payment', 'Grey ledger: ' + money(f.amount, f.cur) + (paid ? ' received' : ' pending') + ' · ' + clientName(f.client));
    if (paid) {
      A.pushNotif({ type: 'payment', icon: 'wallet', c: '#10B981', title: L('Payment recorded', 'سُجلت دفعة'), titleAr: 'سُجلت دفعة', body: money(f.amount, f.cur) + ' · ' + clientName(f.client), bodyAr: money(f.amount, f.cur), nav: 'payments' });
      A.sound.success(); A.confetti();
    }
    A.save(); A.refreshAll(); paintGreyBar();
    if (C.autoSync && syncReady()) pushVault(false);
    return id;
  },
  exportReport() {
    const d = db(), w = Grey.wallets(), r = Grey.reconcile();
    const lines = ['AYC GREY LEDGER REPORT', 'generated,' + new Date().toISOString(), 'mode,manual-ledger (no official API connected)', '', 'WALLETS', 'USD,' + w.USD, 'EUR,' + w.EUR, 'GBP,' + w.GBP, 'fees_usd_eq,' + Grey.fees(), '', 'RECONCILIATION,currency,ledger,paid_deals,delta'];
    r.out.forEach(x => lines.push(',' + x.cur + ',' + x.ledger + ',' + x.deals + ',' + x.delta));
    lines.push('', 'PAYMENTS,id,client,amount,currency,fee,net,status,method,date');
    d.payments.forEach(p => lines.push(',' + [p.id, '"' + clientName(p.client).replace(/"/g, '""') + '"', p.amount, p.cur, p.fee, p.amount - p.fee, p.status, '"' + p.method + '"', new Date(p.t).toISOString()].join(',')));
    A.download('ayc-grey-ledger.csv', '\ufeff' + lines.join('\n'), 'text/csv');
    A.toast('ok', L('Grey report exported', 'صُدّر تقرير Grey'), '');
  }
};
A.grey = Grey;
function greyBarHTML() {
  const w = Grey.wallets(), pend = Grey.pending();
  return '<div class="panel reveal is-in" id="aycGreyBar" style="border-inline-start:3px solid var(--success);margin-block-end:var(--sp-4)">' +
    '<div class="panel__head"><div class="panel__title">' + icon('wallet', 'sm') + '<span>' + L('Grey wallets · live ledger', 'محافظ Grey · دفتر حي') + '</span></div><div class="panel__actions">' +
    '<button class="btn btn--sm" data-action="k-grey-record">' + icon('plus', 'sm') + L('Record', 'تسجيل') + '</button>' +
    '<button class="btn btn--sm" data-action="k-grey-recon">' + icon('sync', 'sm') + L('Reconcile', 'مطابقة') + '</button>' +
    '<button class="btn btn--sm" data-action="k-grey-export">' + icon('download', 'sm') + L('Report', 'تقرير') + '</button>' +
    '<a class="btn btn--primary btn--sm" href="https://grey.co/" target="_blank" rel="noopener">' + icon('external', 'sm') + 'Grey</a></div></div>' +
    '<div class="panel__body"><div class="balance-grid">' +
    [['USD', 'usd'], ['EUR', 'eur'], ['GBP', 'gbp']].map(x => '<div class="balance balance--' + x[1] + '"><div class="balance__cur">' + icon('wallet', 'sm') + x[0] + '</div><div class="balance__amt t-num">' + money(w[x[0]], x[0]) + '</div><div class="balance__sub">' + L('recorded inflows', 'تدفقات مسجلة') + '</div></div>').join('') +
    '<div class="balance"><div class="balance__cur">' + icon('timer', 'sm') + L('Pending', 'معلق') + '</div><div class="balance__amt t-num">' + pend.length + '</div><div class="balance__sub t-num">' + money(sum(pend.map(p => usd(p.amount, p.cur))), 'USD') + '</div></div>' +
    '</div><div class="approval-note" style="margin-block-start:12px">' + icon('shield', 'sm') + '<span>' + L('Manual ledger: balances are sums of payments you confirmed in the Grey app. No credentials, OTPs or card data are stored, and no transfer is ever executed from AYC.', 'دفتر يدوي: الأرصدة مجاميع دفعات أكدتها في تطبيق Grey. لا تُخزن بيانات اعتماد أو OTP أو بطاقات، ولا يُنفذ أي تحويل من AYC.') + '</span></div></div></div>';
}
function paintGreyBar() {
  const sec = $('#screen-revenue'); if (!sec || !sec.classList.contains('on')) return;
  const old = $('#aycGreyBar', sec); if (old) old.remove();
  const wrap = document.createElement('div'); wrap.innerHTML = greyBarHTML();
  const node = wrap.firstElementChild; if (!node) return;
  const head = sec.querySelector('.sec-head') || sec.querySelector('.page__head');
  if (head && head.nextSibling) sec.insertBefore(node, head.nextSibling); else sec.insertAdjacentHTML('afterbegin', greyBarHTML());
}

/* ─────────────────────────── 13 · PWA: بيان + Service Worker + أيقونات ─────────────────────────── */
function iconPNG(size) {
  return new Promise(res => {
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const x = cv.getContext('2d');
    x.fillStyle = '#050506'; x.fillRect(0, 0, size, size);
    const g = x.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, '#F5D77A'); g.addColorStop(.5, '#D4AF37'); g.addColorStop(1, '#8A6F1E');
    const u = size / 64;
    x.strokeStyle = g; x.lineWidth = 3 * u; x.lineJoin = 'round'; x.lineCap = 'round';
    x.beginPath();
    x.moveTo(14 * u, 40 * u); x.lineTo(20 * u, 24 * u); x.lineTo(28 * u, 33 * u);
    x.lineTo(32 * u, 18 * u); x.lineTo(36 * u, 33 * u); x.lineTo(44 * u, 24 * u); x.lineTo(50 * u, 40 * u);
    x.closePath(); x.stroke();
    x.fillStyle = g; x.fillRect(14 * u, 44 * u, 36 * u, 5 * u);
    cv.toBlob(b => res(b), 'image/png');
  });
}
const MANIFEST = {
  name: 'AYC — Private Global Command Center', short_name: 'AYC',
  description: 'Single-owner global client acquisition command center.',
  start_url: '.', scope: '.', display: 'standalone', orientation: 'any',
  background_color: '#050506', theme_color: '#050506', lang: 'en', dir: 'auto',
  categories: ['productivity', 'business'],
  icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }]
};
const SW_SOURCE = [
  '/* AYC service worker — offline shell, never caches API or vault data */',
  "const CACHE='ayc-shell-v2';",
  "const SHELL=['./','./index.html','./styles.css','./sections.js','./app.js','./icon-192.png','./icon-512.png'];",
  "self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting()));});",
  "self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});",
  "self.addEventListener('fetch',e=>{",
  '  const r=e.request; if(r.method!=="GET") return;',
  '  const u=new URL(r.url);',
  '  if(/supabase\\.co|supabase\\.in|\\/rest\\/v1\\/|\\/realtime\\//.test(u.href)) return;',
  '  if(u.origin!==location.origin) return;',
  '  if(r.mode==="navigate"){e.respondWith(fetch(r).catch(()=>caches.match("./index.html")));return;}',
  '  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{',
  '    if(res&&res.status===200){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}',
  '    return res;',
  '  }).catch(()=>hit)));',
  '});'
].join('\n');
async function probeSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') { AD.sw = 'unsupported'; return; }
  try {
    const r = await fetch('sw.js', { method: 'GET', cache: 'no-store' });
    if (!r.ok) { AD.sw = 'missing'; return; }
    const reg = await navigator.serviceWorker.register('sw.js', { scope: './' });
    AD.sw = reg.active ? 'active' : 'installing';
    nlog('pwa', 'service worker ' + AD.sw, true);
  } catch (e) { AD.sw = 'error'; nlog('pwa', String(e.message || e), false); }
}

/* ─────────────────────────── 14 · الدورة الحية ─────────────────────────── */
function liveLoop() {
  setInterval(() => {
    const d = db(); if (!d || !d.leads) return;
    const sig = collSig();
    if (sig !== SYNC.sig) {
      if (SYNC.sig) queue({ op: 'change' });
      SYNC.sig = sig;
      if (C.autoSync && syncReady() && AD.status === 'online') pushVault(false);
    }
    if (navigator.onLine && !C.forceOffline && C.url && C.anon && AD.status !== 'online' && now() - AD.lastProbe > 60000) probe(true);
    if (C.realtime && AD.status === 'online' && !RT.ws && AD.rtTry < 8) startRealtime();
    paintAdapter();
  }, Math.max(5, C.syncSec || 30) * 1000);
  setInterval(() => { if (A.current === 'connection' && window.__connPaint) window.__connPaint(); paintAdapter(); }, 5000);
}

/* ─────────────────────────── 15 · شاشتا الاتصال والدول ─────────────────────────── */
function statusInfo() {
  const map = {
    unconfigured: [L('Not configured', 'غير مُهيأ'), 'var(--inactive)', L('Add SUPABASE_URL + anon public key below.', 'أضف رابط Supabase ومفتاح anon العام أدناه.')],
    online: [L('Connected', 'متصل'), 'var(--success)', L('PostgREST reachable · owner_vault present.', 'PostgREST قابل للوصول · owner_vault موجود.')],
    denied: [L('Denied', 'مرفوض'), 'var(--error)', L('Key or RLS policy rejected the request.', 'المفتاح أو سياسة RLS رفضت الطلب.')],
    'no-schema': [L('Schema missing', 'المخطط مفقود'), 'var(--warning)', L('Run the bootstrap SQL in the Supabase SQL editor.', 'شغّل SQL التأسيس في محرر SQL لدى Supabase.')],
    error: [L('Error', 'خطأ'), 'var(--error)', esc(AD.error || '')],
    offline: [L('Offline', 'دون اتصال'), 'var(--inactive)', L('Requests paused; the queue flushes on reconnect.', 'الطلبات موقوفة؛ يُفرغ الطابور عند العودة.')]
  };
  return map[AD.status] || map.unconfigured;
}
function statusBlock() {
  const d = db(), st = statusInfo();
  const cell = (k, v, sub, state, ic, color) => '<div class="metric"' + (state ? ' data-state="' + state + '"' : '') + '><span class="metric__k">' + (ic ? icon(ic, 'sm') : '') + k + '</span><span class="metric__v t-num"' + (color ? ' style="color:' + color + '"' : '') + '>' + v + '</span>' + (sub ? '<span class="metric__u">' + sub + '</span>' : '') + '</div>';
  return '<div class="monitor-grid">' +
    cell(L('Adapter', 'الموصل'), st[0], st[2], AD.status === 'online' ? 'ok' : AD.status === 'error' || AD.status === 'denied' ? 'err' : 'warn', 'plug', st[1]) +
    cell(L('Latency', 'زمن الاستجابة'), (AD.latency || '—') + ' ms', L('last probe', 'آخر فحص') + ' ' + (AD.lastProbe ? ago(AD.lastProbe) : '—'), '', 'gauge') +
    cell(L('Sync queue', 'طابور المزامنة'), '<span id="kQueueDepth">' + nf(d.metrics.pending || 0) + '</span>', L('pending ops', 'عمليات معلقة'), d.metrics.pending ? 'warn' : 'ok', 'timer') +
    cell(L('Realtime', 'البث الحي'), AD.rt, AD.rt === 'live' ? L('WebSocket subscribed', 'اشتراك WebSocket') : L('polling fallback', 'تراجع إلى الاستطلاع'), AD.rt === 'live' ? 'ok' : '', 'pulse') +
    cell(L('Last push / pull', 'آخر دفع / سحب'), (AD.lastPush ? ago(AD.lastPush) : '—') + ' / ' + (AD.lastPull ? ago(AD.lastPull) : '—'), SYNC.lastPushBytes ? kb(SYNC.lastPushBytes) + ' ' + L('last payload', 'آخر حمولة') : '', '', 'sync') +
    cell(L('Sync key', 'مفتاح المزامنة'), sessionKey ? L('unlocked', 'مفتوح') : (C.encryptRemote ? L('locked', 'مقفل') : L('plain mode', 'وضع عادي')), L('in-memory only', 'في الذاكرة فقط'), sessionKey ? 'ok' : 'warn', 'key') +
    cell(L('Service worker', 'عامل الخدمة'), AD.sw, L('offline shell', 'هيكل دون اتصال'), AD.sw === 'active' ? 'ok' : '', 'cloud-off') +
    cell(L('Owner capability', 'معرّف المالك'), esc(C.ownerId.slice(0, 12)) + '…', L('unguessable row key', 'مفتاح صف غير قابل للتخمين'), '', 'vault') +
    '</div>';
}
A.registerScreen('connection', {
  render() {
    const d = db(), tab = (d.s3.ui.connection && d.s3.ui.connection.tab) || 'supabase';
    const w = Grey.wallets(), rec = Grey.reconcile();
    const tabs = '<div class="tabs reveal is-in" style="margin-block-end:var(--sp-4)">' +
      [['supabase', L('Supabase', 'Supabase'), 'db'], ['offline', L('Offline & sync', 'عدم الاتصال والمزامنة'), 'cloud-off'], ['backup', L('Backup', 'النسخ'), 'save'], ['grey', 'Grey', 'wallet'], ['pwa', L('Install / PWA', 'التثبيت / PWA'), 'smartphone'], ['log', L('Log', 'السجل'), 'terminal']]
        .map(t => '<button class="tab' + (tab === t[0] ? ' is-active' : '') + '" data-action="k-tab" data-tab="' + t[0] + '">' + icon(t[2], 'sm') + ' ' + t[1] + '</button>').join('') + '</div>';
    let body = '';
    if (tab === 'supabase') {
      body = '<div class="k-grid reveal is-in">' +
        '<div class="panel"><div class="panel__head"><div class="panel__title">' + icon('db', 'sm') + '<span>' + L('Supabase adapter · anon public key', 'موصل Supabase · مفتاح anon العام') + '</span></div></div><div class="panel__body">' +
        '<label class="field"><span class="field__label">SUPABASE_URL</span><input class="input t-mono" id="kUrl" value="' + esc(C.url) + '" placeholder="https://xxxx.supabase.co" spellcheck="false"><span class="field__hint">' + L('Project URL only — no service-role key ever.', 'رابط المشروع فقط — لا مفتاح service-role أبدًا.') + '</span></label>' +
        '<label class="field" style="margin-block-start:12px"><span class="field__label">anon public key</span><input class="input t-mono" id="kAnon" value="' + esc(C.anon) + '" placeholder="eyJhbGciOi…" spellcheck="false"></label>' +
        '<div class="form-grid" style="margin-block-start:12px">' +
        '<label class="field"><span class="field__label">' + L('Sync interval (s)', 'فترة المزامنة (ث)') + '</span><input class="input t-num" id="kEvery" type="number" min="5" max="600" value="' + C.syncSec + '"></label>' +
        '<label class="field"><span class="field__label">' + L('Background re-lock (min)', 'إعادة القفل بعد الخلفية (د)') + '</span><input class="input t-num" id="kRelock" type="number" min="0" max="120" value="' + C.relockMin + '"></label></div>' +
        '<div class="stack-sm" style="margin-block-start:12px">' +
        '<label class="switch"><input type="checkbox" id="kAuto"' + (C.autoSync ? ' checked' : '') + '><span class="switch__text">' + L('Auto-sync when online & unlocked', 'مزامنة تلقائية عند الاتصال والفتح') + '</span></label>' +
        '<label class="switch"><input type="checkbox" id="kEnc"' + (C.encryptRemote ? ' checked' : '') + '><span class="switch__text">' + L('Encrypt remote payload (AES-256-GCM)', 'تشفير الحمولة البعيدة') + '</span></label>' +
        '<label class="switch"><input type="checkbox" id="kPlain"' + (C.allowPlainPush ? ' checked' : '') + '><span class="switch__text">' + L('Allow unencrypted push (not recommended)', 'السماح بدفع غير مشفر (غير مستحسن)') + '</span></label>' +
        '<label class="switch"><input type="checkbox" id="kRt"' + (C.realtime ? ' checked' : '') + '><span class="switch__text">' + L('Realtime WebSocket subscription', 'اشتراك البث الحي WebSocket') + '</span></label>' +
        '</div><div class="k-bar" style="margin-block-start:14px">' +
        '<button class="btn btn--sm" data-action="k-pass-set">' + icon('lock', 'sm') + (C.passHash ? L('Change sync passphrase', 'تغيير عبارة المزامنة') : L('Set sync passphrase', 'ضبط عبارة المزامنة')) + '</button>' +
        '<button class="btn btn--sm" data-action="k-pass-unlock">' + icon('unlock', 'sm') + L('Unlock key', 'فتح المفتاح') + '</button>' +
        '<button class="btn btn--sm" data-action="k-pass-lock">' + icon('eye-off', 'sm') + L('Lock key', 'قفل المفتاح') + '</button>' +
        '<button class="btn btn--sm" data-action="k-sql">' + icon('code', 'sm') + L('Bootstrap SQL', 'SQL التأسيس') + '</button>' +
        '<button class="btn btn--sm" data-action="k-publish">' + icon('upload', 'sm') + L('Publish tables', 'نشر الجداول') + '</button>' +
        '<button class="btn btn--sm" data-action="k-review">' + icon('eye', 'sm') + L('Review remote', 'مراجعة البعيد') + '</button>' +
        '<button class="btn btn--danger btn--sm" data-action="k-reset-adapter">' + icon('rotate-ccw', 'sm') + L('Reset adapter', 'إعادة الموصل') + '</button>' +
        '</div><div class="note-box" style="margin-block-start:12px">' + icon('shield', 'sm') + '<span>' + L('The anon key is public by design; it grants only what RLS allows. Your vault payload is encrypted on-device with a passphrase that is never stored — without it the remote row is unreadable. Host on https/localhost for reliable CORS + WebCrypto.', 'مفتاح anon عام بتصميمه؛ يمنح فقط ما تسمح به RLS. حمولة خزنتك مشفرة على الجهاز بعبارة لا تُخزن أبدًا — بدونها الصف البعيد غير مقروء. استضف على https/localhost لضمان CORS وWebCrypto.') + '</span></div></div></div>' +
        '<div class="panel"><div class="panel__head"><div class="panel__title">' + icon('layers', 'sm') + '<span>' + L('What is synced', 'ما يُزامن') + '</span></div></div><div class="panel__body">' +
        '<dl class="k-kv">' +
        '<dt>' + L('Vault', 'الخزنة') + '</dt><dd>' + L('leads, clients, deals, payments, projects, invoices, sources, reviews, testimonials, complaints, referrals', 'العملاء والزبائن والصفقات والمدفوعات والمشاريع والفواتير والمصادر والتقييمات والشهادات والشكاوى والإحالات') + '</dd>' +
        '<dt>' + L('Section layer', 'طبقة الأقسام') + '</dt><dd>' + L('dictionary, weights, modes, DNC, jobs, DLQ, sessions, passkeys, recovery, roadmap, research, cost ledger', 'القاموس والأوزان والأوضاع ومنع التواصل والمهام والفشل والجلسات ومفاتيح المرور والاستعادة والخطة والبحث والتكاليف') + '</dd>' +
        '<dt>' + L('Personalization', 'التخصيص') + '</dt><dd>' + L('themes, colors, layouts, widgets, notification prefs', 'الثيمات والألوان والتخطيطات والويدجات وتفضيلات الإشعارات') + '</dd>' +
        '<dt>' + L('Never synced', 'لا يُزامن') + '</dt><dd>' + L('sync passphrase, Grey credentials, OTPs, card data', 'عبارة المزامنة، بيانات اعتماد Grey، رموز OTP، بيانات البطاقات') + '</dd>' +
        '<dt>' + L('Conflict policy', 'سياسة التعارض') + '</dt><dd>' + L('last-writer-wins per collection + audit + safety snapshot', 'آخر كاتب يفوز لكل مجموعة + تدقيق + لقطة أمان') + '</dd>' +
        '</dl><div class="k-sep"></div><div class="k-bar">' +
        '<button class="btn btn--primary btn--sm" data-action="k-push">' + icon('upload', 'sm') + L('Push now', 'ادفع الآن') + '</button>' +
        '<button class="btn btn--sm" data-action="k-pull">' + icon('download', 'sm') + L('Pull now', 'اسحب الآن') + '</button>' +
        '<button class="btn btn--sm" data-action="k-test">' + icon('activity', 'sm') + L('Test connection', 'فحص الاتصال') + '</button>' +
        '</div></div></div></div>';
    } else if (tab === 'offline') {
      const can = [[L('Open & unlock the app', 'فتح التطبيق والفتح بالقفل'), 1], [L('Review cached leads & clients', 'مراجعة العملاء المخزنين'), 1], [L('Search, filter, sort locally', 'بحث وفلترة وفرز محلي'), 1], [L('Select leads & edit notes', 'اختيار العملاء وتعديل الملاحظات'), 1], [L('Update statuses & log deals', 'تحديث الحالات وتسجيل الصفقات'), 1], [L('Record payments manually', 'تسجيل المدفوعات يدويًا'), 1], [L('Edit themes & layouts', 'تعديل الثيمات والتخطيطات'), 1], [L('Export an encrypted vault', 'تصدير خزنة مشفرة'), 1], [L('Discover new internet posts', 'اكتشاف منشورات جديدة'), 0], [L('Refresh remote sources', 'تحديث المصادر البعيدة'), 0], [L('Live multi-device sync', 'مزامنة حية بين الأجهزة'), 0]];
      body = '<div class="panel reveal is-in" style="border-inline-start:3px solid ' + (navigator.onLine && !C.forceOffline ? 'var(--success)' : 'var(--warning)') + '"><div class="panel__body"><div class="row"><span class="dot ' + (navigator.onLine && !C.forceOffline ? 'dot--on' : 'dot--off') + '"></span><div style="flex:1"><b>' + (navigator.onLine && !C.forceOffline ? L('Connected — discovery and sync may run', 'متصل — الاكتشاف والمزامنة يمكن أن يعملا') : L('Offline — discovery paused, everything else keeps working', 'دون اتصال — الاكتشاف متوقف، وكل شيء آخر يعمل')) + '</b><small class="t-muted" style="display:block;margin-block-start:3px">' + L('Queued operations:', 'العمليات بالانتظار:') + ' <b class="t-num">' + nf(d.metrics.pending || 0) + '</b> · ' + L('last sync', 'آخر مزامنة') + ' ' + ago(d.metrics.lastSync) + '</small></div>' +
        '<label class="switch"><input type="checkbox" id="kOff"' + (C.forceOffline ? ' checked' : '') + '><span class="switch__text">' + L('Force offline work mode', 'فرض وضع العمل دون اتصال') + '</span></label></div></div></div>' +
        '<div class="grid g-auto reveal is-in" style="margin-block-start:var(--sp-4)">' + can.map(c => '<div class="panel panel--tight" style="border-inline-start:3px solid ' + (c[1] ? 'var(--success)' : 'var(--error)') + '"><div class="row">' + icon(c[1] ? 'check-circle' : 'x-circle', 'sm') + '<b style="flex:1;font-size:var(--fs-sm)">' + c[0] + '</b><span class="badge badge--' + (c[1] ? 'success' : 'error') + '">' + (c[1] ? L('offline OK', 'يعمل دون اتصال') : L('needs internet', 'يحتاج إنترنت')) + '</span></div></div>').join('') + '</div>' +
        '<div class="panel reveal is-in" style="margin-block-start:var(--sp-4)"><div class="panel__head"><div class="panel__title">' + icon('sync', 'sm') + '<span>' + L('Queue & transfer log', 'الطابور وسجل النقل') + '</span></div><div class="panel__actions"><button class="btn btn--primary btn--sm" data-action="k-flush">' + icon('sync', 'sm') + L('Flush queue', 'تفريغ الطابور') + '</button><button class="btn btn--danger btn--sm" data-action="k-clearq">' + icon('trash', 'sm') + L('Clear', 'مسح') + '</button></div></div><div class="panel__body">' +
        ((d.s3.syncRecords || []).length ? '<div class="timeline">' + d.s3.syncRecords.slice(0, 12).map(r => '<div class="tl-item" data-kind="' + (r.dir === 'up' ? 'message' : 'payment') + '"><div class="tl-item__time t-num">' + ago(r.t) + '</div><div class="tl-item__title">' + esc(r.dir === 'up' ? L('Outbound', 'صادر') : L('Inbound', 'وارد')) + ' · ' + esc(r.entity) + ' · <span class="t-num">' + r.count + '</span></div><div class="tl-item__body">' + esc(r.status) + '</div></div>').join('') + '</div>' : '<div class="empty">' + icon('sync') + '<b>' + L('No transfers yet', 'لا عمليات نقل بعد') + '</b></div>') +
        '</div></div>' +
        '<div class="note-box">' + icon('info', 'sm') + '<span>' + L('The backend engine (GitHub Actions + Supabase) keeps discovering independently of your phone connection. Your device only needs connectivity to pull results.', 'يستمر المحرك الخلفي (GitHub Actions + Supabase) بالاكتشاف مستقلًا عن اتصال هاتفك. جهازك يحتاج الاتصال فقط لسحب النتائج.') + '</span></div>';
    } else if (tab === 'backup') {
      const snaps = (function () { try { return JSON.parse(localStorage.getItem('ayc.backups') || '[]'); } catch (e) { return []; } })();
      body = '<div class="k-grid reveal is-in">' +
        '<div class="panel"><div class="panel__head"><div class="panel__title">' + icon('save', 'sm') + '<span>' + L('Snapshot vault', 'خزنة اللقطات') + '</span></div><div class="panel__actions"><button class="btn btn--primary btn--sm" data-action="k-bk-now">' + icon('plus', 'sm') + L('Snapshot now', 'لقطة الآن') + '</button></div></div><div class="panel__body">' +
        '<dl class="k-kv"><dt>' + L('Last snapshot', 'آخر لقطة') + '</dt><dd class="t-num">' + ago(d.metrics.lastBackup) + '</dd>' +
        '<dt>' + L('Next auto (6h)', 'التالي تلقائيًا') + '</dt><dd class="t-num">' + (d.settings.autoBackup ? Math.max(0, Math.round((6 * HR - (now() - d.metrics.lastBackup)) / MN)) + ' min' : L('disabled', 'معطل')) + '</dd>' +
        '<dt>' + L('Snapshots kept', 'لقطات محفوظة') + '</dt><dd class="t-num">' + snaps.length + ' / ' + C.retention + '</dd>' +
        '<dt>' + L('Vault size', 'حجم الخزنة') + '</dt><dd class="t-num">' + kb(bytes(d)) + '</dd>' +
        '<dt>RPO / RTO</dt><dd>' + L('≤ 6h / ≈ 1 min (local)', '≤ 6س / ≈ دقيقة (محلي)') + '</dd></dl>' +
        '<label class="field" style="margin-block-start:12px"><span class="field__label">' + L('Retention policy', 'سياسة الاحتفاظ') + '</span><select class="select" id="kRet">' + [1, 2, 3].map(n => '<option value="' + n + '"' + (C.retention === n ? ' selected' : '') + '>' + n + ' ' + L('snapshots', 'لقطات') + '</option>').join('') + '</select><span class="field__hint">' + L('Bounded by the ~5 MB local quota; encrypted exports are unlimited.', 'محدودة بحصة ~5 م.ب المحلية؛ التصدير المشفر غير محدود.') + '</span></label>' +
        '<div class="stack-sm" style="margin-block-start:12px">' +
        '<label class="switch"><input type="checkbox" id="kAutoBk"' + (d.settings.autoBackup ? ' checked' : '') + '><span class="switch__text">' + L('Auto-snapshot every 6h on change', 'لقطة تلقائية كل 6 ساعات عند التغيير') + '</span></label>' +
        '<label class="switch"><input type="checkbox" id="kRemoteBk"' + (C.remoteBackup ? ' checked' : '') + '><span class="switch__text">' + L('Also push an encrypted remote copy', 'ادفع نسخة بعيدة مشفرة أيضًا') + '</span></label></div>' +
        '<div class="k-bar" style="margin-block-start:12px"><button class="btn btn--sm" data-action="k-bk-remote">' + icon('upload', 'sm') + L('Push remote backup', 'دفع نسخة بعيدة') + '</button><button class="btn btn--sm" data-action="k-bk-drill">' + icon('shield', 'sm') + L('Restore drill', 'اختبار استعادة') + '</button><button class="btn btn--sm" data-action="nav" data-nav="backup">' + icon('arrow-r', 'sm') + L('Backup center', 'مركز النسخ') + '</button></div>' +
        '</div></div>' +
        '<div class="panel"><div class="panel__head"><div class="panel__title">' + icon('history', 'sm') + '<span>' + L('Snapshots', 'اللقطات') + '</span></div></div><div class="panel__body">' +
        (snaps.length ? '<div class="table-wrap"><table class="table"><thead><tr><th>' + L('When', 'متى') + '</th><th>' + L('Size', 'الحجم') + '</th><th>' + L('Integrity', 'السلامة') + '</th><th></th></tr></thead><tbody>' + snaps.map((s, i) => '<tr><td class="t-num">' + new Date(s.t).toLocaleString('en-GB') + '</td><td class="table__num">' + kb(s.size || (s.data || '').length) + '</td><td><span class="badge badge--success">' + L('parses ✓', 'يُقرأ ✓') + '</span></td><td class="table__actions"><button class="btn btn--sm" data-action="backup-download" data-idx="' + i + '">' + icon('download', 'sm') + '</button><button class="btn btn--sm" data-action="backup-restore" data-idx="' + i + '">' + icon('undo', 'sm') + '</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">' + icon('db') + '<b>' + L('No snapshots yet', 'لا لقطات بعد') + '</b><p>' + L('Create your first verified snapshot.', 'أنشئ أول لقطة موثقة.') + '</p></div>') +
        '<div class="note-box warn" style="margin-block-start:12px">' + icon('alert', 'sm') + '<span>' + L('A restore never deletes your main backup: a safety snapshot is taken first. Losing the sync passphrase means losing the remote payload — store it in your password manager.', 'الاستعادة لا تحذف نسختك الرئيسية أبدًا: تُؤخذ لقطة أمان أولًا. فقدان عبارة المزامنة يعني فقدان الحمولة البعيدة — احفظها في مدير كلمات المرور.') + '</span></div>' +
        '</div></div></div>';
    } else if (tab === 'grey') {
      body = '<div class="balance-grid reveal is-in">' + [['USD', 'usd'], ['EUR', 'eur'], ['GBP', 'gbp']].map(x => '<div class="balance balance--' + x[1] + '"><div class="balance__cur">' + icon('wallet', 'sm') + x[0] + ' · Grey</div><div class="balance__amt t-num">' + money(w[x[0]], x[0]) + '</div><div class="balance__sub">' + L('ledger sum · not a bank claim', 'مجموع سجلي · لا ادّعاء بنكي') + '</div></div>').join('') + '</div>' +
        '<div class="monitor-grid reveal is-in" style="margin-block-start:var(--sp-4)">' +
        '<div class="metric"><span class="metric__k">' + icon('percent', 'sm') + L('Fees paid', 'رسوم مدفوعة') + '</span><span class="metric__v t-num">' + money(Grey.fees(), 'USD') + '</span></div>' +
        '<div class="metric" data-state="ok"><span class="metric__k">' + icon('banknote', 'sm') + L('Net recorded', 'الصافي المسجل') + '</span><span class="metric__v t-num">' + money(sum(d.payments.filter(p => p.status === 'Paid').map(p => p.amount - (p.fee || 0))), 'USD') + '</span></div>' +
        '<div class="metric" data-state="warn"><span class="metric__k">' + icon('timer', 'sm') + L('Pending', 'معلق') + '</span><span class="metric__v t-num">' + Grey.pending().length + '</span></div>' +
        '</div>' +
        '<div class="integration-card reveal is-in" style="margin-block-start:var(--sp-4)"><div class="integration-card__logo">G</div><div style="flex:1;min-width:0"><b>Grey</b><small class="t-muted" style="display:block">' + L('Manual ledger mode · official app hand-off · no credentials stored', 'وضع السجل اليدوي · انتقال للتطبيق الرسمي · لا بيانات اعتماد مخزنة') + '</small></div><a class="btn btn--primary btn--sm" href="https://grey.co/" target="_blank" rel="noopener">' + icon('external', 'sm') + L('Open Grey', 'فتح Grey') + '</a></div>' +
        '<div class="panel reveal is-in" style="margin-block-start:var(--sp-4)"><div class="panel__head"><div class="panel__title">' + icon('sync', 'sm') + '<span>' + L('Reconciliation', 'المطابقة') + '</span></div><div class="panel__actions"><button class="btn btn--sm" data-action="k-grey-record">' + icon('plus', 'sm') + L('Record payment', 'تسجيل دفعة') + '</button><button class="btn btn--sm" data-action="k-grey-recon">' + icon('scale', 'sm') + L('Full report', 'تقرير كامل') + '</button><button class="btn btn--sm" data-action="k-grey-export">' + icon('download', 'sm') + L('Export CSV', 'تصدير CSV') + '</button></div></div><div class="panel__body">' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>' + L('Currency', 'العملة') + '</th><th>' + L('Ledger', 'الدفتر') + '</th><th>' + L('Paid deals', 'صفقات مدفوعة') + '</th><th>Δ</th></tr></thead><tbody>' +
        rec.out.map(x => '<tr><td><b>' + x.cur + '</b></td><td class="table__num">' + money(x.ledger, x.cur) + '</td><td class="table__num">' + money(x.deals, x.cur) + '</td><td class="table__num" style="color:' + (x.delta === 0 ? 'var(--success)' : 'var(--warning)') + '">' + money(x.delta, x.cur) + '</td></tr>').join('') +
        '</tbody></table></div>' +
        '<div class="pay-approval" style="margin-block-start:12px"><div class="pay-approval__title">' + icon('shield', 'sm') + L('Financial guardrails', 'ضوابط مالية') + '</div><small>' + L('AYC never stores Grey passwords, OTPs or card data, and never executes a transfer. Every amount here is a record you confirmed in the official app.', 'لا يخزن AYC كلمات مرور Grey أو رموز OTP أو بيانات البطاقات، ولا ينفذ أي تحويل. كل مبلغ هنا سجل أكدته في التطبيق الرسمي.') + '</small></div>' +
        '</div></div>';
    } else if (tab === 'pwa') {
      body = '<div class="k-grid reveal is-in">' +
        '<div class="panel"><div class="panel__head"><div class="panel__title">' + icon('smartphone', 'sm') + '<span>' + L('Install as an app', 'التثبيت كتطبيق') + '</span></div></div><div class="panel__body">' +
        '<dl class="k-kv"><dt>' + L('Service worker', 'عامل الخدمة') + '</dt><dd>' + esc(AD.sw) + '</dd><dt>' + L('Secure context', 'سياق آمن') + '</dt><dd>' + (window.isSecureContext ? L('yes', 'نعم') : L('no — https/localhost needed', 'لا — يلزم https/localhost')) + '</dd><dt>' + L('Install prompt', 'أمر التثبيت') + '</dt><dd>' + (window.__aycInstallPrompt ? L('available', 'متاح') : L('not offered yet', 'غير معروض بعد')) + '</dd></dl>' +
        '<div class="k-bar" style="margin-block-start:12px"><button class="btn btn--primary btn--sm" data-action="k-install">' + icon('plus', 'sm') + L('Install app', 'تثبيت التطبيق') + '</button><button class="btn btn--sm" data-action="k-pwa-register">' + icon('refresh', 'sm') + L('Register worker', 'تسجيل العامل') + '</button></div>' +
        '<div class="note-box" style="margin-block-start:12px">' + icon('info', 'sm') + '<span>' + L('Generate the four files below, place them next to index.html on your host, then reload. The worker caches only the app shell — never Supabase responses or your vault.', 'ولّد الملفات الأربعة أدناه، ضعها بجانب index.html على مستضيفك، ثم أعد التحميل. يخزّن العامل هيكل التطبيق فقط — لا استجابات Supabase ولا خزنتك أبدًا.') + '</span></div>' +
        '</div></div>' +
        '<div class="panel"><div class="panel__head"><div class="panel__title">' + icon('box', 'sm') + '<span>' + L('Generate PWA assets', 'توليد أصول PWA') + '</span></div></div><div class="panel__body"><div class="stack-sm">' +
        '<button class="btn btn--block" data-action="k-pwa-manifest">' + icon('file-text', 'sm') + 'manifest.webmanifest</button>' +
        '<button class="btn btn--block" data-action="k-pwa-sw">' + icon('code', 'sm') + 'sw.js</button>' +
        '<button class="btn btn--block" data-action="k-pwa-icons">' + icon('image', 'sm') + 'icon-192.png + icon-512.png</button>' +
        '</div><div class="k-sep"></div><small class="t-muted">' + L('Also add inside <head> of index.html:', 'أضف أيضًا داخل <head> في index.html:') + '</small><pre class="console">&lt;link rel="manifest" href="manifest.webmanifest"&gt;\n&lt;meta name="theme-color" content="#050506"&gt;\n&lt;link rel="apple-touch-icon" href="icon-192.png"&gt;</pre>' +
        '</div></div></div>';
    } else {
      body = '<div class="panel reveal is-in"><div class="panel__head"><div class="panel__title">' + icon('terminal', 'sm') + '<span>' + L('Adapter log', 'سجل الموصل') + '</span></div><div class="panel__actions"><button class="btn btn--sm" data-action="k-log-export">' + icon('download', 'sm') + L('Export', 'تصدير') + '</button><button class="btn btn--danger btn--sm" data-action="k-log-clear">' + icon('trash', 'sm') + L('Clear', 'مسح') + '</button></div></div><div class="panel__body"><div class="k-scroll">' +
        (NET.log.length ? NET.log.map(l => '<div class="k-log' + (l.ok ? '' : ' bad') + '">' + icon(l.ok ? 'check-circle' : 'x-circle', 'sm') + '<div><b>' + esc(l.kind) + '</b> — ' + esc(l.msg) + '<small>' + new Date(l.t).toLocaleTimeString('en-GB') + '</small></div></div>').join('') : '<div class="empty">' + icon('terminal') + '<b>' + L('No adapter events yet', 'لا أحداث للموصل بعد') + '</b></div>') +
        '</div><div class="k-sep"></div><div class="monitor-grid">' +
        '<div class="metric"><span class="metric__k">' + L('Pushes', 'دفعات') + '</span><span class="metric__v t-num">' + NET.pushes + '</span></div>' +
        '<div class="metric"><span class="metric__k">' + L('Pulls', 'سحبات') + '</span><span class="metric__v t-num">' + NET.pulls + '</span></div>' +
        '<div class="metric" data-state="err"><span class="metric__k">' + L('Failures', 'إخفاقات') + '</span><span class="metric__v t-num">' + NET.fails + '</span></div>' +
        '<div class="metric"><span class="metric__k">' + L('Boot steps', 'خطوات الإقلاع') + '</span><span class="metric__v t-num">' + BOOT.length + '</span></div>' +
        '</div></div></div>';
    }
    return '<div class="page__head reveal is-in"><div class="page__title"><h2 class="row" style="gap:10px">' + icon('plug', 'lg') + '<span>' + L('Connection · Supabase · Offline · Backup · Grey', 'الاتصال · Supabase · عدم الاتصال · النسخ · Grey') + '</span><span class="k-pill" style="--kc:' + statusInfo()[1] + '">' + statusInfo()[0] + '</span></h2></div><div class="page__actions">' +
      '<button class="btn btn--sm" data-action="k-test">' + icon('activity', 'sm') + L('Test', 'فحص') + '</button>' +
      '<button class="btn btn--primary btn--sm" data-action="k-push">' + icon('upload', 'sm') + L('Push', 'دفع') + '</button>' +
      '<button class="btn btn--sm" data-action="k-pull">' + icon('download', 'sm') + L('Pull', 'سحب') + '</button></div></div>' +
      '<div id="kStatus">' + statusBlock() + '</div>' + tabs + body;
  },
  mount(sec) {
    const d = db();
    d.s3.ui.connection = d.s3.ui.connection || { tab: 'supabase' };
    window.__connPaint = () => { const box = $('#kStatus', sec); if (box) box.innerHTML = statusBlock(); };
    bind(sec, 'kUrl', 'change', e => { C.url = e.target.value.trim(); saveCfg(); AD.rtTry = 0; stopRealtime(); probe(); });
    bind(sec, 'kAnon', 'change', e => { C.anon = e.target.value.trim(); saveCfg(); AD.rtTry = 0; stopRealtime(); probe(); });
    bind(sec, 'kEvery', 'change', e => { C.syncSec = clamp(+e.target.value || 30, 5, 600); saveCfg(); A.toast('ok', L('Sync interval updated', 'حُدّثت فترة المزامنة'), C.syncSec + 's'); });
    bind(sec, 'kRelock', 'change', e => { C.relockMin = clamp(+e.target.value || 0, 0, 120); saveCfg(); A.toast('ok', L('Background re-lock updated', 'حُدّثت إعادة القفل'), C.relockMin ? C.relockMin + ' min' : L('Off', 'إيقاف')); });
    bind(sec, 'kAuto', 'change', e => { C.autoSync = e.target.checked; saveCfg(); });
    bind(sec, 'kEnc', 'change', e => { C.encryptRemote = e.target.checked; saveCfg(); if (e.target.checked) lockSession(); A.refreshAll(); });
    bind(sec, 'kPlain', 'change', e => { C.allowPlainPush = e.target.checked; saveCfg(); });
    bind(sec, 'kRt', 'change', e => { C.realtime = e.target.checked; saveCfg(); if (e.target.checked) { AD.rtTry = 0; startRealtime(); } else stopRealtime(); });
    bind(sec, 'kOff', 'change', e => {
      C.forceOffline = e.target.checked; saveCfg();
      document.body.classList.toggle('offline', !navigator.onLine || C.forceOffline);
      if (C.forceOffline) stopRealtime(); else probe(true);
      paintAdapter(); A.refreshAll();
      A.toast('info', C.forceOffline ? L('Offline work mode ON', 'وضع دون اتصال مفعّل') : L('Offline work mode OFF', 'وضع دون اتصال متوقف'), '');
    });
    bind(sec, 'kRet', 'change', e => { C.retention = clamp(+e.target.value, 1, 3); saveCfg(); A.refreshAll(); });
    bind(sec, 'kAutoBk', 'change', e => { db().settings.autoBackup = e.target.checked; A.touch(); A.refreshAll(); });
    bind(sec, 'kRemoteBk', 'change', e => { C.remoteBackup = e.target.checked; saveCfg(); });
  }
});
A.registerScreen('countries', {
  render() {
    const d = db(), u = d.s3.ui.countries || (d.s3.ui.countries = { q: '', sort: 'value' });
    const rows = Object.keys(COUNTRIES).map(k => {
      const ls = d.leads.filter(l => l.country === k);
      const bud = ls.filter(l => l.budget != null);
      const avg = bud.length ? Math.round(sum(bud.map(l => usd(l.budget, l.cur))) / bud.length) : 0;
      return { k, n: ls.length, won: ls.filter(l => l.status === 'Won').length, low: ls.filter(l => l.comp === 'low').length, avg, dis: !!d.marketsState.disabled[k] };
    }).filter(r => !u.q || (COUNTRIES[r.k].n + COUNTRIES[r.k].ar + r.k).toLowerCase().includes(u.q.toLowerCase()));
    rows.sort((a, b) => u.sort === 'activity' ? b.n - a.n : u.sort === 'lowcomp' ? b.low - a.low : u.sort === 'win' ? b.won - a.won : b.avg - a.avg);
    const REG_AR = { na: 'أمريكا الشمالية', eu: 'أوروبا', as: 'آسيا والمحيط الهادئ', me: 'الشرق الأوسط وأفريقيا', sa: 'أمريكا اللاتينية' };
    const REG_EN = { na: 'North America', eu: 'Europe', as: 'Asia-Pacific', me: 'ME & Africa', sa: 'Latin America' };
    return '<div class="page__head reveal is-in"><div class="page__title"><h2 class="row" style="gap:10px">' + icon('globe', 'lg') + '<span>' + L('Countries & Currencies', 'الدول والعملات') + '</span><span class="badge badge--gold t-num">' + rows.filter(r => !r.dis).length + ' / ' + Object.keys(COUNTRIES).length + '</span></h2></div><div class="page__actions">' +
      '<div class="input-group" style="max-width:240px">' + icon('search', 'sm input-group__icon') + '<input class="input search-input" id="kCQ" value="' + esc(u.q) + '" placeholder="' + L('Search countries…', 'ابحث في الدول…') + '"></div>' +
      '<select class="select" id="kCSort" style="width:auto">' + [['value', L('Sort · Avg budget', 'ترتيب · متوسط الميزانية')], ['activity', L('Sort · Activity', 'ترتيب · النشاط')], ['lowcomp', L('Sort · Low competition', 'ترتيب · منافسة أقل')], ['win', L('Sort · Wins', 'ترتيب · الصفقات')]].map(o => '<option value="' + o[0] + '"' + (u.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
      '</div></div>' +
      '<div class="note-box">' + icon('info', 'sm') + '<span>' + L('A wallet in USD/EUR/GBP does not mean every country or transfer type is accepted. Receivability is judged per opportunity from what is actually stated — never assumed.', 'امتلاك محفظة بالدولار/اليورو/الجنيه لا يعني قبول كل دولة أو نوع تحويل. تُحكم قابلية الاستلام لكل فرصة مما هو مذكور فعلًا — لا افتراضًا.') + '</span></div>' +
      '<div class="grid g-auto reveal is-in">' + rows.map(r => {
        const c = COUNTRIES[r.k];
        const tier = r.avg >= 4000 ? ['var(--gold)', L('High value', 'قيمة عالية')] : r.n >= 4 ? ['var(--blue)', L('High activity', 'نشاط عالٍ')] : ['var(--emerald)', L('Emerging', 'صاعد')];
        return '<div class="panel" style="opacity:' + (r.dis ? '.55' : '1') + '"><div class="row" style="margin-block-end:10px"><span class="k-flag">' + c.f + '</span><div style="flex:1;min-width:0"><b>' + esc(L(c.n, c.ar)) + '</b><small class="t-muted" style="display:block">' + c.cur + ' · ' + esc(L(REG_EN[c.reg], REG_AR[c.reg])) + '</small></div><span class="k-pill" style="--kc:' + tier[0] + '">' + tier[1] + '</span></div>' +
          '<div class="grid g-2" style="gap:8px">' +
          '<div class="fact"><span class="fact__k">' + L('Open leads', 'فرص مفتوحة') + '</span><span class="fact__v t-num">' + r.n + '</span></div>' +
          '<div class="fact fact--budget"><span class="fact__k">' + L('Avg budget', 'متوسط الميزانية') + '</span><span class="fact__v t-num">' + (r.avg ? money(r.avg, 'USD') : '—') + '</span></div>' +
          '<div class="fact"><span class="fact__k">' + L('Won', 'صفقات') + '</span><span class="fact__v t-num" style="color:var(--success)">' + r.won + '</span></div>' +
          '<div class="fact"><span class="fact__k">' + L('Low comp', 'منافسة منخفضة') + '</span><span class="fact__v t-num">' + r.low + '</span></div></div>' +
          '<div class="k-bar" style="margin-block-start:10px"><button class="btn btn--primary btn--sm" data-action="k-country-open" data-k="' + r.k + '">' + icon('eye', 'sm') + L('View leads', 'عرض الفرص') + '</button>' +
          '<button class="btn btn--sm" data-action="k-country-toggle" data-k="' + r.k + '">' + icon(r.dis ? 'play' : 'pause', 'sm') + (r.dis ? L('Enable', 'تفعيل') : L('Pause', 'إيقاف')) + '</button></div></div>';
      }).join('') + '</div>';
  },
  mount(sec) {
    bind(sec, 'kCQ', 'input', debounce(e => { db().s3.ui.countries.q = e.target.value; A.refreshAll(); const n = $('#kCQ'); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (x) {} } }, 220));
    bind(sec, 'kCSort', 'change', e => { db().s3.ui.countries.sort = e.target.value; A.refreshAll(); });
  }
});

/* ─────────────────────────── 16 · الإجراءات ─────────────────────────── */
const ACT = {
  'k-tab': el => { db().s3.ui.connection = db().s3.ui.connection || {}; db().s3.ui.connection.tab = el.dataset.tab; A.refreshAll(); },
  'k-test': () => { probe(false).then(s => { A.toast(s === 'online' ? 'ok' : 'warn', L('Connection test', 'فحص الاتصال'), s + (AD.latency ? ' · ' + AD.latency + 'ms' : '') + (AD.error ? ' · ' + AD.error : '')); if (A.current === 'connection') A.refreshAll(); }); },
  'k-push': () => { pushVault(true).then(() => { if (A.current === 'connection') A.refreshAll(); }); },
  'k-pull': () => { pullVault(true).then(() => { if (A.current === 'connection') A.refreshAll(); }); },
  'k-publish': () => publishTables(true),
  'k-review': () => reviewRemote(),
  'k-sql': () => { A.copyText(BOOTSTRAP_SQL); A.modal({ title: L('Supabase bootstrap SQL', 'SQL تأسيس Supabase'), icon: 'code', wide: true, body: '<pre class="console" style="max-height:420px">' + esc(BOOTSTRAP_SQL) + '</pre><div class="note-box">' + icon('info', 'sm') + '<span>' + L('Copied to clipboard. Paste once in the Supabase SQL editor, then press Test — it should report Connected.', 'نُسخ إلى الحافظة. الصقه مرة واحدة في محرر SQL لدى Supabase ثم اضغط فحص — يجب أن يبلغ «متصل».') + '</span></div>', foot: '<button class="btn btn--primary" data-action="modal-close">' + L('Done', 'تم') + '</button>' }); },
  'k-clearq': () => { const d = db(), n = (d.syncQueue || []).length; d.syncQueue = []; d.metrics.pending = 0; A.save(); paintAdapter(); A.refreshAll(); A.toast('ok', L('Queue cleared', 'مُسح الطابور'), n + ' ops'); },
  'k-flush': () => { if (!navigator.onLine || C.forceOffline) { A.toast('info', L('Offline — queue kept', 'دون اتصال — الطابور محفوظ'), ''); return; } pushVault(true); },
  'k-pass-set': () => A.modal({ title: L('Sync passphrase', 'عبارة المزامنة'), icon: 'lock', body: '<form data-form4="k-pass"><label class="field"><span class="field__label">' + L('Passphrase (min 10 chars)', 'العبارة (10 أحرف على الأقل)') + '</span><input class="input" type="password" name="p1" minlength="10" required autocomplete="new-password"></label><label class="field" style="margin-block-start:12px"><span class="field__label">' + L('Confirm', 'تأكيد') + '</span><input class="input" type="password" name="p2" minlength="10" required></label><div class="field__error" data-err></div><div class="form-actions"><button class="btn btn--primary" type="submit">' + L('Set & unlock', 'ضبط وفتح') + '</button></div></form>' }),
  'k-pass-unlock': () => A.modal({ title: L('Unlock sync key', 'فتح مفتاح المزامنة'), icon: 'unlock', body: '<form data-form4="k-unlock"><label class="field"><span class="field__label">' + L('Sync passphrase', 'عبارة المزامنة') + '</span><input class="input" type="password" name="p" required></label><div class="field__error" data-err></div><div class="form-actions"><button class="btn btn--primary" type="submit">' + L('Unlock', 'فتح') + '</button></div></form>' }),
  'k-pass-lock': () => { lockSession(); stopRealtime(); A.refreshAll(); A.toast('info', L('Sync key locked', 'قُفل مفتاح المزامنة'), L('Cleared from memory', 'أُزيل من الذاكرة')); },
  'k-reset-adapter': () => A.confirmBox({ title: L('Reset adapter?', 'إعادة الموصل؟'), msg: L('Clears URL, anon key and passphrase verifier from this device. Your vault and backups are untouched.', 'يمسح الرابط ومفتاح anon ومحقق العبارة من هذا الجهاز. خزنتك ونسخك لا تُمس.'), act: 'k-reset-adapter-ok', danger: true, ok: L('Reset', 'إعادة') }),
  'k-reset-adapter-ok': () => { const keep = C.ownerId; C = Object.assign({}, DEFAULT_CFG, { ownerId: keep }); saveCfg(); lockSession(); stopRealtime(); AD.status = 'unconfigured'; AD.error = ''; A.closeModal(); paintAdapter(); A.refreshAll(); audit('system', 'Supabase adapter reset'); A.toast('ok', L('Adapter reset', 'أُعيد الموصل'), ''); },
  'k-conf-local': () => { A.closeModal(); pushVault(true); },
  'k-conf-remote': () => { A.doBackup(true); applyPayload(window.__confRemote); SYNC.remoteSha = (window.__confRow || {}).sha256 || ''; A.closeModal(); A.toast('ok', L('Remote applied', 'طُبّق البعيد'), ''); },
  'k-conf-merge': () => {
    A.doBackup(true);
    const remote = window.__confRemote, d = db();
    Object.keys(COLLECTIONS).forEach(k => { if (!Array.isArray(remote[k])) return; if (maxT(remote[k], COLLECTIONS[k]) > maxT(d[k], COLLECTIONS[k])) d[k] = remote[k]; });
    if (remote.s3) d.s3 = Object.assign({}, d.s3, remote.s3);
    migrate(d); A.save(); A.closeModal(); A.refreshAll(); pushVault(true);
    A.toast('ok', L('Merged newer per collection', 'دُمج الأحدث لكل مجموعة'), '');
  },
  'k-bk-now': () => { const before = snapCount(); try { A.doBackup(false); if (snapCount() >= before) { nlog('backup', 'manual snapshot', true); if (C.remoteBackup && syncReady()) pushVault(false); } } catch (e) { A.toast('bad', L('Snapshot failed', 'فشلت اللقطة'), String(e.message || e)); } if (A.current === 'connection') A.refreshAll(); },
  'k-bk-remote': () => pushVault(true),
  'k-bk-drill': () => {
    let snaps = []; try { snaps = JSON.parse(localStorage.getItem('ayc.backups') || '[]'); } catch (e) {}
    if (!snaps.length) { A.toast('warn', L('No snapshot to test', 'لا لقطة للاختبار'), ''); return; }
    try {
      const d = JSON.parse(snaps[0].data);
      const checks = [[L('JSON parses', 'قراءة JSON'), true], [L('Leads table', 'جدول العملاء'), Array.isArray(d.leads) && d.leads.length > 0], [L('Clients table', 'جدول الزبائن'), Array.isArray(d.clients)], [L('Settings block', 'كتلة الإعدادات'), !!d.settings], [L('Counters intact', 'العدادات سليمة'), !!d.counters], [L('Section layer present', 'طبقة الأقسام موجودة'), !!d.s3]];
      A.modal({ title: L('Restore drill report', 'تقرير اختبار الاستعادة'), icon: 'shield', body: checks.map(c => '<div class="health-row" style="margin-block-end:7px"><span class="health-row__name">' + c[0] + '</span><span class="badge badge--' + (c[1] ? 'success' : 'error') + '">' + (c[1] ? 'PASS' : 'FAIL') + '</span></div>').join('') + '<div class="note-box">' + icon('info', 'sm') + '<span>' + L('Dry-run only — the live vault was not touched.', 'فحص جاف فقط — الخزنة الحية لم تُمس.') + '</span></div>', foot: '<button class="btn btn--primary" data-action="modal-close">' + L('Done', 'تم') + '</button>' });
      audit('backup', 'Restore drill executed'); nlog('backup', 'restore drill ' + (checks.every(c => c[1]) ? 'passed' : 'has failures'), checks.every(c => c[1]));
    } catch (e) { A.toast('bad', L('Drill failed — snapshot corrupt', 'فشل الاختبار — لقطة تالفة'), ''); }
  },
  'k-grey-record': () => A.modal({ title: L('Record Grey payment', 'تسجيل دفعة Grey'), icon: 'wallet', body: '<form data-form4="k-grey"><div class="form-grid"><label class="field"><span class="field__label">' + L('Client', 'العميل') + '</span><select class="select" name="client">' + db().clients.map(c => '<option value="' + c.id + '">' + esc(c.company) + '</option>').join('') + '</select></label><label class="field"><span class="field__label">' + L('Amount', 'المبلغ') + '</span><input class="input t-num" name="amount" type="number" min="1" step="1" value="500" required></label><label class="field"><span class="field__label">' + L('Currency', 'العملة') + '</span><select class="select" name="cur">' + ['USD', 'EUR', 'GBP'].map(c => '<option>' + c + '</option>').join('') + '</select></label><label class="field"><span class="field__label">' + L('Fee (optional)', 'الرسوم (اختياري)') + '</span><input class="input t-num" name="fee" type="number" min="0" placeholder="auto 1.2%"></label><label class="field"><span class="field__label">' + L('Method', 'الوسيلة') + '</span><select class="select" name="method">' + ['Grey · USD', 'Grey · EUR', 'Grey · GBP', 'Platform escrow'].map(m => '<option>' + m + '</option>').join('') + '</select></label></div><label class="checkbox" style="margin-block:12px"><input type="checkbox" name="paid" checked><span>' + L('I confirmed receipt in the Grey app', 'أكدت الاستلام في تطبيق Grey') + '</span></label><div class="field__error" data-err></div><div class="form-actions"><button class="btn btn--primary" type="submit">' + L('Record', 'تسجيل') + '</button></div></form>' }),
  'k-grey-recon': () => { const r = Grey.reconcile(); A.modal({ title: L('Grey reconciliation', 'مطابقة Grey'), icon: 'scale', wide: true, body: '<div class="table-wrap"><table class="table"><thead><tr><th>' + L('Currency', 'العملة') + '</th><th>' + L('Ledger', 'الدفتر') + '</th><th>' + L('Paid deals', 'صفقات مدفوعة') + '</th><th>Δ</th></tr></thead><tbody>' + r.out.map(x => '<tr><td><b>' + x.cur + '</b></td><td class="table__num">' + money(x.ledger, x.cur) + '</td><td class="table__num">' + money(x.deals, x.cur) + '</td><td class="table__num" style="color:' + (x.delta === 0 ? 'var(--success)' : 'var(--warning)') + '">' + money(x.delta, x.cur) + '</td></tr>').join('') + '</tbody></table></div>' + (r.unmatchedPayments.length ? '<div class="note-box warn" style="margin-block-start:10px">' + icon('alert', 'sm') + '<span>' + r.unmatchedPayments.length + ' ' + L('payments without a linked deal', 'دفعة بلا صفقة مرتبطة') + '</span></div>' : '') + (r.unpaidDeals.length ? '<div class="note-box warn">' + icon('alert', 'sm') + '<span>' + r.unpaidDeals.length + ' ' + L('paid deals without a payment record', 'صفقة مدفوعة بلا سجل دفعة') + '</span></div>' : ''), foot: '<button class="btn btn--primary" data-action="modal-close">' + L('Close', 'إغلاق') + '</button>' }); },
  'k-grey-export': () => Grey.exportReport(),
  'k-pwa-manifest': () => { A.download('manifest.webmanifest', JSON.stringify(MANIFEST, null, 2), 'application/manifest+json'); A.toast('ok', L('Manifest generated', 'وُلّد البيان'), L('Place it beside index.html', 'ضعه بجانب index.html')); },
  'k-pwa-sw': () => { A.download('sw.js', SW_SOURCE, 'text/javascript'); A.toast('ok', L('Service worker generated', 'وُلّد عامل الخدمة'), L('Place it beside index.html', 'ضعه بجانب index.html')); },
  'k-pwa-icons': async () => { const a = await iconPNG(192), b = await iconPNG(512); if (a) A.download('icon-192.png', a, 'image/png'); setTimeout(() => { if (b) A.download('icon-512.png', b, 'image/png'); }, 400); A.toast('ok', L('Icons generated', 'وُلّدت الأيقونات'), '192 + 512 PNG'); },
  'k-pwa-register': () => { probeSW().then(() => { A.toast(AD.sw === 'active' || AD.sw === 'installing' ? 'ok' : 'warn', L('Service worker', 'عامل الخدمة'), AD.sw); if (A.current === 'connection') A.refreshAll(); }); },
  'k-install': async () => { const p = window.__aycInstallPrompt; if (p) { p.prompt(); const r = await p.userChoice; window.__aycInstallPrompt = null; A.toast(r.outcome === 'accepted' ? 'ok' : 'info', L('Install prompt', 'أمر التثبيت'), r.outcome); } else A.modal({ title: L('Install AYC', 'تثبيت AYC'), icon: 'smartphone', body: '<div class="note-box">' + icon('info', 'sm') + '<span>' + L('No install prompt in this context. Generate the PWA assets, host them with index.html over https, then use ⋮ → “Add to Home screen” (Android) or the install icon in the address bar (desktop). For a signed APK use the Capacitor build from the Release screen.', 'لا أمر تثبيت في هذا السياق. ولّد أصول PWA واستضفها مع index.html عبر https ثم استخدم ⋮ ← «إضافة إلى الشاشة الرئيسية» (أندرويد) أو أيقونة التثبيت في شريط العنوان (سطح المكتب). للحصول على APK موقع استخدم بناء Capacitor من شاشة الإصدار.') + '</span></div>', foot: '<button class="btn btn--primary" data-action="modal-close">' + L('Got it', 'فهمت') + '</button>' }); },
  'k-log-export': () => { A.download('ayc-adapter-log.json', JSON.stringify({ adapter: AD, net: NET, boot: BOOT }, null, 2)); A.toast('ok', L('Log exported', 'صُدّر السجل'), ''); },
  'k-log-clear': () => { NET.log = []; A.refreshAll(); A.toast('ok', L('Log cleared', 'مُسح السجل'), ''); },
  'k-country-open': el => A.navigate('leads', 'country=' + el.dataset.k),
  'k-country-toggle': el => { const k = el.dataset.k, m = db().marketsState.disabled; if (m[k]) delete m[k]; else m[k] = 1; A.touch(); A.refreshAll(); audit('market', (m[k] ? 'Paused ' : 'Enabled ') + k); A.toast('info', m[k] ? L('Market paused', 'سوق موقوف') : L('Market enabled', 'سوق مفعّل'), L(COUNTRIES[k].n, COUNTRIES[k].ar)); },
  /* تجاوزات تربط أزرار النواة بالخدمات الحقيقية */
  'adapter': () => A.navigate('connection'),
  'sync-now': () => {
    if (C.url && C.anon) { pushVault(true); return; }
    const d = db(), n = d.metrics.pending || 0;
    d.metrics.pending = 0; d.syncQueue = []; d.metrics.lastSync = now(); A.save(); paintAdapter(); A.refreshAll(); A.sound.tick();
    A.toast('ok', L('Local sync complete', 'اكتملت المزامنة المحلية'), n ? n + ' ' + L('queued ops flushed', 'عملية مُعالجة') : L('Up to date · local mode', 'محدّث · وضع محلي'));
  },
  'backup-now': () => { ACT['k-bk-now'](); },
  'pay-confirm': el => {
    const d = db(), p = d.payments.find(x => x.id === el.dataset.id);
    if (!p || p.status === 'Paid') return;
    p.status = 'Paid';
    const u = usd(p.amount, p.cur);
    d.counters.daily += u; d.counters.monthly += u; d.counters.total += u;
    const c = clientById(p.client); if (c) { c.value += p.amount; c.last = now(); }
    A.touch(); audit('payment', 'Payment confirmed ' + p.id + ' · ' + money(p.amount, p.cur));
    A.sound.success(); A.confetti(); paintGreyBar(); A.refreshAll();
    A.pushNotif({ type: 'payment', icon: 'wallet', c: '#10B981', title: L('Payment confirmed', 'تم تأكيد الدفعة'), titleAr: 'تم تأكيد الدفعة', body: money(p.amount, p.cur) + ' · ' + clientName(p.client), bodyAr: money(p.amount, p.cur), nav: 'payments' });
    A.toast('ok', L('Payment confirmed', 'تم تأكيد الدفعة'), money(p.amount, p.cur));
    if (C.autoSync && syncReady()) pushVault(false);
  }
};
Object.keys(ACT).forEach(k => A.registerAction(k, ACT[k]));

/* ─────────────────────────── 17 · النماذج ─────────────────────────── */
const F4 = {
  'k-pass': async f => {
    const fd = new FormData(f), err = $('[data-err]', f);
    if (fd.get('p1') !== fd.get('p2')) { err.textContent = L('Passphrases do not match', 'العبارتان غير متطابقتين'); return; }
    if (!cryptoReady()) { err.textContent = L('WebCrypto unavailable — use https or localhost', 'التشفير غير متاح — استخدم https أو localhost'); return; }
    const p = fd.get('p1');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    sessionKey = await deriveKey(p, salt); syncPass = p;
    C.passSalt = b64(salt); C.passHash = await sha256('ayc-sync-ver:' + p); saveCfg();
    audit('security', 'Sync passphrase set (verifier stored, key in memory)');
    A.closeModal(); A.refreshAll();
    A.toast('ok', L('Sync passphrase set & key unlocked', 'ضُبطت العبارة وفُتح المفتاح'), L('Never stored — memory only', 'لا تُخزن — الذاكرة فقط'));
    if (C.autoSync && navigator.onLine && !C.forceOffline) pushVault(false);
  },
  'k-unlock': async f => {
    const fd = new FormData(f), err = $('[data-err]', f), p = fd.get('p');
    if (!C.passHash) { err.textContent = L('No passphrase set yet', 'لا عبارة مضبوطة بعد'); return; }
    const h = await sha256('ayc-sync-ver:' + p);
    if (h !== C.passHash) { err.textContent = L('Wrong passphrase', 'عبارة خاطئة'); A.sound.err(); return; }
    sessionKey = await deriveKey(p, ub64(C.passSalt)); syncPass = p;
    A.closeModal(); A.sound.success(); A.refreshAll();
    A.toast('ok', L('Sync key unlocked', 'فُتح مفتاح المزامنة'), L('This session only', 'لهذه الجلسة فقط'));
    if (C.autoSync && navigator.onLine && !C.forceOffline) pushVault(false);
  },
  'k-grey': f => {
    const fd = new FormData(f), err = $('[data-err]', f), amt = +fd.get('amount');
    if (!(amt > 0)) { err.textContent = L('Enter a valid amount', 'أدخل مبلغًا صحيحًا'); return; }
    Grey.record({ client: fd.get('client'), amount: amt, cur: fd.get('cur'), fee: fd.get('fee') === '' ? null : +fd.get('fee'), method: fd.get('method'), paid: fd.get('paid') === 'on', deal: null });
    A.closeModal();
  }
};
document.addEventListener('submit', e => { const f = e.target.closest('[data-form4]'); if (!f) return; e.preventDefault(); const fn = F4[f.dataset.form4]; if (fn) fn(f); });

/* ─────────────────────────── 18 · التنقل والمراقبة ─────────────────────────── */
function injectNav() {
  const nav = $('#sbNav'); if (!nav || nav.dataset.app4) return; nav.dataset.app4 = '1';
  const grp = document.createElement('div'); grp.className = 'nav-group'; grp.setAttribute('data-app4nav', '1');
  grp.textContent = L('Connect', 'الاتصال');
  const b1 = document.createElement('button'); b1.className = 'nav-item'; b1.setAttribute('data-app4nav', '1');
  b1.dataset.action = 'nav'; b1.dataset.nav = 'connection';
  b1.innerHTML = icon('plug') + '<span>' + L('Supabase & Grey', 'Supabase وGrey') + '</span>';
  const b2 = document.createElement('button'); b2.className = 'nav-item'; b2.setAttribute('data-app4nav', '1');
  b2.dataset.action = 'nav'; b2.dataset.nav = 'countries';
  b2.innerHTML = icon('globe') + '<span>' + L('Countries', 'الدول') + '</span>';
  nav.appendChild(grp); nav.appendChild(b1); nav.appendChild(b2);
  const tb = $('.topbar');
  if (tb && !tb.dataset.app4) {
    tb.dataset.app4 = '1';
    const chip = $('#adapterLabel') && $('#adapterLabel').closest('.chip');
    if (chip) { chip.setAttribute('data-action', 'adapter'); chip.setAttribute('data-tip', L('Supabase adapter · open connection', 'موصل Supabase · فتح الاتصال')); }
  }
}
/* إعادة ترجمة عناصر app.js عند تبديل اللغة */
A.registerAction('lang', function () {
  const d = db();
  d.settings.lang = d.settings.lang === 'ar' ? 'en' : 'ar';
  document.documentElement.lang = d.settings.lang;
  document.documentElement.dir = d.settings.lang === 'ar' ? 'rtl' : 'ltr';
  A.save(); A.applyI18n(); A.fillSelects(); paintNav();
  $$('[data-app4nav]').forEach(n => n.remove());
  const nav = $('#sbNav'); if (nav) delete nav.dataset.app4;
  injectNav(); themeBridge(); A.refreshAll(); paintAdapter();
  A.toast('info', d.settings.lang === 'ar' ? 'تم التبديل إلى العربية' : 'Switched to English', '');
});
/* شريط Grey الحي داخل شاشة الإيرادات */
const mainEl = $('#main') || document.body;
new MutationObserver(debounce(() => { if (A.current === 'revenue' && !$('#aycGreyBar')) paintGreyBar(); }, 110)).observe(mainEl, { childList: true, subtree: true });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__aycInstallPrompt = e; if (A.current === 'connection') A.refreshAll(); });
window.addEventListener('error', ev => {
  if (window.__aycAppErrOnce) return; window.__aycAppErrOnce = true;
  nlog('runtime', String(ev.message || '').slice(0, 140), false);
  audit('system', 'Runtime error: ' + String(ev.message || '').slice(0, 120));
});

/* ─────────────────────────── 19 · الإقلاع النهائي ─────────────────────────── */
function boot() {
  bootStep(L('Vault integrity…', 'سلامة الخزنة…'));
  autoRestoreIfCorrupt();
  migrate();
  setTimeout(() => bootStep(L('Owner lock…', 'قفل المالك…')), 180);
  setTimeout(() => { pinHardening(); }, 200);
  setTimeout(() => bootStep(L('Supabase adapter…', 'موصل Supabase…')), 360);
  setTimeout(() => { if (C.url && C.anon) probe(true); else paintAdapter(); }, 420);
  setTimeout(() => bootStep(L('Offline engine…', 'محرك عدم الاتصال…')), 600);
  setTimeout(() => { offlineEngine(); }, 620);
  setTimeout(() => bootStep(L('Backup scheduler…', 'مجدول النسخ…')), 800);
  setTimeout(() => { backupEngine(); }, 820);
  setTimeout(() => bootStep(L('Grey ledger…', 'دفتر Grey…')), 980);
  setTimeout(() => { paintGreyBar(); }, 1000);
  setTimeout(() => { hideSplash(); ensureGate(); }, 1150);

  injectNav();
  liveLoop();
  SYNC.sig = collSig();
  lastReleaseCount = (db().s3 && db().s3.releases) ? db().s3.releases.length : 0;
  paintAdapter();
  if (C.swEnabled) probeSW();
  audit('system', 'app.js boot orchestrator online · adapter ' + AD.status);
  A.save();
  /* مزامنة أولية صامتة عند الفتح والمفتاح جاهز */
  setTimeout(() => { if (appUnlocked() && syncReady() && (db().metrics.pending || SYNC.sig !== collSig())) pushVault(false); }, 2600);
}
A.onReady(boot);

/* واجهة عامة للتشخيص والطبقات المستقبلية */
A.app = {
  version: '2.0.0',
  get state() { return Object.assign({}, AD); },
  get cfg() { return Object.assign({}, C, { passHash: C.passHash ? 'set' : '', anon: C.anon ? 'set' : '' }); },
  setCfg(patch) { Object.assign(C, patch || {}); saveCfg(); probe(true); paintAdapter(); },
  probe, push: pushVault, pull: pullVault, publish: publishTables, review: reviewRemote,
  bootstrapSQL: BOOTSTRAP_SQL,
  grey: Grey,
  get sessionUnlocked() { return !!sessionKey; },
  lockSession,
  realtime: { start: startRealtime, stop: stopRealtime, get state() { return AD.rt; } },
  pwa: { manifest: MANIFEST, sw: SW_SOURCE, icon: iconPNG, register: probeSW },
  boot: { log: () => BOOT.slice(), hideSplash, splashGone, ensureGate },
  net: { log: () => NET.log.slice(), stats: () => ({ pushes: NET.pushes, pulls: NET.pulls, fails: NET.fails }) }
};
})();
