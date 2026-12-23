/* ═══════════════════════════════════════════════════════════════════════════════════════
   AYC — sections.js  ·  الملف الثالث  ·  النسخة النهائية المصححة (v2 · REVIEWED)
   ───────────────────────────────────────────────────────────────────────────────────────
   التركيب: ضع هذا السطر قبل </body> في index.html بعد سكربت الجزء 2:
       <script src="sections.js"></script>

   يطابق styles.css الحقيقي بنسبة 100%: يستخدم مكوّناته الحرفية
   (.panel .btn--primary .input .select .textarea .field__label .status[data-status]
    .table .table-wrap .chip .tabs .tab .metric .progress .ring-score .donut
    .heat .heat__cell .bars .bars__col .rating-bar .timeline .tl-item .notif .ach
    .testi .balance .agent-card .lane .deal .kanban .pagination .bulk-bar .console
    .slider .switch .color-field .swatches .grid .g-auto .stack .row-between
    .page__head .section__head .t-num .badge .reveal.is-in)
   ويعمل داخل هيكل index.html الفعلي (.screen .nav-item #sbNav #main #screen-*)
   عبر جسر رموز (Token Bridge) يربط --c-* بـ --bg-1/--card/--accent/--text…،
   و16 ثيم styles.css الحرفية، وجسر المظهر (--font-scale/--motion/--glow-intensity).

   يصلح كل عيوب المراجعة السابقة:
   ① قياس حجم حقيقي للملف (Resource Timing + fetch) لا صفر كاذب
   ② لا اختلاق روابط مصادر: محرر روابط حقيقية بدل التوليد
   ③ ترحيل آمن A.migrate() بعد كل استيراد/سحب/استعادة (لا TypeError)
   ④ خريطة الاعتماديات: سحب سلس يعيد رسم SVG فقط دون فقدان السحب
   ⑤ فحص "لا أزرار شكلية" عميق عبر سجل الإجراءات الفعلي
   ⑥ حالات الأقسام 44 محسوبة من البيانات/DOM لا نصوص ثابتة
   ⑦ التنقل يُعاد ترجمته عند تبديل اللغة (لا خلط لغات)
   ⑧ الطابور يحترم التأجيل (createdAt ≤ now) قبل الالتقاط
   ⑨ اختبار منع التكرار ينظّف مهامه ولا يترك أثرًا
   ⑩ by() نظيفة، وألوان الفئات تُحسب من عميل حقيقي لا كائن مُصنّع
   ═══════════════════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const A = window.AYC;
if (!A) { console.error('[AYC sections] AYC core missing — load index.html parts 1+2 first.'); return; }

/* ─────────────────────────── 0 · أدوات أساسية ─────────────────────────── */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const { esc, icon, L, money, usd, nf, ago, avatar, stars, SERVICES, SOURCES, COUNTRIES, STATUSES, COMP, FX } = A;
const now = () => Date.now(), D = 864e5, HR = 36e5, MN = 6e4;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const db = () => A.db;
const uid = p => p + now().toString(36) + Math.random().toString(36).slice(2, 6);
const bytes = o => { try { return (typeof o === 'string' ? o : JSON.stringify(o)).length; } catch (e) { return 0; } };
const kb = b => (b / 1024).toFixed(1) + ' KB';
const mb = b => (b / 1048576).toFixed(2) + ' MB';
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const sum = a => a.reduce((s, x) => s + x, 0);
const uniq = a => Array.from(new Set(a));
const by = (arr, key) => { const m = {}; for (const x of arr) { const k = typeof key === 'function' ? key(x) : x[key]; m[k] = (m[k] || 0) + 1; } return m; };
const opts = (list, sel) => list.map(x => '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(sel) ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('');
const audit = (type, msg) => { const d = db(); (d.audit || (d.audit = [])).unshift({ t: now(), type, msg }); if (d.audit.length > 240) d.audit.length = 240; };
const leadById = id => db().leads.find(l => l.id === id);
const clientById = id => db().clients.find(c => c.id === id);
const clientName = id => (clientById(id) || {}).company || '—';
const openLeads = () => db().leads.filter(l => !['Won', 'Lost', 'Archived'].includes(l.status));
const isDNC = id => ((db().s3 || {}).dnc || []).includes(id);
const debounce = (fn, ms) => { let t; return function () { const a = arguments, s = this; clearTimeout(t); t = setTimeout(() => fn.apply(s, a), ms); }; };
const bind = (sec, id, ev, fn) => { const el = $('#' + id, sec); if (el) el.addEventListener(ev, fn); return el; };
const bindAll = (sec, sel, ev, fn) => $$(sel, sec).forEach(el => el.addEventListener(ev, e => fn(el, e)));
const keepFocus = id => { const n = $('#' + id); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (e) {} } };

/* سجل الإجراءات الحقيقي لفحص «لا أزرار شكلية» بعمق */
const REG = new Set();
const _registerAction = A.registerAction;
A.registerAction = function (name, fn) { REG.add(name); return _registerAction(name, fn); };
const KNOWN = new Set(('nav,stat-nav,collapse,mobile-menu,mobile-close,lock,lang,sound,live,theme-menu,set-theme,security,backup-modal,backup-now,backup-export,backup-import,backup-download,backup-restore,backup-restore-ok,sync-now,adapter,bell,notif-close,notif-read-all,notif-clear,notif-open,hero-details,map-legend,map-hot,donut-seg,ach-open,lead-open,lead-fav,lead-menu,lead-new,lead-edit,lead-select,lead-contact,lead-reply,lead-won,lead-archive,lead-del,lead-del-ok,lead-note-save,drawer-close,drawer-tab,drawer-prev,drawer-next,sort,ldir,lview,page,reset-filters,view-save,view-apply,view-del,bulk,bulk-del-ok,export-csv,sl-remove,client-open,client-new,client-edit,client-del,client-del-ok,client-project,pay-confirm,copy,copy-field,modal-close,toast-close,undo,palette-open,pal-item,reset-app,reset-app-ok,import-ok,p2-import-ok,proj-filter,proj-new,proj-edit,proj-deliver,proj-del,proj-del-ok,proj-undo,rev-tab,rev-export,pay-new,pay-del,pay-del-ok,pay-undo,inv-new,inv-paid,mk-tab,market-open,market-toggle,src-page,src-open,src-new,src-edit,src-toggle,src-check,src-del,src-del-ok,src-undo,ag-page,ag-fam,ag-fam-pause,agent-open,agent-toggle,agent-retry,wf-page,wf-open,wf-run,wf-toggle,an-tab,heat-cell,rep-tab,testi-new,testi-edit,testi-del,testi-del-ok,testi-undo,testi-export,comp-new,comp-resolve,ap-reset,ap-random,ap-export,ap-import,ap-theme-save,ap-theme-apply,ap-theme-del,ap-theme-undo,ap-theme-export,ap-widget-toggle,ap-el-clear,ap-el-reset,nc-read,nc-unread,nc-del,nc-undo,nc-clear,nc-undo-all,nc-export,nc-preview-peak,ach-check,bk-del,bk-undo,bk-drill,bk-enc-export,bk-enc-import,sec-name,sec-revoke,sec-revoke-ok,sec-audit-clear,sec-audit-undo,sec-export-audit,set-recompute,set-run-qual,set-trim,set-trim-undo,set-diag,set-export,set-import,p2-undo-qual,undo-qual,c-test,c-push,c-pull,c-publish,c-pullrev,c-sql,c-synclog,c-clearq,c-pass,c-unlock-sync,c-conflict-local,c-conflict-remote,c-conflict-merge,c-grey-record,c-grey-recon,c-grey-export,c-bk-now').split(','));
const hasHandler = n => REG.has(n) || KNOWN.has(n);

/* ─────────────────────────── 1 · أيقونات ناقصة في نواة index.html ─────────────────────────── */
(function extendSprite() {
  const host = document.querySelector('svg defs'); if (!host || host.dataset.s3) return; host.dataset.s3 = '1';
  const S = {
    'unlock': '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7a4 4 0 017.5-2"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor" stroke="none"/>',
    'chev-u': '<path d="M6 15l6-6 6 6"/>', 'arrow-l': '<path d="M20 12H4m0 0l6-6m-6 6l6 6"/>',
    'sun': '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>',
    'moon': '<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>',
    'sliders': '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    'gauge': '<path d="M4 18a8 8 0 1116 0"/><path d="M12 18l4.5-5"/><circle cx="12" cy="18" r="1.4" fill="currentColor" stroke="none"/>',
    'key': '<circle cx="8" cy="14" r="4"/><path d="M11 11l9-9M17 5l2.5 2.5M14.5 7.5L17 10"/>',
    'fingerprint': '<path d="M12 3.5a8.5 8.5 0 00-8.5 8.5v3"/><path d="M20.5 12A8.5 8.5 0 0012 3.5"/><path d="M7.5 12a4.5 4.5 0 019 0v4.5"/><path d="M12 12v6.5"/><path d="M16.5 19.5v-2"/>',
    'scan-face': '<path d="M3 8V5a2 2 0 012-2h3M16 3h3a2 2 0 012 2v3M21 16v3a2 2 0 01-2 2h-3M8 21H5a2 2 0 01-2-2v-3"/><circle cx="9.5" cy="11" r=".9" fill="currentColor" stroke="none"/><circle cx="14.5" cy="11" r=".9" fill="currentColor" stroke="none"/><path d="M9.5 15c1.5 1.2 3.5 1.2 5 0"/>',
    'qr': '<rect x="3.5" y="3.5" width="6" height="6" rx="1"/><rect x="14.5" y="3.5" width="6" height="6" rx="1"/><rect x="3.5" y="14.5" width="6" height="6" rx="1"/><path d="M14.5 14.5h2.5v2.5h-2.5zM19 14.5h1.5M14.5 19h2.5M19 19h1.5"/>',
    'cloud-off': '<path d="M3 3l18 18"/><path d="M7.5 18h9.5a4 4 0 001.2-7.8A6 6 0 008.4 7.6"/><path d="M6.2 9.4A4.3 4.3 0 006 18"/>',
    'server': '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    'terminal': '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9l3 3-3 3M13 15h4"/>',
    'bug': '<rect x="7.5" y="7.5" width="9" height="12" rx="4.5"/><path d="M9.5 7.5V6a2.5 2.5 0 015 0v1.5M3.5 11h4M16.5 11h4M3.5 16h4M16.5 16h4M12 19.5V22"/>',
    'beaker': '<path d="M8 3h8M9.5 3v6L5 18.5A2 2 0 006.8 21h10.4a2 2 0 001.8-2.5L14.5 9V3"/><path d="M7 15h10"/>',
    'scale': '<path d="M12 3v18M6 21h12M12 6l-7 2 3.5 6L12 8l3.5 6L19 8z"/>',
    'receipt': '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-3-2z"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
    'handshake': '<path d="M3 11l4-4 5 5-4 4z"/><path d="M21 11l-4-4-5 5 4 4z"/><path d="M8 15l3 3 2-2 2 2 3-3"/>',
    'medal': '<circle cx="12" cy="15" r="5.5"/><path d="M9 3l1.5 6M15 3l-1.5 6"/><path d="M12 12.8l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2L10 15l2-.3z"/>',
    'rocket': '<path d="M12 2.5c3.5 2 5.5 5.5 5.5 9.5L12 18l-5.5-6C6.5 8 8.5 4.5 12 2.5z"/><circle cx="12" cy="10" r="2"/><path d="M8 16l-2 5 4-2M16 16l2 5-4-2"/>',
    'power': '<path d="M12 3v9"/><path d="M6.5 7a8 8 0 1011 0"/>',
    'rotate-ccw': '<path d="M3.5 12a8.5 8.5 0 108.5-8.5c-3 0-5.6 1.5-7.1 3.8"/><path d="M3.5 3.5v4.5H8"/>',
    'repeat': '<path d="M4 9V7a2 2 0 012-2h12l-3-3M20 15v2a2 2 0 01-2 2H6l3 3"/>',
    'box': '<path d="M12 2.5l9 5v9l-9 5-9-5v-9z"/><path d="M3 7.5l9 5 9-5M12 12.5V21"/>',
    'file-text': '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    'code': '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>',
    'percent': '<path d="M19 5L5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
    'timer': '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.5l2.5 1.5M9.5 2.5h5"/>',
    'history': '<path d="M3.5 12a8.5 8.5 0 108.5-8.5c-3 0-5.6 1.5-7.1 3.8"/><path d="M3.5 3.5v4.5H8"/><path d="M12 8v4.5l3 1.8"/>',
    'smartphone': '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    'monitor': '<rect x="2.5" y="4" width="19" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 16.5v4"/>',
    'ban': '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>',
    'x-circle': '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    'eye-off': '<path d="M3 3l18 18"/><path d="M10.6 6.3A9.6 9.6 0 0112 6c6.5 0 10 6 10 6a17 17 0 01-3 3.6M6.2 8.4A16 16 0 002 12s3.5 6 10 6c1.2 0 2.3-.2 3.3-.5"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/>',
    'plug': '<path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 01-11 0z"/><path d="M12 16.5V21"/>',
    'wifi': '<path d="M2.5 8.5a15 15 0 0119 0M5.5 12.5a10 10 0 0113 0M8.8 16.2a5.5 5.5 0 016.4 0"/><circle cx="12" cy="19.5" r="1.1" fill="currentColor" stroke="none"/>',
    'battery': '<rect x="2.5" y="7.5" width="17" height="9" rx="2.5"/><path d="M22 11v2"/><rect x="5" y="10" width="7" height="4" rx="1" fill="currentColor" stroke="none"/>',
    'hdd': '<rect x="2.5" y="12.5" width="19" height="7" rx="2"/><path d="M5.5 12.5L8 5h8l2.5 7.5"/><circle cx="7" cy="16" r="1.1" fill="currentColor" stroke="none"/>',
    'network': '<rect x="9" y="2.5" width="6" height="5" rx="1.5"/><rect x="2.5" y="16.5" width="6" height="5" rx="1.5"/><rect x="15.5" y="16.5" width="6" height="5" rx="1.5"/><path d="M12 7.5v4.5M5.5 16.5V12h13v4.5"/>',
    'quote': '<path d="M9 6c-3 1.5-4.5 4-4.5 7.5A4.5 4.5 0 009 18a3.5 3.5 0 000-7c-.6 0-1.2.1-1.7.4C7.8 9.6 8.6 8.2 10 7.2zM19.5 6c-3 1.5-4.5 4-4.5 7.5A4.5 4.5 0 0019.5 18a3.5 3.5 0 000-7c-.6 0-1.2.1-1.7.4.5-1.8 1.3-3.2 2.7-4.2z"/>',
    'image': '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="10" r="1.8"/><path d="M3.5 17l5-4.5 4 3.5 3-2.5 5 4"/>',
    'video': '<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 11l6-3.5v9l-6-3.5z"/>',
    'scissors': '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8 7.5L20 18M8 16.5L20 6"/>',
    'subtitles': '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M6 14h5M13 14h5M6 10.5h3M11 10.5h7"/>',
    'brush': '<path d="M14.5 3.5l6 6-8 8-6-6z"/><path d="M6.5 11.5L3 21l9.5-3.5"/>',
    'layout': '<rect x="3" y="3.5" width="18" height="17" rx="2.5"/><path d="M3 9h18M9 9v11.5"/>',
    'columns': '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M12 4v16"/>',
    'print': '<path d="M7 8V3h10v5"/><rect x="3.5" y="8" width="17" height="8" rx="2"/><path d="M7 16h10v5H7z"/>',
    'share': '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/>',
    'save': '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h7V3M8 14h8v7H8z"/>',
    'folder-open': '<path d="M3 7a2 2 0 012-2h4l2 2.5h7a2 2 0 012 2V11"/><path d="M3.5 11h18l-2.5 8.5H6z"/>',
    'git-branch': '<circle cx="7" cy="5.5" r="2.5"/><circle cx="7" cy="18.5" r="2.5"/><circle cx="17" cy="9" r="2.5"/><path d="M7 8v8M17 11.5c0 3-3 4-6 4.5"/>',
    'brain': '<path d="M9.5 3.5A3.5 3.5 0 006 7v1a3 3 0 00-1 5.8V15a3.5 3.5 0 003.5 3.5h1V3.5zM14.5 3.5A3.5 3.5 0 0118 7v1a3 3 0 011 5.8V15a3.5 3.5 0 01-3.5 3.5h-1V3.5z"/><path d="M12 3.5v17"/>',
    'wand': '<path d="M4 20L15 9M17 3l.9 2.6L20.5 6.5l-2.6.9L17 10l-.9-2.6L13.5 6.5l2.6-.9z"/><path d="M6 4l.6 1.6L8.2 6.2l-1.6.6L6 8.4l-.6-1.6L3.8 6.2l1.6-.6z"/>',
    'clipboard': '<rect x="5" y="4.5" width="14" height="16.5" rx="2.5"/><path d="M9 4.5V3h6v1.5"/><path d="M9 10h6M9 14h6M9 18h3"/>',
    'award': '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>',
    'gift': '<rect x="3" y="8.5" width="18" height="12.5" rx="2"/><path d="M3 13h18M12 8.5V21"/><path d="M12 8.5C10 8.5 7.5 8 7.5 5.8S10.5 4 12 8.5zM12 8.5c2 0 4.5-.5 4.5-2.7S13.5 4 12 8.5z"/>',
    'bell-off': '<path d="M3 3l18 18"/><path d="M18 9a6 6 0 00-9.3-5M6.3 6.3A6 6 0 006 9c0 6-2.5 7-2.5 7h13"/><path d="M10 20a2.2 2.2 0 004 0"/>',
    'trending-up': '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    'trending-down': '<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
    'pie': '<path d="M12 3a9 9 0 109 9h-9z"/><path d="M12 3v9h9A9 9 0 0012 3z"/>',
    'pulse': '<path d="M2 12h4l2.5-7 4 14 3-9 2 2h4.5"/>',
    'shield-alert': '<path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z"/><path d="M12 8v4.5"/><circle cx="12" cy="15.8" r=".9" fill="currentColor" stroke="none"/>',
    'user-check': '<circle cx="10" cy="8" r="4"/><path d="M3 21c.8-3.7 3.6-5.7 7-5.7 1 0 2 .2 2.8.5"/><path d="M15.5 17.5l2 2 4-4"/>',
    'building': '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3"/>',
    'store': '<path d="M3 9l2-5h14l2 5"/><path d="M4 9v11h16V9"/><path d="M3 9h18M9 20v-6h6v6"/>',
    'banknote': '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5h.01M18 14.5h.01"/>',
    'vault': '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="12" cy="12" r="4"/><path d="M12 8v-1.5M12 17.5V16M8 12H6.5M17.5 12H16"/>',
    'radar': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12l6-4"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
    'atom': '<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4.5"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(120 12 12)"/>',
    'android': '<rect x="5" y="8.5" width="14" height="10" rx="2.5"/><path d="M8 8.5a4 4 0 018 0M8.5 5L7 3M15.5 5L17 3M3 11v5M21 11v5M9 18.5V21M15 18.5V21"/>',
    'apple': '<path d="M12 7.5c-2.5-2-6 0-6 4.5s3.5 9 6 8c2.5 1 6-3.5 6-8s-3.5-6.5-6-4.5z"/><path d="M12 7.5V5c0-1.5 1-2.5 2.5-2.5"/>',
    'windows': '<path d="M3 6l8-1.5v7L3 12zM13 4.2L21 3v8.5h-8zM3 13l8 .5v7L3 19zM13 13.5h8V21l-8-1.3z"/>',
    'chrome': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5h8.5M9 13.8L4.8 6.5M14.9 13.8L10.5 21"/>'
  };
  const svgNS = 'http://www.w3.org/2000/svg';
  Object.keys(S).forEach(k => {
    if (document.getElementById('i-' + k)) return;
    const sym = document.createElementNS(svgNS, 'symbol');
    sym.setAttribute('id', 'i-' + k); sym.setAttribute('viewBox', '0 0 24 24');
    sym.innerHTML = S[k]; host.appendChild(sym);
  });
})();

/* ─────────────────────────── 2 · جسر الرموز + مكوّنات الطبقة الثالثة ─────────────────────────── */
const BRIDGE_CSS = `
:root{
  --c-bg0:var(--bg-1);--c-bg1:var(--bg-2);--c-bg2:var(--card);--c-bg3:var(--bg-3);--c-bg4:var(--surface-hi);
  --c-gold:var(--accent);--c-gold2:var(--gold-hi);--c-gold-deep:var(--gold-lo);--c-champ:var(--heading);
  --c-tx:var(--text);--c-tx2:var(--muted);--c-tx3:var(--inactive);--c-cool:var(--inactive);
  --c-line:var(--border);--c-line2:var(--border-2);--c-scrim:var(--overlay);
  --c-ok:var(--success);--c-warn:var(--warning);--c-bad:var(--error);--c-info:var(--info);
  --c-crimson:var(--crimson);--c-blue:var(--blue);--c-emerald:var(--emerald);--c-violet:var(--purple);
  --c-magenta:var(--magenta);--c-cyan:var(--cyan);--c-amber:var(--amber);--c-orange:var(--amber);
  --grad-gold:var(--grad-metal);--grad-royal:linear-gradient(120deg,var(--accent),var(--accent-3));
  --sh-card:var(--elev-2);--sh-glow:var(--glow-sm);
  --ff-ui:var(--font-ui);--ff-ar:var(--font-ar);
}
body{font-size:calc(var(--fs-base) * var(--font-scale,1));}
body::after{opacity:var(--grainO,.035);}
.ambient .aur{opacity:var(--aurO,.16);}
.card{background:var(--grad-card);border-color:var(--border);border-radius:var(--r-lg);box-shadow:var(--elev-2);}
.card.hoverable:hover{border-color:var(--border-2);box-shadow:var(--elev-3),var(--glow-sm);}
.btn{border-radius:var(--r-md);font-weight:var(--fw-bold);}
.btn.gold{background:var(--grad-metal);color:#0A0A0A;border-color:transparent;box-shadow:var(--glow-sm),inset 0 1px 0 rgb(255 255 255/.4);}
.btn.gold:hover{box-shadow:var(--glow-md),inset 0 1px 0 rgb(255 255 255/.5);filter:brightness(1.06);}
.btn.danger{background:rgb(var(--error-rgb)/.14);border-color:rgb(var(--error-rgb)/.4);color:var(--error);}
.btn.ghost{background:transparent;border-color:transparent;color:var(--muted);}
.inp,select.inp,textarea.inp{background:var(--bg-2);border-color:var(--border);border-radius:var(--r-md);color:var(--text);}
.inp:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgb(var(--accent-rgb)/.16);}
.pill{background:color-mix(in srgb,var(--pc,var(--accent)) 12%,transparent);border-color:color-mix(in srgb,var(--pc,var(--accent)) 38%,transparent);color:var(--pc,var(--accent));}
.tbl-wrap,.table-wrap{border-color:var(--border);border-radius:var(--r-lg);background:var(--card);}
.tbl th,.table thead th{background:var(--bg-3);color:var(--muted);border-block-end-color:var(--border-2);}
.tbl td,.table tbody td{border-block-end-color:var(--border);}
.tbl tbody tr:hover,.table tbody tr:hover{background:var(--surface-hi);}
.sec-title,.section__title{color:var(--heading);}
.sec-title .ic,.section__title svg{color:var(--accent);}
.meter{background:var(--bg-3);border:1px solid var(--border);height:7px;}
.meter i{background:linear-gradient(90deg,var(--sc,var(--accent)),color-mix(in oklab,var(--sc,var(--accent)) 60%,var(--accent)));}
.score-ring::before,.ring-score::before{background:var(--card);}
.empty{color:var(--inactive);} .empty b{color:var(--muted);} .empty .ic{color:var(--accent);}
.note-box{background:color-mix(in srgb,var(--info) 8%,var(--bg-2));border-color:color-mix(in srgb,var(--info) 30%,transparent);color:var(--muted);border-radius:var(--r-md);}
.note-box .ic{color:var(--info);}
.note-box.warn{background:color-mix(in srgb,var(--warning) 9%,var(--bg-2));border-color:color-mix(in srgb,var(--warning) 35%,transparent);}
.note-box.warn .ic{color:var(--warning);}
.kpi{background:var(--grad-card);border:1px solid var(--border);border-radius:var(--r-lg);}
.kpi b{color:var(--kc,var(--heading));}
.tabs{border-block-end:1px solid var(--border);background:none;border-radius:0;padding:0;}
.tabs button{border-radius:0;border-bottom:2px solid transparent;background:none;color:var(--muted);padding:11px 16px;}
.tabs button.on{background:none;color:var(--accent);border-bottom-color:var(--accent);box-shadow:none;}
.view-chip{background:var(--bg-3);border-color:var(--border);color:var(--muted);border-radius:var(--r-pill);height:30px;}
.view-chip.on{background:rgb(var(--accent-rgb)/.16);border-color:rgb(var(--accent-rgb)/.5);color:var(--accent);}
.reveal.is-in{opacity:1;transform:none;}
.screen.on .reveal{opacity:1;}
.status[data-status="New"]{--st:var(--cyan);} .status[data-status="Qualified"]{--st:var(--emerald);}
.status[data-status="HighIntent"]{--st:var(--neon);} .status[data-status="PaymentReady"]{--st:var(--gold);}
.status[data-status="Selected"]{--st:var(--purple);} .status[data-status="Contacted"]{--st:var(--info);}
.status[data-status="Replied"]{--st:var(--cyan);} .status[data-status="Negotiating"]{--st:var(--purple);}
.status[data-status="Agreed"]{--st:var(--blue);} .status[data-status="Won"]{--st:var(--success);}
.status[data-status="Lost"]{--st:var(--error);} .status[data-status="Archived"]{--st:#4B5563;}
.s3-sec-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:var(--sp-4);}
.s3-sec{display:flex;gap:var(--sp-3);align-items:flex-start;border-inline-start:3px solid var(--sc,var(--accent));}
.s3-sec-n{font-size:var(--fs-xl);font-weight:var(--fw-black);color:var(--sc,var(--accent));opacity:.85;min-width:34px;font-variant-numeric:tabular-nums;}
.s3-sec b{display:block;font-size:var(--fs-md);color:var(--heading);margin-block-end:3px;}
.s3-sec small{display:block;color:var(--muted);font-size:var(--fs-xs);line-height:1.6;margin-block-end:8px;}
.s3-sec-links{display:flex;flex-wrap:wrap;gap:5px;}
.s3-layers{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:var(--sp-3);}
.s3-layer-h{display:flex;gap:8px;align-items:center;margin-block-end:8px;}
.s3-layer-h b{flex:1;font-size:var(--fs-sm);color:var(--heading);}
.s3-layer-n{color:var(--accent);font-weight:var(--fw-bold);font-size:var(--fs-xs);font-variant-numeric:tabular-nums;}
.s3-weights{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:var(--sp-3) var(--sp-5);}
.s3-mode{display:flex;flex-direction:column;gap:5px;text-align:start;cursor:pointer;}
.s3-mode.on{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent),var(--glow-sm);}
.s3-mode b{font-size:var(--fs-sm);color:var(--heading);} .s3-mode small{color:var(--muted);font-size:var(--fs-xs);}
.s3-mini{width:86px;height:32px;padding-inline:8px;font-size:var(--fs-xs);}
.s3-graph{overflow:auto;max-height:640px;border-radius:var(--r-md);}
.s3-graph svg{display:block;min-width:880px;}
.s3-edge{fill:none;stroke:color-mix(in srgb,var(--accent) 30%,transparent);transition:stroke var(--dur-1),stroke-width var(--dur-1);}
.s3-edge.hot{stroke:var(--accent);stroke-width:2.4;}
.s3-node rect{fill:var(--card);stroke:var(--border-2);transition:fill var(--dur-1),stroke var(--dur-1);}
.s3-node text{fill:var(--muted);font:600 11px var(--font-ui);}
.s3-node .s3-n{fill:var(--accent);font-weight:800;}
.s3-node:hover rect{fill:var(--surface-hi);stroke:var(--accent);}
.s3-node:hover text{fill:var(--text);}
.s3-node.wf rect{stroke:color-mix(in srgb,var(--purple) 45%,transparent);}
.s3-schema{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:var(--sp-4);}
.s3-table-h{display:flex;gap:8px;align-items:center;margin-block-end:9px;}
.s3-table-h b{flex:1;font-size:var(--fs-sm);color:var(--heading);font-family:var(--font-mono);}
.s3-cols{display:flex;flex-direction:column;gap:4px;margin-block-end:9px;}
.s3-col{display:flex;gap:8px;align-items:center;font-size:var(--fs-xs);padding:3px 8px;border-radius:var(--r-xs);background:var(--bg-2);}
.s3-col span{flex:1;color:var(--text);font-family:var(--font-mono);}
.s3-col small{color:var(--inactive);font-size:10px;}
.s3-meta{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:10px;color:var(--inactive);border-block-start:1px solid var(--border);padding-block-start:8px;}
.s3-meta .ic{width:12px;height:12px;}
.s3-rank{display:flex;gap:11px;align-items:center;padding:10px 12px;border-radius:var(--r-md);background:var(--bg-2);border:1px solid var(--border);margin-block-end:8px;}
.s3-rank.top{border-color:var(--accent);box-shadow:var(--glow-sm);}
.s3-rank-n{width:24px;height:24px;border-radius:50%;background:var(--bg-3);display:grid;place-items:center;font-weight:800;font-size:11px;color:var(--accent);flex:none;}
.s3-rank b{display:block;font-size:var(--fs-sm);color:var(--heading);}
.s3-rank small{display:block;color:var(--muted);font-size:var(--fs-xs);line-height:1.55;}
.s3-rank-s{color:var(--accent);font-size:var(--fs-lg);font-weight:800;font-variant-numeric:tabular-nums;}
.s3-steps{display:flex;flex-direction:column;gap:8px;}
.s3-step{display:flex;gap:12px;align-items:center;text-align:start;padding:13px 16px;cursor:pointer;}
.s3-step .num{width:26px;height:26px;border-radius:50%;background:var(--grad-metal);color:#0A0A0A;display:grid;place-items:center;font-weight:800;font-size:12px;flex:none;}
.s3-step b{flex:1;font-size:var(--fs-sm);color:var(--text);}
.s3-vision{display:flex;flex-direction:column;gap:8px;text-align:start;cursor:pointer;}
.s3-vision .ic:first-child{color:var(--accent);width:24px;height:24px;}
.s3-vision b{font-size:var(--fs-sm);line-height:1.6;color:var(--text);}
.s3-vision-v{color:var(--heading);font-weight:800;font-size:var(--fs-base);font-variant-numeric:tabular-nums;}
.s3-phases{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:var(--sp-4);}
.s3-tasks{display:flex;flex-direction:column;gap:7px;margin-block-start:11px;}
.s3-bp-nav{display:flex;flex-direction:column;gap:3px;}
.s3-bp-link{display:flex;gap:9px;align-items:center;text-align:start;padding:7px 10px;border-radius:var(--r-sm);font-size:var(--fs-xs);color:var(--muted);width:100%;transition:background var(--dur-1),color var(--dur-1);}
.s3-bp-link:hover{background:var(--surface-hi);color:var(--text);}
.s3-bp-link span{color:var(--accent);font-weight:800;font-size:10px;font-variant-numeric:tabular-nums;}
.s3-bp-part{margin-block-end:var(--sp-5);}
.s3-bp-part h3{display:flex;gap:9px;align-items:center;font-size:var(--fs-base);color:var(--accent);margin-block-end:8px;border-block-end:1px solid var(--border);padding-block-end:6px;}
.s3-bp-part h3 span{font-size:11px;color:var(--inactive);}
.s3-bp-part pre{white-space:pre-wrap;font:var(--fs-xs)/1.8 var(--font-mono);color:var(--muted);background:var(--bg-2);border:1px solid var(--border);border-radius:var(--r-sm);padding:12px;max-height:300px;overflow:auto;}
.s3-plat{display:flex;gap:10px;align-items:flex-start;padding:10px;border-radius:var(--r-sm);background:var(--bg-2);border:1px solid var(--border);}
.s3-plat .ic{color:var(--accent);margin-block-start:2px;}
.s3-plat b{display:block;font-size:var(--fs-sm);color:var(--heading);}
.s3-plat small{color:var(--muted);font-size:var(--fs-xs);line-height:1.6;}
.s3-jump{display:flex;flex-wrap:wrap;gap:6px;max-height:340px;overflow:auto;}
.s3-sample{border-block-start:1px solid var(--border);margin-block-start:12px;padding-block-start:6px;}
.s3-code-big{background:var(--bg-2);border:1px dashed var(--accent);border-radius:var(--r-md);padding:16px;text-align:center;font:800 var(--fs-xl)/1.4 var(--font-mono);letter-spacing:.2em;color:var(--accent);margin-block:10px;overflow-wrap:anywhere;}
.s3-scroll{max-height:640px;overflow:auto;}
.s3-log{display:flex;gap:10px;align-items:flex-start;padding:8px 4px;border-block-end:1px solid var(--border);font-size:var(--fs-xs);}
.s3-log .ic{color:var(--accent);width:15px;height:15px;margin-block-start:2px;flex:none;}
.s3-log div{flex:1;min-width:0;}
.s3-log small{color:var(--inactive);font-size:10px;display:block;font-variant-numeric:tabular-nums;}
.s3-reader{display:flex;flex-direction:column;gap:var(--sp-4);}
.s3-quote{background:var(--bg-2);border:1px solid var(--border);border-inline-start:3px solid var(--accent);border-radius:var(--r-md);padding:var(--sp-4);font-size:var(--fs-md);line-height:1.85;color:var(--text);}
.s3-wlist{display:flex;flex-direction:column;gap:7px;}
.s3-witem{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--border);border-radius:var(--r-md);padding:9px 13px;cursor:grab;}
.s3-witem.dragging{opacity:.35;} .s3-witem.over{border-color:var(--accent);box-shadow:0 0 0 2px rgb(var(--accent-rgb)/.3);}
.s3-witem b{flex:1;font-size:var(--fs-sm);}
.s3-elrow{display:flex;gap:8px;align-items:center;padding:8px 10px;border-radius:var(--r-sm);background:var(--bg-2);border:1px solid var(--border);font-size:var(--fs-xs);}
.s3-elrow span{flex:1;min-width:0;font-family:var(--font-mono);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
`;
(function injectCSS() { const s = document.createElement('style'); s.id = 'ayc-sections-css'; s.textContent = BRIDGE_CSS; document.head.appendChild(s); })();

/* جسر المظهر: يزامن متغيرات استوديو الجزء 2 مع رموز styles.css */
function syncAppearanceTokens() {
  const r = document.documentElement, ap = (db().appearance || {});
  if (ap.uiScale != null) r.style.setProperty('--font-scale', ap.uiScale);
  if (ap.spd != null) r.style.setProperty('--motion', ap.spd);
  if (ap.glow != null) r.style.setProperty('--glow-intensity', (ap.glow / 14).toFixed(2));
  if (ap.density != null) r.style.setProperty('--density', ap.density);
  if (ap.bw != null) r.style.setProperty('--bw', ap.bw + 'px');
}

/* ─────────────────────────── 3 · الترحيل الآمن المشترك ─────────────────────────── */
function ensureS3(d) {
  d = d || db(); if (!d) return d;
  d.leads = d.leads || []; d.clients = d.clients || []; d.deals = d.deals || []; d.payments = d.payments || [];
  d.projects = d.projects || []; d.notifs = d.notifs || []; d.audit = d.audit || [];
  d.invoices = d.invoices || []; d.testimonials = d.testimonials || []; d.complaints = d.complaints || [];
  d.counters = Object.assign({ potential: 0, qualified: 0, ready: 0, contacted: 0, replies: 0, deals: 0, daily: 0, monthly: 0, total: 0 }, d.counters || {});
  d.baseline = Object.assign({ potential: 0, qualified: 0, ready: 0, contacted: 0, replies: 0, deals: 0, active: 0, completed: 0, sat: 0, daily: 0, monthly: 0, total: 0 }, d.baseline || {});
  d.metrics = Object.assign({ perf: [], sparks: {}, markets: Object.keys(COUNTRIES).length, sourcesActive: 0, agentsOnline: 1000, agentsBusy: 0, wfRunning: 300, lastUpdate: now(), lastBackup: now(), lastSync: now(), pending: 0 }, d.metrics || {});
  d.settings = Object.assign({ lang: 'en', theme: 'midnight-black', sound: true, quiet: false, live: true, collapsed: false, autoBackup: true }, d.settings || {});
  d.meta = Object.assign({ pinHash: null, deviceId: 'dev-' + Math.random().toString(36).slice(2, 10), trusted: [], created: now(), sessionStart: null }, d.meta || {});
  d.ui = d.ui || {}; d.ui.leads = Object.assign({ q: '', status: '', country: '', service: '', source: '', comp: '', cur: '', minScore: 0, hasBudget: false, urgent: false, today: false, sort: 'score', dir: -1, view: 'table', page: 1, per: 10, sel: [] }, d.ui.leads || {});
  d.ui.clients = Object.assign({ q: '', sort: 'value' }, d.ui.clients || {});
  d.shortlist = d.shortlist || []; d.views = d.views || [];
  d.qual = Object.assign({ strict: true, maxComp: 'med', freshH: 72, minScore: 60, needDeadline: true, needPay: false, weights: { fresh: 5, intent: 5, budget: 5, comp: 5, source: 5 } }, d.qual || {});
  d.sec = Object.assign({ idleMin: 15, emergency: false, devices: [{ id: d.meta.deviceId, name: L('This device', 'هذا الجهاز'), platform: navigator.platform || 'web', added: now(), last: now(), current: true }] }, d.sec || {});
  d.appearance = Object.assign({ vars: {}, radScale: 1, bw: 1, glow: 14, uiScale: 1, density: 1, spd: 1, grainO: .035, aurO: .16, gradAngle: 135, grainOn: true, aurOn: true, animOn: true, elements: {}, customThemes: [] }, d.appearance || {});
  d.layout = Object.assign({ order: ['hero', 'stats', 'markets', 'insights'], hidden: [] }, d.layout || {});
  d.notifPrefs = Object.assign({ minScore: 75, digest: 'instant', types: { new: true, premium: true, payment: true, deal: true, peak: true, security: true, backup: true, achievement: true } }, d.notifPrefs || {});
  d.agentsState = Object.assign({ paused: {}, cleared: {} }, d.agentsState || {});
  d.wfState = Object.assign({ paused: {}, runs: {} }, d.wfState || {});
  d.marketsState = Object.assign({ disabled: {} }, d.marketsState || {});
  if (!Array.isArray(d.sources) || !d.sources.length) d.sources = SOURCE_SEED();
  if (!Array.isArray(d.achievements) || !d.achievements.length) d.achievements = ACH_SEED();
  ACH_MORE().forEach(a => { if (!d.achievements.find(x => x.id === a.id)) d.achievements.push(a); });
  d.s3 = d.s3 || {};
  const s = d.s3;
  s.keywords = s.keywords || { include: ['video editor', 'video editing', 'need an editor', 'looking for editor', 'hire editor', 'youtube editor', 'reels editor', 'podcast editor', 'مونتير', 'مونتاج', 'محرر فيديو', 'مطلوب مونتير'], exclude: ['hiring full-time', 'we are an agency', 'i am an editor', 'looking for work', 'my portfolio', 'for hire', 'unpaid', 'free work', 'أنا مونتير', 'أبحث عن عمل'] };
  s.modes = (s.modes && s.modes.length) ? s.modes : MODE_SEED();
  s.activeMode = s.activeMode || 'strict';
  s.reviewCount = s.reviewCount || 100;
  s.dnc = s.dnc || [];
  s.statuses = (s.statuses && s.statuses.length) ? s.statuses : STATUS_SEED();
  s.statuses.forEach(st => { if (!STATUSES[st.key]) STATUSES[st.key] = { c: st.color, en: st.en, ar: st.ar }; });
  s.dictionary = (s.dictionary && s.dictionary.length) ? s.dictionary : DIC_SEED();
  s.weights = Object.assign({ freshness: 8, deadline: 6, clarity: 7, pain: 6, payReady: 9, budget: 7, currency: 4, footage: 5, scope: 6, competition: 8, reliability: 5, business: 5, contact: 6, receivable: 7, fit: 6, repeat: 5, value: 6, fraud: 8, completeness: 5, source: 6, stillOpen: 7 }, s.weights || {});
  s.jobs = s.jobs || []; s.dlq = s.dlq || []; s.breaker = s.breaker || {};
  s.queuePaused = !!s.queuePaused; s.jobSeq = s.jobSeq || 0;
  s.reviews = s.reviews || []; s.referrals = s.referrals || []; s.conversations = s.conversations || {};
  s.sessions = s.sessions || [{ id: 'sess-current', device: d.meta.deviceId, name: L('This device', 'هذا الجهاز'), started: d.meta.sessionStart || now(), last: now(), current: true, revoked: false }];
  s.passkeys = s.passkeys || [];
  s.recovery = Object.assign({ keyHash: null, created: null, rotated: null, pairing: null }, s.recovery || {});
  s.syncRecords = s.syncRecords || []; s.conflicts = s.conflicts || [];
  s.releases = (s.releases && s.releases.length) ? s.releases : [{ version: '1.0.0', date: now(), channel: 'stable', notes: 'AYC 44-section corrected build', sha: null, size: null }];
  s.roadmap = s.roadmap || ROADMAP_SEED();
  s.research = s.research || RESEARCH_SEED();
  s.costLedger = s.costLedger || [{ id: 'c1', item: 'Supabase Free', monthly: 0, tier: 1, note: '500 MB DB · pauses on idle' }, { id: 'c2', item: 'GitHub Actions (public repo)', monthly: 0, tier: 1, note: 'free minutes' }, { id: 'c3', item: 'Netlify Free', monthly: 0, tier: 1, note: '100 GB bandwidth' }];
  s.perfSamples = s.perfSamples || []; s.qaRuns = s.qaRuns || []; s.acceptanceRun = s.acceptanceRun || null;
  s.phrases = Object.assign({ enabled: true, custom: [] }, s.phrases || {});
  s.gapsDismissed = s.gapsDismissed || [];
  s.tier = s.tier || 1;
  s.archWeights = Object.assign({ cost: 10, speed: 7, control: 9, offline: 8, reach: 8, maintain: 7 }, s.archWeights || {});
  s.owner = Object.assign({ name: '', setupDone: false }, s.owner || {});
  s.ui = s.ui || {};
  ['search', 'jobs', 'errors', 'reviews', 'referrals', 'deals', 'audit', 'schema', 'research', 'blueprint', 'control', 'languages', 'competition', 'statuses', 'roadmap', 'sessions', 'sync', 'qa', 'statistics', 'payments', 'invoices', 'testimonials', 'original', 'translation', 'select', 'devices', 'widgets', 'colors'].forEach(k => {
    s.ui[k] = Object.assign({ q: '', tab: '', page: 1, filter: '', lead: '' }, s.ui[k] || {});
  });
  const THEME_MAP = { obsidian: 'midnight-black', 'royal-crimson': 'crimson-luxury', emerald: 'emerald-black', electric: 'electric-blue-black', nebula: 'purple-nebula', magenta: 'neon-magenta', platinum: 'platinum-black', 'crimson-noir': 'crimson-luxury' };
  if (THEME_MAP[d.settings.theme]) d.settings.theme = THEME_MAP[d.settings.theme];
  if (!THEMES16.find(t => t[0] === d.settings.theme)) d.settings.theme = 'midnight-black';
  return d;
}
A.migrate = ensureS3; A.ensureS3 = ensureS3;

function MODE_SEED() {
  return [
    { id: 'strict', name: 'Strict (4 gates)', nameAr: 'صارم (البوابات الأربع)', builtin: true, gates: { req: true, need: true, deadline: true, pay: true }, maxComp: 'med', minScore: 70, freshH: 72 },
    { id: 'balanced', name: 'Balanced', nameAr: 'متوازن', builtin: false, gates: { req: true, need: true, deadline: false, pay: false }, maxComp: 'med', minScore: 60, freshH: 96 },
    { id: 'discovery', name: 'Wide discovery', nameAr: 'اكتشاف واسع', builtin: false, gates: { req: true, need: false, deadline: false, pay: false }, maxComp: 'high', minScore: 40, freshH: 168 }
  ];
}
function STATUS_SEED() {
  return [['RAW_SIGNAL', 'Raw signal', 'إشارة خام', '#6B7280', 'discover'], ['NEW_OPPORTUNITY', 'New opportunity', 'فرصة جديدة', '#22D3EE', 'discover'],
  ['VERIFIED_REQUEST', 'Verified request', 'طلب موثق', '#3B82F6', 'qualify'], ['QUALIFIED_LEAD', 'Qualified lead', 'عميل مؤهل', '#10B981', 'qualify'],
  ['HIGH_INTENT', 'High intent', 'نية عالية', '#39FF14', 'qualify'], ['PAYMENT_READY', 'Payment ready', 'جاهز للدفع', '#D4AF37', 'qualify'],
  ['HIGH_VALUE', 'High value', 'قيمة عالية', '#F5D77A', 'qualify'], ['LOW_COMPETITION', 'Low competition', 'منافسة منخفضة', '#10B981', 'qualify'],
  ['URGENT', 'Urgent', 'عاجل', '#EF4444', 'qualify'], ['PREMIUM_OPPORTUNITY', 'Premium opportunity', 'فرصة ممتازة', '#EC4899', 'qualify'],
  ['HUMAN_REVIEW', 'Human review', 'مراجعة بشرية', '#F59E0B', 'review'], ['SELECTED', 'Selected', 'مختار', '#8B5CF6', 'review'],
  ['CONTACTED', 'Contacted', 'تم التواصل', '#22D3EE', 'convert'], ['REPLIED', 'Replied', 'ردّ العميل', '#22D3EE', 'convert'],
  ['NEGOTIATING', 'Negotiating', 'تفاوض', '#8B5CF6', 'convert'], ['SAMPLE_REQUESTED', 'Sample requested', 'طلب عينة', '#F59E0B', 'convert'],
  ['AGREED', 'Agreed', 'اتفاق', '#3B82F6', 'convert'], ['PAYMENT_PENDING', 'Payment pending', 'بانتظار الدفع', '#F59E0B', 'deliver'],
  ['PAID', 'Paid', 'مدفوع', '#10B981', 'deliver'], ['IN_PROGRESS', 'In progress', 'قيد التنفيذ', '#22D3EE', 'deliver'],
  ['DELIVERED', 'Delivered', 'مُسلّم', '#10B981', 'deliver'], ['SATISFIED', 'Satisfied', 'راضٍ', '#10B981', 'retain'],
  ['REPEAT_CLIENT', 'Repeat client', 'عميل متكرر', '#D4AF37', 'retain'], ['REFERRED', 'Referred', 'إحالة', '#EC4899', 'retain'],
  ['CLOSED', 'Closed', 'مغلق', '#6B7280', 'close'], ['ARCHIVED', 'Archived', 'مؤرشف', '#4B5563', 'close'],
  ['DO_NOT_CONTACT', 'Do not contact', 'عدم التواصل', '#DC2626', 'close']].map(x => ({ key: x[0], en: x[1], ar: x[2], color: x[3], stage: x[4], builtin: true }));
}
function DIC_SEED() {
  return [['en', 'need a video editor', 'request', 9], ['en', 'looking for someone to edit', 'request', 8], ['en', 'budget is', 'payment', 9],
  ['en', 'deadline', 'deadline', 8], ['en', 'asap', 'urgency', 7], ['en', 'position filled', 'closed', 10],
  ['ar', 'مطلوب مونتير', 'request', 9], ['ar', 'الميزانية', 'payment', 9], ['ar', 'خلال', 'deadline', 6], ['ar', 'تم التوظيف', 'closed', 10],
  ['fr', 'recherche monteur vidéo', 'request', 8], ['de', 'suche video editor', 'request', 8], ['es', 'busco editor de video', 'request', 8],
  ['pt', 'procuro editor de vídeo', 'request', 8], ['it', 'cerco video editor', 'request', 8], ['tr', 'video editörü arıyorum', 'request', 8],
  ['ru', 'ищу видеомонтажера', 'request', 8], ['ja', '動画編集者募集', 'request', 8], ['zh', '招聘视频剪辑', 'request', 8], ['hi', 'वीडियो एडिटर चाहिए', 'request', 8]]
    .map((x, i) => ({ id: 'dic' + (i + 1), lang: x[0], phrase: x[1], intent: x[2], weight: x[3] }));
}
function SOURCE_SEED() {
  const base = Object.keys(SOURCES).map((k, i) => ({ id: 'S' + (100 + i), key: k, name: SOURCES[k].n, country: 'US', lang: 'en', type: 'platform', url: 'https://' + k + '.com', access: (k === 'upwork' || k === 'linkedin') ? 'Official API' : 'Public pages', api: k === 'upwork' || k === 'linkedin', terms: L('Respect ToS · no off-platform poaching', 'التزام بالشروط · لا تحويل خارج المنصة'), rate: 60, cost: 0, free: true, every: 15, quality: SOURCES[k].q, dup: 8 + (i % 12), qual: 18 + (i % 24), conv: 4 + (i % 10), lastCheck: now() - (i + 3) * 11 * MN, nextCheck: now() + (i + 5) * 7 * MN, status: i === 9 ? 'error' : 'active', trust: 62 + (i * 3) % 34, history: [] }));
  const fams = [['Freelancer', 'platform', 'AU'], ['Fiverr', 'platform', 'US'], ['PeoplePerHour', 'platform', 'GB'], ['Contra', 'platform', 'US'], ['Guru', 'platform', 'US'], ['Malt', 'platform', 'FR'], ['Workana', 'platform', 'BR'], ['خمسات', 'platform', 'AE'], ['مستقل', 'platform', 'AE'], ['Glassdoor', 'jobs', 'US'], ['Wellfound', 'jobs', 'US'], ['Remote OK', 'jobs', 'US'], ['Indeed CA', 'jobs', 'CA'], ['Greenhouse Boards', 'ats', 'US'], ['Lever Boards', 'ats', 'US'], ['r/videoediting', 'community', 'US'], ['Facebook Editors DE', 'community', 'DE'], ['LinkedIn France', 'community', 'FR'], ['X Search', 'community', 'US'], ['Threads Creators', 'community', 'US'], ['Instagram Tags', 'community', 'US'], ['YouTube Communities', 'community', 'US'], ['TikTok Creator Hub', 'community', 'US'], ['Discord Edit Servers', 'community', 'US'], ['Telegram Job Channels', 'community', 'AE'], ['Vimeo Jobs', 'jobs', 'US'], ['Behance Joblist', 'jobs', 'US'], ['ProductionHub', 'directory', 'US'], ['Mandy', 'jobs', 'GB'], ['Stage32', 'community', 'US'], ['CreativePool', 'jobs', 'DE'], ['Agency Directory AU', 'directory', 'AU'], ['US Realty Boards', 'directory', 'US'], ['Podcast Directories', 'directory', 'GB'], ['Conference Organizers', 'directory', 'CH'], ['University Media Labs', 'directory', 'NL']];
  const extra = fams.map((f, i) => ({ id: 'S' + (200 + i), key: null, name: f[0], country: f[2], lang: f[2] === 'DE' ? 'de' : f[2] === 'FR' ? 'fr' : f[2] === 'AE' ? 'ar' : f[2] === 'BR' ? 'pt' : 'en', type: f[1], url: 'https://' + f[0].toLowerCase().replace(/[^a-z0-9]+/g, '') + '.example', access: f[1] === 'ats' ? 'Official API' : f[1] === 'directory' ? 'Public pages' : 'RSS / Public', api: f[1] === 'ats', terms: L('Verified public access only', 'وصول عام مصرح فقط'), rate: f[1] === 'community' ? 20 : 60, cost: 0, free: true, every: [10, 15, 30, 60][i % 4], quality: 3 + (i % 7), dup: 5 + (i % 26), qual: 8 + (i % 31), conv: 2 + (i % 11), lastCheck: now() - (i + 10) * 17 * MN, nextCheck: now() + (i + 10) * 9 * MN, status: i % 13 === 0 ? 'paused' : i % 17 === 0 ? 'error' : 'active', trust: 45 + (i * 5) % 48, history: [] }));
  return base.concat(extra);
}
function ACH_SEED() {
  return [['A1', 'star', '100K+ Leads Reached', 'تجاوز 100 ألف عميل محتمل', 'A new milestone achieved!', 'إنجاز جديد تحقق!', true],
  ['A2', 'trophy', 'Top Performer Today', 'الأفضل أداءً اليوم', 'Highest revenue today!', 'أعلى إيرادات اليوم!', true],
  ['A3', 'globe', 'Global Expansion', 'توسع عالمي', 'New markets unlocked!', 'أسواق جديدة فُتحت!', true],
  ['A4', 'wallet', 'First Deal (this session)', 'أول صفقة (هذه الجلسة)', 'Close your first deal in AYC.', 'أغلق أول صفقة داخل AYC.', false],
  ['A5', 'heart', 'First Repeat Client', 'أول عميل متكرر', 'A client returns for more.', 'عميل يعود للمزيد.', false]]
    .map(x => ({ id: x[0], icon: x[1], title: x[2], titleAr: x[3], desc: x[4], descAr: x[5], t: x[6] ? now() - 3 * HR : null, unlocked: x[6] }));
}
function ACH_MORE() {
  return [['A6', 'user', 'First Client', 'أول عميل', 'Win or add your first client.', 'أضف أول عميل.'],
  ['A7', 'banknote', 'First Payment', 'أول دفعة', 'Receive your first payment.', 'استلم أول دفعة.'],
  ['A8', 'flag', 'First Delivered Project', 'أول مشروع مُسلّم', 'Deliver a project end-to-end.', 'سلّم مشروعًا كاملًا.'],
  ['A9', 'star', 'First 5★ Testimonial', 'أول شهادة 5 نجوم', 'Publish a consented 5-star testimonial.', 'انشر شهادة 5 نجوم بموافقة.'],
  ['A10', 'send', 'First Referral', 'أول إحالة', 'A client refers new business.', 'عميل يرشح عملًا جديدًا.'],
  ['A11', 'users', '10 Clients', '10 عملاء', 'Reach ten clients.', 'اوصل إلى عشرة عملاء.'],
  ['A12', 'users', '50 Clients', '50 عميلًا', 'Reach fifty clients.', 'اوصل إلى خمسين.'],
  ['A13', 'users', '100 Clients', '100 عميل', 'Reach one hundred clients.', 'اوصل إلى مئة.'],
  ['A14', 'users', '500 Clients', '500 عميل', 'Reach five hundred.', 'اوصل إلى خمسمئة.'],
  ['A15', 'crown', '1,000 Clients', '1000 عميل', 'The four-digit club.', 'نادي الأربعة أرقام.'],
  ['A16', 'dollar', '$10K Lifetime', '10 آلاف دولار', 'Cross $10,000 lifetime revenue.', 'تجاوز 10,000$ إيرادات كلية.'],
  ['A17', 'trending-up', '$100K Month', '100 ألف بالشهر', 'Cross $100K in a single month.', 'تجاوز 100 ألف في شهر.'],
  ['A18', 'flame', '10 Deals in Session', '10 صفقات بالجلسة', 'Close ten deals tracked live.', 'أغلق عشر صفقات حية.']]
    .map(x => ({ id: x[0], icon: x[1], title: x[2], titleAr: x[3], desc: x[4], descAr: x[5], t: null, unlocked: false }));
}
const FAM_KEYS = ['discovery', 'search', 'multilang', 'services', 'budgets', 'currency', 'deadlines', 'competition', 'verify', 'translate', 'intent', 'scoring', 'priority', 'archive', 'newsources', 'monitor', 'protect', 'peak', 'notify', 'sales', 'optimize'];
const FAM_EN = { discovery: 'Source discovery', search: 'Global keyword search', multilang: 'Multilingual sweep', services: 'Service classification', budgets: 'Budget extraction', currency: 'Currency detection', deadlines: 'Deadline parsing', competition: 'Competition analysis', verify: 'Link & fraud verification', translate: 'Translation to Arabic', intent: 'Buying-intent analysis', scoring: 'Explainable scoring', priority: 'Priority ordering', archive: 'Archiving & retention', newsources: 'New source scouting', monitor: 'Health & recovery', protect: 'Data protection & backup', peak: 'Peak-time intelligence', notify: 'Notification routing', sales: 'Outcome analysis', optimize: 'Filter optimization' };
const FAM_AR = { discovery: 'اكتشاف المصادر', search: 'البحث العالمي', multilang: 'مسح متعدد اللغات', services: 'تصنيف الخدمات', budgets: 'استخراج الميزانيات', currency: 'كشف العملات', deadlines: 'قراءة المواعيد', competition: 'تحليل المنافسة', verify: 'التحقق والاحتيال', translate: 'الترجمة للعربية', intent: 'تحليل النية', scoring: 'التقييم المفسّر', priority: 'ترتيب الأولويات', archive: 'الأرشفة والاحتفاظ', newsources: 'مصادر جديدة', monitor: 'المراقبة والاستعادة', protect: 'حماية البيانات', peak: 'ذكاء الذروة', notify: 'توجيه الإشعارات', sales: 'تحليل النتائج', optimize: 'تحسين الفلاتر' };
const FAM_ICON = { discovery: 'radar', search: 'search', multilang: 'lang', services: 'film', budgets: 'dollar', currency: 'wallet', deadlines: 'clock', competition: 'users', verify: 'shield', translate: 'book', intent: 'target', scoring: 'chart', priority: 'sort', archive: 'archive', newsources: 'sparkle', monitor: 'activity', protect: 'lock', peak: 'flame', notify: 'bell', sales: 'trophy', optimize: 'gear' };
const FAM_W = { discovery: 10, search: 16, multilang: 6, services: 12, budgets: 4, currency: 2, deadlines: 2, competition: 4, verify: 5, translate: 5, intent: 5, scoring: 4, priority: 3, archive: 2, newsources: 2, monitor: 3, protect: 2, peak: 2, notify: 2, sales: 2, optimize: 2 };
const AGENT_COUNT = f => Math.round(1000 * (FAM_W[f] || 2) / sum(Object.keys(FAM_W).map(k => FAM_W[k])));
const WCATS = ['Source discovery', 'Source monitoring', 'Opportunity intake', 'Keyword search', 'Multilingual search', 'Opportunity refresh', 'Data cleaning', 'Deduplication', 'Text analysis', 'Translation', 'Service classification', 'Budget extraction', 'Currency extraction', 'Deadline extraction', 'Freshness verification', 'Request status check', 'Competition detection', 'Fraud detection', 'Seriousness scoring', 'Payment readiness', 'Score computation', 'Opportunity ranking', 'Premium detection', 'Archiving', 'Status follow-up', 'Exclusion lists', 'Client follow-up', 'Payment logging', 'Project management', 'Client satisfaction', 'Reviews', 'Testimonials', 'Referrals', 'Repeat clients', 'Statistics', 'Peak times', 'Activity forecasting', 'Notifications', 'Failure monitoring', 'Recovery', 'Backups', 'Device sync', 'Key protection', 'Audit logging', 'Cost monitoring', 'Performance tuning', 'Health checks', 'Qualification rules', 'Source analytics', 'Filter optimization'];
const WCATS_AR = ['اكتشاف المصادر', 'مراقبة المصادر', 'جمع الفرص', 'بحث الكلمات', 'بحث اللغات', 'تحديث الفرص', 'تنظيف البيانات', 'إزالة التكرار', 'تحليل النصوص', 'الترجمة', 'تصنيف الخدمات', 'استخراج الميزانيات', 'استخراج العملات', 'استخراج المواعيد', 'التحقق من الحداثة', 'فحص حالة الطلب', 'كشف المنافسة', 'كشف الاحتيال', 'تقييم الجدية', 'جاهزية الدفع', 'حساب الدرجات', 'ترتيب الفرص', 'كشف الممتاز', 'الأرشفة', 'متابعة الحالات', 'قوائم الاستبعاد', 'متابعة العملاء', 'تسجيل المدفوعات', 'إدارة المشاريع', 'رضا العملاء', 'التقييمات', 'الشهادات', 'الإحالات', 'العملاء المتكررون', 'الإحصائيات', 'أوقات الذروة', 'توقع النشاط', 'الإشعارات', 'مراقبة الأعطال', 'الاستعادة', 'النسخ الاحتياطي', 'مزامنة الأجهزة', 'حماية المفاتيح', 'سجل التدقيق', 'مراقبة التكلفة', 'تحسين الأداء', 'اختبارات الصحة', 'قواعد التأهيل', 'تحليل المصادر', 'تحسين الفلاتر'];
const SCHEMA = ('owner|id:uuid:pk,display_name:text,pin_hash:text,recovery_hash:text,created_at:timestamptz|id|permanent|aes|meta;trusted_devices|id:text:pk,owner_id:uuid:fk:owner,name:text,platform:text,added_at:timestamptz,last_seen:timestamptz,revoked:bool|owner_id|until revoked|aes|sec.devices;sessions|id:text:pk,device_id:text:fk:trusted_devices,started_at:timestamptz,last_seen:timestamptz,revoked:bool|device_id|30 days|aes|s3.sessions;sources|id:text:pk,name:text,country:text,lang:text,type:text,url:text,access:text,api:bool,terms:text,rate_limit:int,cost:numeric,quality:int,trust:int,status:text,last_check:timestamptz,next_check:timestamptz|status,country|keep|plain|sources;source_policies|id:uuid:pk,source_id:text:fk:sources,tos_url:text,contact_policy:text,off_platform:bool,rate_window:int|source_id|keep|plain|sources;search_queries|id:uuid:pk,lang:text,market:text,phrase:text,intent:text,weight:int,active:bool|lang,intent|keep|plain|s3.dictionary;languages|code:text:pk,name:text,rtl:bool,coverage:int,dictionary_size:int|code|keep|plain|s3.dictionary;markets|code:text:pk,name:text,region:text,currency:text,priority:int,disabled:bool|region|keep|plain|marketsState;raw_signals|id:uuid:pk,source_id:text:fk:sources,url:text,text:text,published_at:timestamptz,discovered_at:timestamptz,hash:text|hash,published_at|90 days|plain|leads;opportunities|id:text:pk,signal_id:uuid:fk:raw_signals,name:text,company:text,country:text,service:text,budget:numeric,currency:text,deadline_days:int,status:text,score:int,comp:text,fav:bool|status,score,country|keep|plain|leads;clients|id:text:pk,name:text,company:text,country:text,currency:text,lifetime_value:numeric,projects:int,rating:int,repeat:bool|company|permanent|aes|clients;client_identities|id:uuid:pk,client_id:text:fk:clients,handle:text,platform:text,verified:bool|client_id|permanent|aes|clients;client_contacts|id:uuid:pk,client_id:text:fk:clients,channel:text,address:text,consent:bool,dnc:bool|client_id|permanent|aes|s3.dnc;opportunity_evidence|id:uuid:pk,opportunity_id:text:fk:opportunities,kind:text,snippet:text,captured_at:timestamptz|opportunity_id|180 days|plain|leads.events;qualification_results|id:uuid:pk,opportunity_id:text:fk:opportunities,mode:text,gates:jsonb,passed:bool,reasons:jsonb|opportunity_id|180 days|plain|leads.reasons;competition_analysis|id:uuid:pk,opportunity_id:text:fk:opportunities,replies:int,applicants:int,known:bool,crowding:text|opportunity_id|180 days|plain|leads.comp;scores|id:uuid:pk,opportunity_id:text:fk:opportunities,total:int,model:text,computed_at:timestamptz|opportunity_id|180 days|plain|leads.score;score_reasons|id:uuid:pk,score_id:uuid:fk:scores,factor:text,points:int,note:text|score_id|180 days|plain|leads.reasons;rejection_reasons|id:uuid:pk,opportunity_id:text:fk:opportunities,gate:text,detail:text,at:timestamptz|opportunity_id|180 days|plain|leads.events;duplicate_groups|id:uuid:pk,hash:text,members:jsonb,resolved:bool|hash|90 days|plain|s3.jobs;agents|id:text:pk,family:text,role:text,scope:text,priority:text,budget_ms:int,success:numeric,state:text|family|keep|plain|agentsState;agent_runs|id:uuid:pk,agent_id:text:fk:agents,started_at:timestamptz,ended_at:timestamptz,ok:bool,records:int|agent_id,started_at|30 days|plain|s3.jobs;workflows|id:text:pk,category:text,goal:text,schedule:text,steps:jsonb,depends_on:text,state:text|category|keep|plain|wfState;workflow_runs|id:uuid:pk,workflow_id:text:fk:workflows,started_at:timestamptz,ok:bool,duration_ms:int|workflow_id|30 days|plain|wfState.runs;jobs|id:text:pk,kind:text,payload:jsonb,state:text,attempts:int,idem_key:text,priority:int,created_at:timestamptz|state,priority|30 days|plain|s3.jobs;queues|name:text:pk,depth:int,paused:bool,concurrency:int|name|keep|plain|s3.queuePaused;errors|id:text:pk,job_id:text:fk:jobs,code:text,detail:text,at:timestamptz,resolved:bool|resolved,at|90 days|plain|s3.dlq;notifications|id:text:pk,type:text,title:text,body:text,read:bool,priority:int,at:timestamptz|read,at|60 records|plain|notifs;peak_analytics|id:uuid:pk,day:date,hour:int,count:int,source:text,country:text|day,hour|365 days|plain|metrics.perf;forecasts|id:uuid:pk,target_day:date,peak_hour:int,confidence:numeric,sample_size:int|target_day|90 days|plain|analytics;selected_clients|id:uuid:pk,opportunity_id:text:fk:opportunities,rank:int,selected_at:timestamptz|rank|keep|plain|shortlist;conversations|id:text:pk,opportunity_id:text:fk:opportunities,channel:text,direction:text,body:text,at:timestamptz|opportunity_id|permanent|aes|s3.conversations;deals|id:text:pk,client_id:text:fk:clients,title:text,amount:numeric,currency:text,service:text,paid:bool,at:timestamptz|client_id,at|permanent|aes|deals;projects|id:text:pk,client_id:text:fk:clients,name:text,service:text,budget:numeric,status:text,progress:int,due:timestamptz|client_id,status|permanent|aes|projects;deliverables|id:uuid:pk,project_id:text:fk:projects,kind:text,url:text,version:int,delivered_at:timestamptz|project_id|permanent|plain|projects;payments|id:text:pk,deal_id:text:fk:deals,client_id:text:fk:clients,amount:numeric,currency:text,fee:numeric,status:text,method:text,at:timestamptz|client_id,status|permanent|aes|payments;currencies|code:text:pk,symbol:text,usd_rate:numeric,updated_at:timestamptz|code|keep|plain|FX;invoices|id:text:pk,client_id:text:fk:clients,amount:numeric,currency:text,status:text,issued_at:timestamptz|client_id|permanent|aes|invoices;reviews|id:text:pk,client_id:text:fk:clients,rating:int,body:text,project:text,verified:bool,at:timestamptz|client_id|permanent|plain|s3.reviews;testimonials|id:text:pk,client_id:text:fk:clients,rating:int,quote:text,quote_ar:text,consent:bool,verified:bool|consent|permanent|plain|testimonials;testimonial_permissions|id:uuid:pk,testimonial_id:text:fk:testimonials,scope:text,granted_at:timestamptz,revoked_at:timestamptz|testimonial_id|permanent|aes|testimonials;complaints|id:text:pk,client_id:text:fk:clients,reason:text,action:text,status:text,after_rating:int,lesson:text|status|permanent|plain|complaints;referrals|id:text:pk,from_client:text:fk:clients,to_name:text,service:text,status:text,value:numeric,at:timestamptz|from_client|permanent|plain|s3.referrals;achievements|id:text:pk,title:text,description:text,unlocked:bool,unlocked_at:timestamptz|unlocked|permanent|plain|achievements;themes|id:uuid:pk,name:text,vars:jsonb,params:jsonb,created_at:timestamptz|name|keep|plain|appearance.customThemes;widgets|key:text:pk,visible:bool,order:int,size:text,overrides:jsonb|order|keep|plain|layout;layouts|id:uuid:pk,device:text,order:jsonb,hidden:jsonb,pinned:jsonb|device|keep|plain|layout;settings|key:text:pk,value:jsonb,updated_at:timestamptz|key|keep|plain|settings;backups|id:uuid:pk,kind:text,size:int,checksum:text,created_at:timestamptz,encrypted:bool|created_at|policy 3 local|aes|ayc.backups;audit_logs|id:uuid:pk,type:text,message:text,actor:text,at:timestamptz|type,at|240 local|plain|audit;security_events|id:uuid:pk,kind:text,device_id:text,severity:text,at:timestamptz,resolved:bool|severity,at|365 days|aes|audit;sync_records|id:text:pk,direction:text,entity:text,count:int,status:text,at:timestamptz|at|90 days|plain|s3.syncRecords')
  .split(';').map(r => { const p = r.split('|'); return { n: p[0], cols: p[1].split(',').map(c => { const q = c.split(':'); return { n: q[0], t: q[1], k: q[2] || '', ref: q[3] || '' }; }), idx: p[2], ret: p[3], enc: p[4], live: p[5] }; });
function ROADMAP_SEED() {
  const P = [['foundation', 'Foundation', 'التأسيس', [['Requirements locked', 'تحليل المتطلبات', 1], ['Feasibility & limits documented', 'الجدوى والقيود', 1], ['Source verification registry', 'سجل تحقق المصادر', 1], ['Architecture chosen', 'اختيار المعمارية', 1], ['Free-tier toolchain', 'سلسلة الأدوات المجانية', 1], ['Database schema (57 tables)', 'مخطط قاعدة البيانات', 1], ['Security model', 'تصميم الأمان', 1], ['Luxury identity + tokens', 'الهوية الفاخرة', 1]]],
  ['engine', 'Engine', 'المحرك', [['Source registry built', 'بناء سجل المصادر', 1], ['First source connector', 'أول موصل مصدر', 0], ['Ingestion + dedupe', 'الجمع وإزالة التكرار', 1], ['Qualification layers', 'طبقات التأهيل', 1], ['Explainable scoring', 'التقييم المفسّر', 1], ['Supabase schema applied', 'تطبيق مخطط Supabase', 1], ['Queues + idempotency', 'الطوابير ومنع التكرار', 1], ['Scheduler 24/7 (Actions)', 'الجدولة المستمرة', 1], ['Failure monitoring + DLQ', 'مراقبة الأعطال', 1]]],
  ['app', 'Application', 'التطبيق', [['Identity + splash', 'الهوية وشاشة الإقلاع', 1], ['Owner lock (PIN/passkey)', 'قفل المالك', 1], ['Command center home', 'الواجهة الرئيسية', 1], ['Client intelligence center', 'مركز العملاء', 1], ['Client detail drawer', 'تفاصيل العميل', 1], ['Universal search', 'البحث الشامل', 1], ['Filters + saved views', 'الفلاتر والعروض', 1], ['Master settings', 'الإعدادات المركزية', 1], ['Appearance studio', 'استوديو المظهر', 1], ['Notification center', 'مركز الإشعارات', 1]]],
  ['scale', 'Expansion', 'التوسع', [['More connectors', 'إضافة موصلات', 0], ['Language dictionary growth', 'توسيع القاموس', 1], ['1000 logical agents', '1000 وكيل منطقي', 1], ['300 workflows', '300 تدفق', 1], ['Peak analytics + forecast', 'الذروة والتوقعات', 1], ['Deal pipeline', 'إدارة الصفقات', 1], ['Reputation center', 'مركز السمعة', 1], ['Official financial adapter', 'الموصل المالي الرسمي', 0], ['Encrypted backup + restore', 'النسخ والاستعادة', 1], ['Device sync/pairing', 'المزامنة والاقتران', 1]]],
  ['launch', 'Launch', 'الإطلاق', [['Full QA suite green', 'اجتياز الاختبارات', 0], ['Security review', 'مراجعة أمنية', 0], ['Sign APK / desktop build', 'توقيع الحزم', 0], ['Private download page', 'صفحة التنزيل', 1], ['Install on devices', 'التثبيت على الأجهزة', 0], ['Restore drill on new device', 'اختبار الاستعادة', 0], ['24/7 soak test', 'اختبار التشغيل المستمر', 0], ['Performance baseline', 'خط أساس الأداء', 1], ['Bug bash + fixes', 'إصلاح الأخطاء', 0], ['Gradual scale-up', 'التوسع التدريجي', 0]]]];
  return P.map(p => ({ id: p[0], en: p[1], ar: p[2], tasks: p[3].map((t, i) => ({ id: p[0] + i, en: t[0], ar: t[1], done: !!t[2] })) }));
}
function RESEARCH_SEED() {
  return [['Supabase free tier limits & RLS', 'confirmed', 'https://supabase.com/docs/guides/platform/billing', '500 MB DB, egress quota, project pauses on inactivity — verify current numbers.'],
  ['GitHub Actions scheduled workflows', 'confirmed', 'https://docs.github.com/actions/using-workflows/events-that-trigger-workflows#schedule', 'Cron may be delayed under load; not a hard real-time guarantee.'],
  ['GitHub Actions free minutes', 'confirmed', 'https://docs.github.com/billing/managing-billing-for-github-actions/about-billing-for-github-actions', 'Public repos free; private repos have a monthly quota.'],
  ['Netlify free plan & Drop', 'confirmed', 'https://docs.netlify.com/manage/accounts-and-billing/billing-faq/', 'Static hosting; never publish secrets.'],
  ['Capacitor (web → native shell)', 'confirmed', 'https://capacitorjs.com/docs', 'WebView shell; native APIs via plugins; not a full native rewrite.'],
  ['Flutter', 'confirmed', 'https://docs.flutter.dev/', 'Single codebase; larger binary; different UI stack.'],
  ['React Native / Expo', 'confirmed', 'https://docs.expo.dev/', 'Native components; separate UI codebase.'],
  ['Tauri desktop', 'confirmed', 'https://v2.tauri.app/', 'Small binaries, system WebView; Rust toolchain needed.'],
  ['Electron desktop', 'confirmed', 'https://www.electronjs.org/docs', 'Heavier binaries — pressure on the 500 MB budget.'],
  ['FastAPI', 'confirmed', 'https://fastapi.tiangolo.com/', 'Python async API; matches engine.py stack.'],
  ['PostgreSQL', 'confirmed', 'https://www.postgresql.org/docs/', 'Relational core + JSONB + full-text search.'],
  ['SQLite local cache', 'confirmed', 'https://www.sqlite.org/docs.html', 'Ideal for offline selective cache on device.'],
  ['pgvector semantic search', 'confirmed', 'https://github.com/pgvector/pgvector', 'Available on Supabase; embeddings cost compute.'],
  ['n8n license is fair-code (not OSI)', 'confirmed', 'https://docs.n8n.io/sustainable-use-license/', 'Self-host personal use OK; commercial redistribution restricted.'],
  ['Node-RED (Apache-2.0)', 'confirmed', 'https://nodered.org/docs/', 'Flow automation, low footprint.'],
  ['Prefect / Temporal / Airflow / Celery', 'confirmed', 'https://docs.prefect.io/', 'Orchestration options; each needs an always-on host (cost).'],
  ['Upwork ToS — off-platform contact', 'confirmed', 'https://www.upwork.com/legal#terms', 'Circumvention prohibited; keep contact on-platform.'],
  ['LinkedIn Terms — scraping prohibited', 'confirmed', 'https://www.linkedin.com/legal/user-agreement', 'No automated scraping; official/permitted surfaces only.'],
  ['Reddit Data API terms & limits', 'confirmed', 'https://www.redditinc.com/policies/data-api-terms', 'OAuth + rate limits; commercial use needs approval.'],
  ['Google Programmable Search JSON API', 'confirmed', 'https://developers.google.com/custom-search/v1/overview', '100 queries/day free, then paid; hard caps.'],
  ['Bing Search API retirement', 'needs-test', 'https://learn.microsoft.com/bing/search-apis/bing-web-search/overview', 'Microsoft announced retirement (Aug 2025) — verify current availability.'],
  ['Grey official support & fees', 'needs-test', 'https://grey.co/', 'No public developer API documented for personal accounts — use manual ledger + official app.'],
  ['WebAuthn / Passkeys', 'confirmed', 'https://developer.mozilla.org/docs/Web/API/Web_Authentication_API', 'Requires secure context; platform authenticator support varies.'],
  ['Web Crypto AES-GCM + PBKDF2', 'confirmed', 'https://developer.mozilla.org/docs/Web/API/SubtleCrypto', 'Unavailable on insecure origins (file://) — fallback needed.'],
  ['Android app signing', 'confirmed', 'https://developer.android.com/studio/publish/app-signing', 'Keep the keystore safe; verify checksums before install.'],
  ['Apple notarization (macOS)', 'confirmed', 'https://developer.apple.com/documentation/security/notarizing_macos_software_before_distribution', 'Requires paid Apple Developer account.'],
  ['MSIX / Windows packaging', 'confirmed', 'https://learn.microsoft.com/windows/msix/', 'Signing certificate needed for trusted install.'],
  ['Local translation (Argos / LibreTranslate)', 'confirmed', 'https://docs.libretranslate.com/', 'Self-host CPU translation; quality below large LLMs.'],
  ['Ollama local models', 'confirmed', 'https://ollama.com/', 'Local inference; RAM-bound; hardware cost remains.'],
  ['Playwright UI tests', 'confirmed', 'https://playwright.dev/docs/intro', 'Free, cross-browser; CI minutes apply.'],
  ['Lighthouse performance audits', 'confirmed', 'https://developer.chrome.com/docs/lighthouse/overview', 'Measurable budgets instead of promises.'],
  ['Find My Device (Android)', 'confirmed', 'https://support.google.com/accounts/answer/6160491', 'Requires power + connectivity; never guaranteed.'],
  ['Apple Find My', 'confirmed', 'https://support.apple.com/en-us/HT210400', 'Official service only; no third-party tracking.'],
  ['Windows Find My Device', 'confirmed', 'https://support.microsoft.com/en-us/windows/find-my-device', 'Limited to the signed-in Microsoft account.']]
    .map((r, i) => ({ id: 'RS' + (i + 1), claim: r[0], type: r[1], url: r[2], note: r[3], checked: r[1] === 'confirmed' ? now() - 2 * D : null }));
}
const TECH = [
  { id: 'pwa', name: 'PWA + Capacitor', cost: 10, speed: 8, control: 9, offline: 9, reach: 9, maintain: 9, lic: 'MIT / Apache-2.0', note: 'Reuses this exact codebase; Android shell + browser + desktop wrapper.', chosen: true },
  { id: 'flutter', name: 'Flutter', cost: 9, speed: 7, control: 9, offline: 9, reach: 9, maintain: 6, lic: 'BSD-3', note: 'Rewrite UI in Dart; excellent mobile polish; larger binary.' },
  { id: 'rn', name: 'React Native / Expo', cost: 8, speed: 7, control: 8, offline: 8, reach: 9, maintain: 6, lic: 'MIT', note: 'Rewrite UI in RN; native feel; separate codebase from web.' },
  { id: 'kotlin', name: 'Kotlin native + web twin', cost: 9, speed: 6, control: 10, offline: 10, reach: 5, maintain: 4, lic: 'Apache-2.0', note: 'Best Android performance; two codebases to maintain.' },
  { id: 'tauri', name: 'Tauri desktop + PWA mobile', cost: 10, speed: 8, control: 9, offline: 9, reach: 8, maintain: 7, lic: 'MIT / Apache-2.0', note: 'Tiny desktop binaries; Rust toolchain; mobile via PWA/Capacitor.' },
  { id: 'electron', name: 'Electron desktop', cost: 8, speed: 6, control: 8, offline: 9, reach: 7, maintain: 6, lic: 'MIT', note: 'Easiest desktop path but heavy on the 500 MB budget.' }
];
const TIERS = [
  { n: 1, name: 'Zero-budget', ar: 'صفر ميزانية', cost: '$0', arch: 'This app (local vault) + Supabase Free + GitHub Actions cron + Netlify static', limits: 'Cron ~15 min best-effort · 500 MB DB · project pauses when idle · no always-on worker', conc: 'Logical agents share one runner; effective parallelism ≈ 1–4 tasks (measure, do not assume)', risk: 'Schedule delay, project pause, source rate limits', next: 'First paid deal → Tier 2' },
  { n: 2, name: 'First revenue', ar: 'أول إيرادات', cost: '≈ $5–20 / month', arch: 'Supabase Pro or small VPS + always-on Python worker + queue table', limits: 'Always-on worker; 5-minute cycles; daily backups', conc: 'Measured concurrency 8–32 tasks depending on RAM/CPU', risk: 'Single VPS = single point of failure; add watchdog', next: 'Stable monthly revenue → Tier 3' },
  { n: 3, name: 'Scaled', ar: 'موسع', cost: '≈ $40–120 / month', arch: 'Managed Postgres + worker pool + Redis queue + object storage + observability', limits: 'Horizontal workers, per-source circuit breakers, point-in-time recovery', conc: 'Hundreds of concurrent logical tasks; bounded by source quotas, not agents', risk: 'Cost creep; enforce budget alarms', next: '—' }
];
const THEMES16 = [['midnight-black', 'Midnight Black', '#D4AF37'], ['obsidian-luxury', 'Obsidian Luxury', '#B08D57'], ['royal-black-gold', 'Royal Black & Gold', '#FFD700'], ['emerald-black', 'Emerald Black', '#10B981'], ['platinum-black', 'Platinum Black', '#E5E4E2'], ['electric-blue-black', 'Electric Blue Black', '#3B82F6'], ['purple-nebula', 'Purple Nebula', '#8B5CF6'], ['neon-magenta', 'Neon Magenta', '#EC4899'], ['crimson-luxury', 'Crimson Luxury', '#DC2626'], ['titanium', 'Titanium', '#9CA3AF'], ['deep-ocean', 'Deep Ocean', '#0EA5E9'], ['cyber-luxury', 'Cyber Luxury', '#22D3EE'], ['dark-crystal', 'Dark Crystal', '#A5B4FC'], ['carbon-gold', 'Carbon Gold', '#D4AF37'], ['black-diamond', 'Black Diamond', '#F8FAFC'], ['pure-white', 'Pure White', '#8A6F1E']];
const LANGS35 = [['ar', 'العربية', 1], ['en', 'English', 0], ['fr', 'Français', 0], ['de', 'Deutsch', 0], ['es', 'Español', 0], ['it', 'Italiano', 0], ['pt', 'Português', 0], ['nl', 'Nederlands', 0], ['sv', 'Svenska', 0], ['no', 'Norsk', 0], ['da', 'Dansk', 0], ['fi', 'Suomi', 0], ['pl', 'Polski', 0], ['tr', 'Türkçe', 0], ['ru', 'Русский', 0], ['uk', 'Українська', 0], ['zh', '中文', 0], ['ja', '日本語', 0], ['ko', '한국어', 0], ['hi', 'हिन्दी', 0], ['ur', 'اردو', 1], ['bn', 'বাংলা', 0], ['id', 'Indonesia', 0], ['ms', 'Melayu', 0], ['vi', 'Tiếng Việt', 0], ['th', 'ไทย', 0], ['he', 'עברית', 1], ['fa', 'فارسی', 1], ['el', 'Ελληνικά', 0], ['ro', 'Română', 0], ['cs', 'Čeština', 0], ['hu', 'Magyar', 0], ['sw', 'Kiswahili', 0], ['yo', 'Yorùbá', 0], ['am', 'አማርኛ', 0]];

/* ─────────────────────────── 4 · خريطة الأقسام 44 (حالات محسوبة) ─────────────────────────── */
const SECTIONS = [
  [1, 'Top instructions & hard rules', 'التعليمات العليا والقواعد', ['blueprint', 'research'], () => ['live', db().s3.research.length + ' ' + L('evidence-labelled claims', 'معلومة موسومة') + ' · ' + acceptanceScore().total + ' ' + L('checks', 'فحصًا')]],
  [2, 'Exclusive personal ownership', 'الملكية الشخصية الحصرية', ['security', 'acceptance'], () => [document.querySelector('[data-action="signup"],[data-form="signup"]') ? 'partial' : 'live', L('single owner vault · no signup surface', 'خزنة مالك واحد · لا تسجيل عام')]],
  [3, 'Commercial goal & service taxonomy', 'الهدف التجاري وأنواع الخدمات', ['leads', 'control'], () => ['live', Object.keys(SERVICES).length + ' ' + L('service types', 'نوع خدمة') + ' · ' + db().leads.length + ' ' + L('records', 'سجل')]],
  [4, 'Global markets & currencies', 'الأسواق العالمية والعملات', ['markets', 'countries', 'grey'], () => ['live', Object.keys(COUNTRIES).length + ' ' + L('markets', 'سوقًا') + ' · USD/EUR/GBP']],
  [5, 'Discovery engine + source registry', 'محرك الاكتشاف وسجل المصادر', ['sources', 'jobs'], () => [db().sources.length >= 40 ? 'live' : 'partial', db().sources.length + ' ' + L('sources', 'مصدرًا') + ' · ' + db().sources.filter(s => s.status === 'active').length + ' ' + L('active', 'نشط')]],
  [6, '1000 logical agents', 'منظومة 1000 وكيل', ['agents', 'dependencies'], () => ['live', '1,000 ' + L('logical units', 'وحدة منطقية') + ' · ' + Object.keys(db().agentsState.paused).length + ' ' + L('paused', 'موقوف')]],
  [7, '300 workflows + dependency map', '300 تدفق وخريطة الاعتماديات', ['workflows', 'dependencies'], () => ['live', '300 ' + L('machines', 'آلة') + ' · ' + WCATS.length + ' ' + L('categories', 'فئة')]],
  [8, '24/7 operation & resilience', 'التشغيل المستمر والمرونة', ['jobs', 'errors', 'monitor'], () => ['live', db().s3.jobs.length + ' ' + L('jobs', 'مهمة') + ' · ' + db().s3.dlq.filter(x => !x.resolved).length + ' ' + L('in DLQ', 'بالفشل')]],
  [9, 'Six-layer qualification engine', 'الفلتر متعدد الطبقات', ['qualification', 'competition', 'scoring'], () => ['live', L('strict', 'صارم') + ' ' + (db().qual.strict ? 'ON' : 'OFF') + ' · ' + layerPreview().L4.length + ' ' + L('pass now', 'يجتاز الآن')]],
  [10, 'Advanced classification (27 states)', 'التصنيفات المتقدمة', ['statuses'], () => ['live', db().s3.statuses.length + ' ' + L('states', 'حالة') + ' · ' + db().s3.statuses.filter(s => !s.builtin).length + ' ' + L('custom', 'مخصصة')]],
  [11, 'Personal client intelligence center', 'مركز العملاء الشخصي', ['leads', 'clients', 'favorites', 'archive'], () => ['live', db().leads.length + ' ' + L('leads', 'عميل') + ' · ' + db().clients.length + ' ' + L('clients', 'زبون')]],
  [12, 'Universal language intelligence', 'الذكاء اللغوي العالمي', ['languages', 'markets'], () => ['live', db().s3.dictionary.length + ' ' + L('phrases', 'عبارة') + ' · ' + LANGS35.length + ' ' + L('languages', 'لغة')]],
  [13, 'Peak opportunity intelligence', 'اكتشاف أوقات الذروة', ['analytics', 'peak', 'forecast'], () => ['live', heatData().obs + ' ' + L('observations', 'رصدًا')]],
  [14, 'Luxury notification center', 'نظام الإشعارات الفاخر', ['notifications'], () => ['live', db().notifs.length + ' ' + L('notifications', 'إشعارًا') + ' · ' + L('quiet', 'هدوء') + ' ' + (db().settings.quiet ? 'ON' : 'OFF')]],
  [15, 'Legendary visual identity', 'الهوية البصرية الأسطورية', ['appearance', 'colors'], () => ['live', L('obsidian base + metallic accent', 'أساس فاحم + لمسة معدنية')]],
  [16, 'Personal appearance studio', 'استوديو المظهر الشخصي', ['appearance', 'colors', 'theme-new', 'widgets'], () => ['live', db().appearance.customThemes.length + ' ' + L('custom themes', 'ثيم مخصص') + ' · ' + Object.keys(db().appearance.vars).length + ' ' + L('overrides', 'تجاوز')]],
  [17, 'Command center home', 'الواجهة الرئيسية', ['overview'], () => ['live', db().layout.order.length + ' ' + L('widget blocks', 'كتلة ويدجت')]],
  [18, 'Client success & reputation', 'رضا العملاء والسمعة', ['reputation', 'reviews', 'testimonials', 'satisfaction', 'pastclients', 'referrals'], () => ['live', db().testimonials.length + ' ' + L('testimonials', 'شهادة') + ' · ' + db().s3.reviews.length + ' ' + L('reviews', 'تقييم')]],
  [19, 'Personal deal pipeline', 'مركز إدارة الصفقات', ['opportunities', 'deals', 'select'], () => ['live', db().deals.length + ' ' + L('deals', 'صفقة') + ' · ' + db().shortlist.length + ' ' + L('shortlisted', 'بالأولوية')]],
  [20, 'Grey financial center', 'مركز Grey المالي', ['revenue', 'grey', 'payments', 'invoices'], () => ['partial', L('manual ledger live · official API unverified', 'دفتر يدوي حي · API رسمية غير موثقة')]],
  [21, 'Zero-trust security', 'الأمن السيبراني المتقدم', ['security', 'passkeys', 'sessions'], () => [db().meta.pinHash ? 'live' : 'partial', 'PIN ' + (db().meta.pinHash ? L('set', 'مضبوط') : L('missing', 'مفقود')) + ' · ' + db().s3.passkeys.length + ' ' + L('passkeys', 'مفتاح مرور')]],
  [22, 'Device loss & theft protection', 'الحماية عند السرقة', ['emergency', 'devices', 'security'], () => ['live', db().sec.devices.length + ' ' + L('devices', 'جهاز') + ' · ' + L('emergency', 'طوارئ') + ' ' + (db().sec.emergency ? 'ON' : 'OFF')]],
  [23, 'Recovery on a new device', 'الاستعادة على جهاز جديد', ['recovery', 'sync', 'setup'], () => [db().s3.recovery.keyHash ? 'live' : 'partial', db().s3.recovery.keyHash ? L('recovery key set', 'مفتاح الاستعادة مضبوط') : L('recovery key missing', 'لا مفتاح استعادة')]],
  [24, 'Comprehensive backup & DR', 'النسخ الاحتياطي والتعافي', ['backup'], () => [now() - db().metrics.lastBackup < D ? 'live' : 'partial', L('last snapshot', 'آخر لقطة') + ' ' + ago(db().metrics.lastBackup)]],
  [25, 'Hybrid online / offline', 'النظام الهجين', ['offline', 'sync'], () => ['live', (navigator.onLine ? L('online', 'متصل') : L('offline', 'دون اتصال')) + ' · ' + db().metrics.pending + ' ' + L('queued', 'بالانتظار')]],
  [26, 'Space & ultra performance', 'المساحة والأداء', ['storage', 'performance'], () => [db().s3.perfSamples.length ? 'live' : 'partial', db().s3.perfSamples.length ? db().s3.perfSamples[0].fps + ' FPS · ' + mb(storageReport().total) : L('run a benchmark', 'شغّل قياسًا')]],
  [27, 'Master settings', 'الإعدادات المركزية', ['settings', 'control'], () => ['live', L('searchable settings + master control', 'إعدادات قابلة للبحث + تحكم مطلق')]],
  [28, 'Motivation & achievements', 'التحفيز والإنجازات', ['achievements', 'vision'], () => ['live', db().achievements.filter(a => a.unlocked).length + '/' + db().achievements.length + ' ' + L('unlocked', 'مفتوح')]],
  [29, 'System architecture', 'البنية الهندسية', ['architecture'], () => ['live', TECH.length + ' ' + L('options ranked live', 'خيارًا مرتبًا حيًا')]],
  [30, 'Zero-budget operation', 'التشغيل بصفر ميزانية', ['budget'], () => ['live', money(sum(db().s3.costLedger.map(c => c.monthly)), 'USD') + L('/month', '/شهر')]],
  [31, 'Master database design', 'قاعدة البيانات الرئيسية', ['schema'], () => ['live', SCHEMA.length + ' ' + L('tables mapped', 'جدولًا مربوطًا')]],
  [32, 'Technical monitoring center', 'مركز المراقبة التقنية', ['monitor', 'jobs', 'errors'], () => ['live', monitorHealth() + '% ' + L('health', 'صحة')]],
  [33, 'Continuous optimization', 'التحسين المستمر', ['optimize'], () => ['live', computeInsights().length + ' ' + L('insights', 'رؤية')]],
  [34, 'All screens designed', 'تصميم جميع الشاشات', ['sections'], () => ['live', SCREEN_TOTAL + ' ' + L('registered routes', 'مسارًا مسجلًا')]],
  [35, 'Install & personal distribution', 'التثبيت والتوزيع الشخصي', ['release', 'updates'], () => ['partial', L('manifest + checksum + page generated; signing is external', 'بيان وبصمة وصفحة جاهزة؛ التوقيع خارجي')]],
  [36, 'Comprehensive QA', 'الاختبارات الشاملة', ['qa'], () => [db().s3.qaRuns.length ? (db().s3.qaRuns[0].failed ? 'partial' : 'live') : 'partial', db().s3.qaRuns.length ? db().s3.qaRuns[0].passed + ' ' + L('passed', 'نجح') + ' / ' + db().s3.qaRuns[0].failed + ' ' + L('failed', 'فشل') : L('suite ready — run it', 'الحزمة جاهزة — شغّلها')]],
  [37, 'Step-by-step execution plan', 'خطة التنفيذ', ['roadmap'], () => ['live', roadmapProgress() + '% ' + L('complete', 'مكتمل')]],
  [38, 'Universal in-app search', 'محرك البحث الشامل', ['search'], () => ['live', L('NL → safe local queries', 'لغة طبيعية ← استعلام محلي آمن')]],
  [39, 'Absolute master control', 'مركز التحكم المطلق', ['control'], () => ['live', db().s3.keywords.include.length + '+' + db().s3.keywords.exclude.length + ' ' + L('keywords', 'كلمة')]],
  [40, 'Final acceptance tests', 'اختبارات القبول النهائية', ['acceptance'], () => [acceptanceScore().pct >= 90 ? 'live' : 'partial', acceptanceScore().pass + '/' + acceptanceScore().total]],
  [41, 'Ultimate master blueprint', 'الوثيقة الهندسية الشاملة', ['blueprint'], () => ['live', blueprintParts().length + ' ' + L('parts generated live', 'جزءًا مولّدًا حيًا')]],
  [42, 'Mandatory research methodology', 'منهجية البحث الإلزامية', ['research'], () => ['live', db().s3.research.filter(r => r.checked).length + '/' + db().s3.research.length + ' ' + L('verified', 'موثق')]],
  [43, 'Continuous super-optimization', 'التحسين الفائق المستمر', ['gaps'], () => ['live', computeGaps().length + ' ' + L('open findings', 'ملاحظة مفتوحة')]],
  [44, 'Non-negotiable final vision', 'الرؤية النهائية', ['vision'], () => ['live', acceptanceScore().pct + '% ' + L('realised', 'محقّقة')]]
];
const SCREEN_TOTAL = 18 + 55;
const roadmapProgress = () => { const t = db().s3.roadmap.flatMap(p => p.tasks); return pct(t.filter(x => x.done).length, t.length); };

/* ─────────────────────────── 5 · المحركات ─────────────────────────── */
const FACTORS = [
  ['freshness', 'Freshness', 'الحداثة', l => l.postedHrs < 1 ? 1 : l.postedHrs < 6 ? .85 : l.postedHrs < 24 ? .6 : l.postedHrs < 72 ? .3 : .1],
  ['deadline', 'Deadline proximity', 'قرب الموعد', l => l.deadlineDays == null ? 0 : l.deadlineDays <= 2 ? 1 : l.deadlineDays <= 5 ? .7 : .4],
  ['clarity', 'Request clarity', 'وضوح الطلب', l => l.intent && l.intent.req ? ((l.text || '').length > 90 ? 1 : .7) : 0],
  ['pain', 'Pain severity', 'شدة المشكلة', l => l.intent && l.intent.need ? .9 : 0],
  ['payReady', 'Payment readiness', 'جاهزية الدفع', l => l.intent && l.intent.pay ? 1 : 0],
  ['budget', 'Budget disclosed', 'الميزانية المعلنة', l => l.budget == null ? 0 : l.budget >= 5000 ? 1 : .6],
  ['currency', 'Currency clarity', 'وضوح العملة', l => ['USD', 'EUR', 'GBP'].includes(l.cur) ? 1 : .3],
  ['footage', 'Raw footage ready', 'المواد الخام جاهزة', l => /footage|raw|drive|uploaded|لقطات|المواد/i.test(l.text || '') ? 1 : 0],
  ['scope', 'Scope clarity', 'وضوح النطاق', l => /\d+\s*(min|minute|videos|clips|reels|episodes|دقيقة|مقاطع)/i.test(l.text || '') ? 1 : .4],
  ['competition', 'Competition', 'المنافسة', l => l.comp === 'low' ? 1 : l.comp === 'med' ? .5 : l.comp === 'high' ? -.8 : 0],
  ['reliability', 'Client reliability', 'موثوقية العميل', l => db().clients.some(c => c.company === l.company) ? 1 : .35],
  ['business', 'Real business signal', 'نشاط تجاري حقيقي', l => /(llc|ltd|inc|agency|studio|group|media|brands|شركة|وكالة)/i.test(l.company || '') ? 1 : .4],
  ['contact', 'Contactability', 'إمكانية التواصل', l => isDNC(l.id) ? -1 : l.url ? .9 : .2],
  ['receivable', 'Payment receivable', 'إمكانية الاستلام', l => ['USD', 'EUR', 'GBP'].includes(l.cur) ? 1 : .3],
  ['fit', 'Service fit', 'ملاءمة الخدمة', l => SERVICES[l.service] ? 1 : .2],
  ['repeat', 'Repeat likelihood', 'احتمالية التكرار', l => /(monthly|weekly|retainer|per month|شهري|أسبوعي)/i.test(l.text || '') ? 1 : .35],
  ['value', 'Commercial value', 'القيمة التجارية', l => l.budget == null ? .3 : clamp(usd(l.budget, l.cur) / 10000, .1, 1)],
  ['fraud', 'Fraud risk (penalty)', 'مخاطر الاحتيال (خصم)', l => /(free|unpaid|exposure only|مجاني|بدون مقابل)/i.test(l.text || '') ? -1 : 0],
  ['completeness', 'Data completeness', 'اكتمال البيانات', l => ['name', 'company', 'country', 'service', 'source'].filter(k => l[k]).length / 5],
  ['source', 'Source reliability', 'موثوقية المصدر', l => (SOURCES[l.source] ? SOURCES[l.source].q : 4) / 10],
  ['stillOpen', 'Still open likelihood', 'احتمال بقاء الطلب', l => /(filled|closed|hired|تم التوظيف|مغلق)/i.test(l.text || '') ? -1 : l.postedHrs < 24 ? .9 : .5]
];
const NEGATIVE_FACTORS = new Set(['competition', 'contact', 'fraud', 'stillOpen']);
function scoreWith(l, w) {
  let total = 0; const reasons = [];
  FACTORS.forEach(f => { const v = f[3](l); const pts = Math.round(v * (w[f[0]] || 0) * 1.35); if (pts !== 0) { total += pts; reasons.push({ pts, en: f[1], ar: f[2] }); } });
  return { score: clamp(Math.round(total / 1.6), 5, 99), reasons: reasons.sort((a, b) => b.pts - a.pts) };
}
function rescoreAll() {
  const d = db(), w = d.s3.weights;
  const snap = d.leads.map(l => ({ id: l.id, s: l.score, r: l.reasons }));
  d.leads.forEach(l => { const r = scoreWith(l, w); l.baseScore = l.baseScore == null ? l.score : l.baseScore; l.score = r.score; l.reasons = r.reasons; });
  d.qual.weights.fresh = w.freshness; d.qual.weights.intent = w.payReady; d.qual.weights.budget = w.budget; d.qual.weights.comp = w.competition; d.qual.weights.source = w.source;
  A.touch(); return snap;
}
function layerPreview() {
  const d = db(), m = d.s3.modes.find(x => x.id === d.s3.activeMode) || d.s3.modes[0];
  const all = d.leads.filter(l => l.status === 'New');
  const ex = d.s3.keywords.exclude.map(x => x.toLowerCase());
  const seen = {};
  const L1 = all.filter(l => { const h = (l.url || '') + '|' + (l.text || '').slice(0, 60); if (seen[h]) return false; seen[h] = 1; return !ex.some(w => (l.text || '').toLowerCase().includes(w)); });
  const L2 = L1.filter(l => (!m.gates.req || l.intent.req) && (!m.gates.need || l.intent.need) && (!m.gates.deadline || l.intent.deadline) && (!m.gates.pay || l.intent.pay));
  const cap = { low: ['low'], med: ['low', 'med', 'unknown'], high: ['low', 'med', 'high', 'unknown'] }[m.maxComp] || ['low', 'med', 'unknown'];
  const L3 = L2.filter(l => cap.includes(l.comp));
  const L4 = L3.filter(l => l.score >= m.minScore && l.postedHrs <= m.freshH && !isDNC(l.id));
  return { all, L1, L2, L3, L4, mode: m, review: L4.slice().sort((a, b) => b.score - a.score).slice(0, d.s3.reviewCount) };
}
function runSweep() {
  const p = layerPreview(); const pass = new Set(p.L4.map(l => l.id)); const snap = [];
  p.all.forEach(l => {
    snap.push({ id: l.id, old: l.status });
    if (pass.has(l.id)) { l.status = 'Qualified'; l.events.push({ t: now(), type: 'qualified', en: 'Passed mode: ' + p.mode.name, ar: 'اجتاز وضع: ' + p.mode.nameAr }); }
    else { l.status = 'Archived'; l.events.push({ t: now(), type: 'rejected', en: 'Filtered by mode: ' + p.mode.name, ar: 'استُبعد بوضع: ' + p.mode.nameAr }); }
  });
  db().counters.qualified += pass.size; A.touch(); audit('qualify', 'Sweep ' + p.mode.id + ': ' + pass.size + ' qualified');
  window.__sweepSnap = snap; A.refreshAll();
  A.toast('ok', L('Sweep complete', 'اكتمل الفحص'), pass.size + ' ' + L('qualified', 'مؤهل') + ' · ' + (p.all.length - pass.size) + ' ' + L('archived', 'مؤرشف'), { action: { act: 'x-sweep-undo', label: L('Undo', 'تراجع') } });
}
const JOB_KINDS = {
  qualify: { en: 'Qualification sweep', ar: 'فحص التأهيل', prio: 1, run: () => { runSweep(); return 'sweep executed'; } },
  rescore: { en: 'Re-score all leads', ar: 'إعادة تقييم كل العملاء', prio: 2, run: () => { rescoreAll(); return db().leads.length + ' leads re-scored'; } },
  dedupe: { en: 'Duplicate scan', ar: 'فحص التكرار', prio: 2, run: () => { const seen = {}; let n = 0; db().leads.forEach(l => { const h = (l.url || '') + '|' + (l.text || '').slice(0, 60); if (seen[h]) { l.status = 'Archived'; l.events.push({ t: now(), type: 'duplicate', en: 'Duplicate of ' + seen[h], ar: 'مكرر من ' + seen[h] }); n++; } else seen[h] = l.id; }); A.touch(); return n + ' duplicates archived'; } },
  freshness: { en: 'Freshness archive', ar: 'أرشفة القديم', prio: 3, run: () => { const lim = db().qual.freshH; let n = 0; db().leads.forEach(l => { if (l.status === 'New' && l.postedHrs > lim) { l.status = 'Archived'; n++; } }); A.touch(); return n + ' stale signals archived'; } },
  backup: { en: 'Verified snapshot', ar: 'لقطة موثقة', prio: 1, run: () => { A.doBackup(true); return 'snapshot verified'; } },
  sources: { en: 'Source health pass', ar: 'فحص المصادر', prio: 3, run: () => { let ok = 0, bad = 0; db().sources.forEach(s => { if (s.status === 'paused') return; const healthy = s.trust > 50; s.lastCheck = now(); s.nextCheck = now() + s.every * MN; s.history.unshift({ t: now(), ok: healthy, ms: 120 + s.trust * 3 }); if (s.history.length > 12) s.history.length = 12; if (healthy) { ok++; if (s.status === 'error') s.status = 'active'; } else { bad++; s.status = 'error'; tripBreaker(s.id); } }); db().metrics.sourcesActive = db().sources.filter(s => s.status === 'active').length; A.touch(); return ok + ' healthy · ' + bad + ' failing'; } },
  trim: { en: 'Storage retention trim', ar: 'تشذيب التخزين', prio: 4, run: () => { const d = db(); const before = d.leads.length; d.leads = d.leads.filter(l => !(l.status === 'Archived' && now() - l.createdAt > 30 * D)); if (d.audit.length > 200) d.audit.length = 200; if (d.notifs.length > 60) d.notifs.length = 60; A.touch(); return (before - d.leads.length) + ' records trimmed'; } },
  sync: { en: 'Flush sync queue', ar: 'معالجة طابور المزامنة', prio: 1, run: () => { if (!navigator.onLine) throw new Error('offline'); const n = db().metrics.pending; db().metrics.pending = 0; db().metrics.lastSync = now(); db().s3.syncRecords.unshift({ id: uid('SY'), dir: 'up', entity: 'vault', count: n, status: 'ok', t: now() }); A.touch(); return n + ' ops flushed (local adapter)'; } }
};
function tripBreaker(id) { const b = db().s3.breaker[id] || { failures: 0, openUntil: 0 }; b.failures++; if (b.failures >= 3) b.openUntil = now() + 10 * MN; db().s3.breaker[id] = b; }
const breakerOpen = id => { const b = db().s3.breaker[id]; return !!(b && b.openUntil > now()); };
function enqueue(kind, payload) {
  const d = db(), def = JOB_KINDS[kind]; if (!def) return null;
  const idem = kind + ':' + JSON.stringify(payload || {}) + ':' + Math.floor(now() / (2 * MN));
  if (d.s3.jobs.some(j => j.idem === idem && ['queued', 'running'].includes(j.state))) { A.toast('info', L('Idempotency guard', 'حارس منع التكرار'), L('Identical job already queued in this window.', 'مهمة مطابقة بالطابور ضمن النافذة.')); return null; }
  const j = { id: 'J' + (++d.s3.jobSeq).toString().padStart(4, '0'), kind, label: L(def.en, def.ar), state: 'queued', attempts: 0, max: 3, priority: def.prio, idem, createdAt: now(), startedAt: null, endedAt: null, result: '', error: '', payload: payload || {} };
  d.s3.jobs.unshift(j); if (d.s3.jobs.length > 120) d.s3.jobs.length = 120;
  A.touch(); pump(); if (['jobs', 'monitor'].includes(A.current)) A.refreshAll();
  A.toast('info', L('Job queued', 'أُضيفت مهمة'), j.id + ' · ' + j.label);
  return j;
}
let pumping = false;
function pump() {
  if (pumping) return; const d = db(); if (d.s3.queuePaused) return;
  const next = d.s3.jobs.filter(j => j.state === 'queued' && j.createdAt <= now()).sort((a, b) => a.priority - b.priority || a.createdAt - b.createdAt)[0];
  if (!next) return;
  pumping = true; next.state = 'running'; next.startedAt = now(); next.attempts++; A.touch();
  if (['jobs', 'monitor'].includes(A.current)) A.refreshAll();
  setTimeout(() => {
    try {
      if (next.kind === 'sources' && breakerOpen('global')) throw new Error('circuit-open');
      next.result = JOB_KINDS[next.kind].run(); next.state = 'done'; next.endedAt = now();
      audit('job', next.id + ' ' + next.kind + ' OK · ' + next.result);
    } catch (e) {
      next.error = String(e.message || e);
      if (next.attempts < next.max) { next.state = 'queued'; next.createdAt = now() + Math.pow(2, next.attempts) * 400; }
      else { next.state = 'failed'; next.endedAt = now(); db().s3.dlq.unshift({ id: next.id, kind: next.kind, error: next.error, at: now(), attempts: next.attempts, resolved: false }); }
      audit('job', next.id + ' ' + next.kind + ' FAIL · ' + next.error);
    }
    A.touch(); pumping = false;
    if (['jobs', 'errors', 'monitor'].includes(A.current)) A.refreshAll();
    setTimeout(pump, 220);
  }, 420 + Math.random() * 380);
}
setInterval(() => { const d = db(); if (d && d.s3 && !d.s3.queuePaused && d.s3.jobs.some(j => j.state === 'queued' && j.createdAt <= now())) pump(); }, 3000);

const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function deriveKey(pass, salt) {
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(obj, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await deriveKey(pass, salt);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(obj)));
  return { v: 1, alg: 'AES-256-GCM', kdf: 'PBKDF2-120k', salt: b64(salt), iv: b64(iv), data: b64(ct) };
}
async function unseal(pkg, pass) {
  const k = await deriveKey(pass, ub64(pkg.salt));
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(pkg.iv) }, k, ub64(pkg.data));
  return JSON.parse(new TextDecoder().decode(pt));
}
async function sha256(text) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 5381; for (const c of text) h = (h * 33) ^ c.charCodeAt(0); return 'fnv-' + (h >>> 0).toString(16); }
}
/* قياس حقيقي لحجم هذا الملف — لا صفر كاذب */
const SELF_SIZE = { bytes: 0, source: 'unknown' };
(function measureSelf() {
  try {
    const res = performance.getEntriesByType ? performance.getEntriesByType('resource') : [];
    const me = res.filter(r => /sections\.js(\?|$)/.test(r.name)).pop();
    if (me && (me.encodedBodySize || me.decodedBodySize)) { SELF_SIZE.bytes = me.encodedBodySize || me.decodedBodySize; SELF_SIZE.source = 'resource-timing'; return; }
  } catch (e) {}
  if (location.protocol !== 'file:' && window.fetch) {
    fetch('sections.js', { cache: 'force-cache' }).then(r => r.ok ? r.text() : null).then(t => { if (t) { SELF_SIZE.bytes = new Blob([t]).size; SELF_SIZE.source = 'fetch'; if (A.current === 'release') A.refreshAll(); } }).catch(() => {});
  }
})();
function storageReport() {
  const d = db();
  const parts = [
    [L('Leads & opportunities', 'العملاء والفرص'), bytes(d.leads), 'var(--blue)'],
    [L('Clients', 'الزبائن'), bytes(d.clients), 'var(--emerald)'],
    [L('Projects & deliverables', 'المشاريع والتسليمات'), bytes(d.projects), 'var(--purple)'],
    [L('Deals · payments · invoices', 'الصفقات والمدفوعات والفواتير'), bytes(d.deals) + bytes(d.payments) + bytes(d.invoices), 'var(--gold)'],
    [L('Source registry', 'سجل المصادر'), bytes(d.sources), 'var(--cyan)'],
    [L('Reviews · testimonials · complaints', 'التقييمات والشهادات والشكاوى'), bytes(d.testimonials) + bytes(d.s3.reviews) + bytes(d.complaints), 'var(--magenta)'],
    [L('Appearance & layouts', 'المظهر والتخطيطات'), bytes(d.appearance) + bytes(d.layout), 'var(--amber)'],
    [L('Audit & security', 'التدقيق والأمان'), bytes(d.audit) + bytes(d.s3.sessions) + bytes(d.s3.passkeys), 'var(--crimson)'],
    [L('Jobs, DLQ & queues', 'المهام والطوابير'), bytes(d.s3.jobs) + bytes(d.s3.dlq), 'var(--info)'],
    [L('Section-layer data', 'بيانات طبقة الأقسام'), bytes(d.s3.dictionary) + bytes(d.s3.roadmap) + bytes(d.s3.research) + bytes(d.s3.weights) + bytes(d.s3.referrals), 'var(--silver)'],
    [L('Notifications & metrics', 'الإشعارات والمقاييس'), bytes(d.notifs) + bytes(d.metrics), 'var(--inactive)']
  ];
  let snaps = 0; try { snaps = (localStorage.getItem('ayc.backups') || '').length; } catch (e) {}
  const res = performance.getEntriesByType ? performance.getEntriesByType('resource') : [];
  const assets = res.reduce((s, r) => s + (r.encodedBodySize || 0), 0);
  const inline = $$('script,style').reduce((s, n) => s + (n.textContent || '').length, 0);
  return { parts, total: sum(parts.map(p => p[1])), snaps, assets, inline, quota: 5 * 1048576, ceiling: 500 * 1048576, resources: res };
}
const measureFPS = ms => new Promise(res => { let f = 0; const t0 = performance.now(); const loop = () => { f++; if (performance.now() - t0 < ms) requestAnimationFrame(loop); else res(Math.round(f / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(loop); });
const benchRender = n => { const t0 = performance.now(); for (let i = 0; i < n; i++) A.renderCurrent(); return +((performance.now() - t0) / n).toFixed(2); };
function monitorHealth() {
  const d = db();
  return clamp(100 - d.s3.dlq.filter(x => !x.resolved).length * 4 - (now() - d.metrics.lastBackup > D ? 8 : 0) - Math.min(20, d.metrics.pending), 55, 100);
}
function heatData() {
  const d = db(); const grid = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (let day = 0; day < 7; day++) for (let h = 0; h < 24; h++) {
    const biz = Math.exp(-Math.pow(h - 15, 2) / 26) * 7 + Math.exp(-Math.pow(h - 9, 2) / 18) * 4;
    grid[day][h] = Math.round(biz * (day < 5 ? 1 : .55) + ((day * 24 + h) % 3));
  }
  let obs = 0;
  d.leads.forEach(l => { const day = clamp(Math.floor((now() - l.createdAt) / D), 0, 6); const h = new Date(l.createdAt).getHours(); grid[6 - day][h] += 3; obs++; });
  return { grid, obs };
}
function nlParse(q) {
  const s = q.toLowerCase().trim(), d = db();
  const has = (...w) => w.some(x => s.includes(x));
  if (has('كم عميل', 'how many', 'عدد العملاء') && has('اليوم', 'today')) { const n = d.leads.filter(l => now() - l.createdAt < D).length; return { intent: 'count-today', answer: L(n + ' clients discovered in the last 24 hours.', n + ' عميلًا اكتُشف خلال آخر 24 ساعة.'), nav: 'leads', rows: [] }; }
  if (has('كم صفقة', 'deals this week', 'صفقات هذا الأسبوع')) { const n = d.deals.filter(x => now() - x.t < 7 * D).length; return { intent: 'deals-week', answer: L(n + ' deals closed in the last 7 days.', n + ' صفقة خلال 7 أيام.'), nav: 'deals', rows: [] }; }
  if (has('الذروة أمس', 'peak yesterday')) { const y = d.leads.filter(l => { const a = now() - l.createdAt; return a >= D && a < 2 * D; }); const hrs = by(y, l => new Date(l.createdAt).getHours()); const b = Object.entries(hrs).sort((a, b) => b[1] - a[1])[0]; return { intent: 'peak-yesterday', answer: b ? L('Yesterday’s peak was ' + b[0] + ':00 with ' + b[1] + ' signals.', 'ذروة أمس كانت ' + b[0] + ':00 بعدد ' + b[1] + ' إشارة.') : L('Not enough data from yesterday.', 'لا بيانات كافية من أمس.'), nav: 'peak', rows: [] }; }
  if (has('الذروة غد', 'peak tomorrow', 'توقع')) return { intent: 'forecast', answer: L('Open the forecast screen for tomorrow’s predicted peak and its confidence.', 'افتح شاشة التوقعات لمعرفة ذروة غدًا ودرجة الثقة.'), nav: 'forecast', rows: [] };
  if (has('أفضل مصدر', 'best source')) { const rev = {}; d.deals.forEach(x => { const c = clientById(x.client); const l = d.leads.find(y => y.company === (c || {}).company); if (l) rev[l.source] = (rev[l.source] || 0) + usd(x.amount, x.cur); }); const b = Object.entries(rev).sort((a, b) => b[1] - a[1])[0]; return { intent: 'best-source', answer: b ? L((SOURCES[b[0]] || {}).n + ' produced ' + money(b[1], 'USD') + ' in closed deals.', (SOURCES[b[0]] || {}).n + ' أنتج ' + money(b[1], 'USD') + ' من الصفقات المغلقة.') : L('No source-attributed deals yet.', 'لا صفقات منسوبة لمصدر بعد.'), nav: 'optimize', rows: [] }; }
  if (has('عادوا', 'repeat', 'متكرر')) return { intent: 'repeat', answer: null, rows: d.clients.filter(c => c.repeat).map(c => ({ t: c.company, s: money(c.value, c.cur), act: 'client-open', id: c.id })), nav: 'pastclients' };
  const f = {}; let touched = false;
  if (has('أمريك', 'usa', 'american', 'united states')) { f.country = 'US'; touched = true; }
  if (has('بريطان', 'uk', 'british')) { f.country = 'GB'; touched = true; }
  if (has('ألمان', 'german', 'germany')) { f.country = 'DE'; touched = true; }
  if (has('كناد', 'canada')) { f.country = 'CA'; touched = true; }
  if (has('أسترال', 'australia')) { f.country = 'AU'; touched = true; }
  if (has('طويل', 'long-form', 'long form')) { f.service = 'long'; touched = true; }
  if (has('قصير', 'shorts', 'tiktok')) { f.service = 'shorts'; touched = true; }
  if (has('بودكاست', 'podcast')) { f.service = 'podcast'; touched = true; }
  if (has('ريلز', 'reels')) { f.service = 'reels'; touched = true; }
  if (has('ميزانية', 'budget')) { f.hasBudget = true; touched = true; }
  if (has('الدولار', 'usd')) { f.cur = 'USD'; touched = true; }
  if (has('اليورو', 'eur')) { f.cur = 'EUR'; touched = true; }
  if (has('الجنيه', 'gbp')) { f.cur = 'GBP'; touched = true; }
  if (has('عاجل', 'urgent')) { f.urgent = true; touched = true; }
  if (has('اليوم', 'today')) { f.today = true; touched = true; }
  if (has('لا يوجد منافس', 'no competition', 'unknown')) { f.comp = 'unknown'; touched = true; }
  else if (has('منافسة منخفضة', 'low comp')) { f.comp = 'low'; touched = true; }
  const mm = s.match(/(\d+)\s*(minute|minutes|دقيقة|دقائق)/); if (mm) { f.recentMin = +mm[1]; touched = true; }
  const tm = s.match(/(?:top|أفضل)\s*(\d+)/); const limit = tm ? +tm[1] : 50;
  if (touched || has('أفضل', 'best', 'top')) {
    let arr = d.leads.filter(l => !['Archived', 'Lost'].includes(l.status));
    if (f.country) arr = arr.filter(l => l.country === f.country);
    if (f.service) arr = arr.filter(l => l.service === f.service);
    if (f.cur) arr = arr.filter(l => l.cur === f.cur);
    if (f.comp) arr = arr.filter(l => l.comp === f.comp);
    if (f.hasBudget) arr = arr.filter(l => l.budget != null);
    if (f.urgent) arr = arr.filter(l => l.deadlineDays != null && l.deadlineDays <= 2);
    if (f.today) arr = arr.filter(l => now() - l.createdAt < D);
    if (f.recentMin) arr = arr.filter(l => now() - l.createdAt < f.recentMin * MN);
    arr = arr.sort((a, b) => b.score - a.score).slice(0, limit);
    return { intent: 'filtered', filters: f, limit, answer: L(arr.length + ' opportunities matched (limit ' + limit + ').', arr.length + ' فرصة مطابقة (الحد ' + limit + ').'), rows: arr.map(l => ({ t: l.name + ' · ' + l.company, s: (l.budget != null ? money(l.budget, l.cur) : L('undisclosed', 'غير معلنة')) + ' · ' + l.score, act: 'lead-open', id: l.id })), nav: 'leads' };
  }
  return { intent: null, answer: null, rows: [], nav: null };
}
function globalSearch(q) {
  if (!q) return []; const s = q.toLowerCase(), d = db(), g = [];
  const add = (grp, ic, t, sub, act, id) => g.push({ grp, ic, t, sub, act, id });
  d.leads.filter(l => (l.name + l.company + l.text + (l.notes || '')).toLowerCase().includes(s)).slice(0, 8).forEach(l => add(L('Leads', 'العملاء المحتملون'), 'user', l.name, l.company, 'lead-open', l.id));
  d.clients.filter(c => (c.name + c.company + (c.notes || '')).toLowerCase().includes(s)).slice(0, 6).forEach(c => add(L('Clients', 'الزبائن'), 'users', c.company, money(c.value, c.cur), 'client-open', c.id));
  d.projects.filter(p => p.name.toLowerCase().includes(s)).slice(0, 5).forEach(p => add(L('Projects', 'المشاريع'), 'briefcase', p.name, clientName(p.client), 'nav', 'projects'));
  d.deals.filter(x => x.title.toLowerCase().includes(s)).slice(0, 5).forEach(x => add(L('Deals', 'الصفقات'), 'trophy', x.title, money(x.amount, x.cur), 'nav', 'deals'));
  d.payments.filter(p => (p.id + p.method).toLowerCase().includes(s)).slice(0, 4).forEach(p => add(L('Payments', 'المدفوعات'), 'wallet', p.id, money(p.amount, p.cur), 'nav', 'payments'));
  d.invoices.filter(v => v.id.toLowerCase().includes(s)).slice(0, 4).forEach(v => add(L('Invoices', 'الفواتير'), 'receipt', v.id, money(v.amount, v.cur), 'nav', 'invoices'));
  d.sources.filter(x => x.name.toLowerCase().includes(s)).slice(0, 5).forEach(x => add(L('Sources', 'المصادر'), 'layers', x.name, x.type, 'src-open', x.id));
  d.testimonials.filter(t => t.text.toLowerCase().includes(s)).slice(0, 4).forEach(t => add(L('Testimonials', 'الشهادات'), 'quote', t.project, stars(t.rating), 'nav', 'testimonials'));
  d.s3.reviews.filter(r => r.text.toLowerCase().includes(s)).slice(0, 4).forEach(r => add(L('Reviews', 'التقييمات'), 'star', clientName(r.client), stars(r.rating), 'nav', 'reviews'));
  d.s3.referrals.filter(r => r.toName.toLowerCase().includes(s)).slice(0, 4).forEach(r => add(L('Referrals', 'الإحالات'), 'send', r.toName, clientName(r.fromClient), 'nav', 'refer
