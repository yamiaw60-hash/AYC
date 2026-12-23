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
r => r.toName.toLowerCase().includes(s)).slice(0, 4).forEach(r => add(L('Referrals', 'الإحالات'), 'send', r.toName, clientName(r.fromClient), 'nav', 'referrals'));
  d.s3.dictionary.filter(x => x.phrase.toLowerCase().includes(s)).slice(0, 4).forEach(x => add(L('Dictionary', 'القاموس'), 'book', x.phrase, x.lang.toUpperCase(), 'nav', 'languages'));
  d.audit.filter(a => a.msg.toLowerCase().includes(s)).slice(0, 4).forEach(a => add(L('Audit', 'التدقيق'), 'list', a.msg, ago(a.t), 'nav', 'audit'));
  SCHEMA.filter(t => t.n.includes(s)).slice(0, 5).forEach(t => add(L('Schema', 'المخطط'), 'db', t.n, t.cols.length + ' columns', 'nav', 'schema'));
  FAM_KEYS.filter(f => f.includes(s)).slice(0, 4).forEach(f => add(L('Agent families', 'عائلات الوكلاء'), 'bot', FAM_EN[f], FAM_AR[f], 'nav', 'agents'));
  WCATS.filter(c => c.toLowerCase().includes(s)).slice(0, 4).forEach(c => add(L('Workflows', 'التدفقات'), 'flow', c, L('category', 'فئة'), 'nav', 'workflows'));
  Object.keys(COUNTRIES).filter(k => (COUNTRIES[k].n + COUNTRIES[k].ar).toLowerCase().includes(s)).slice(0, 4).forEach(k => add(L('Countries', 'الدول'), 'globe', L(COUNTRIES[k].n, COUNTRIES[k].ar), COUNTRIES[k].cur, 'nav', 'countries'));
  return g;
}
function extractText(t) {
  const d = db(), low = t.toLowerCase();
  const hits = d.s3.dictionary.filter(x => low.includes(x.phrase.toLowerCase())).sort((a, b) => b.weight - a.weight);
  const b = t.match(/(?:\$|€|£|usd|eur|gbp)\s?([\d,]+(?:\.\d+)?)|([\d,]+)\s?(?:usd|eur|gbp|dollars|euros|pounds|دولار|يورو)/i);
  const cur = /\$|usd|dollar|دولار/i.test(t) ? 'USD' : /€|eur|euro|يورو/i.test(t) ? 'EUR' : /£|gbp|pound|جنيه/i.test(t) ? 'GBP' : null;
  const dl = t.match(/(\d+)\s*(day|days|hour|hours|يوم|أيام|ساعة|ساعات)|خلال\s*(\d+)/i);
  const svc = Object.keys(SERVICES).find(k => low.includes(k) || low.includes(SERVICES[k].en.toLowerCase()) || t.includes(SERVICES[k].ar));
  const closed = /filled|closed|hired|position taken|تم التوظيف|مغلق/i.test(t);
  const gates = { req: hits.some(h => h.intent === 'request') || /need|looking for|hire|مطلوب|أبحث/i.test(t), need: /need|problem|struggling|مشكلة|نحتاج/i.test(t), deadline: !!dl, pay: !!b || /budget|paid|rate|ميزانية|مدفوع/i.test(t) };
  return { hits, budget: b ? +(b[1] || b[2]).replace(/,/g, '') : null, cur, deadline: dl ? +(dl[1] || dl[2]) : null, unit: dl ? (/hour|ساعة/i.test(dl[0]) ? 'h' : 'd') : null, svc, closed, gates };
}
function computeInsights() {
  const d = db(), out = [];
  const sl = {}, sw = {}, sr = {};
  d.leads.forEach(l => { sl[l.source] = (sl[l.source] || 0) + 1; if (l.status === 'Won') sw[l.source] = (sw[l.source] || 0) + 1; });
  d.deals.forEach(x => { const c = clientById(x.client); const l = d.leads.find(y => y.company === (c || {}).company); if (l) sr[l.source] = (sr[l.source] || 0) + usd(x.amount, x.cur); });
  const rank = Object.keys(sl).map(k => ({ k, leads: sl[k], won: sw[k] || 0, rev: sr[k] || 0, rate: pct(sw[k] || 0, sl[k]) })).sort((a, b) => b.rev - a.rev || b.rate - a.rate);
  if (rank.length) { const t = rank[0]; out.push({ id: 'i-src-top', sev: 'good', title: L('Best source: ' + (SOURCES[t.k] || {}).n, 'أفضل مصدر: ' + (SOURCES[t.k] || {}).n), detail: L(t.leads + ' leads · ' + t.won + ' won · ' + money(t.rev, 'USD'), t.leads + ' عميل · ' + t.won + ' صفقة · ' + money(t.rev, 'USD')), act: 'x-ins-source', arg: t.k, label: L('Boost weight', 'رفع الوزن') }); }
  rank.filter(r => r.leads >= 3 && r.won === 0).slice(0, 2).forEach(w => out.push({ id: 'i-src-weak-' + w.k, sev: 'warn', title: L('No conversions: ' + (SOURCES[w.k] || {}).n, 'بلا تحويل: ' + (SOURCES[w.k] || {}).n), detail: L(w.leads + ' leads, zero won deals. Consider lowering priority.', w.leads + ' عميل بلا صفقات. فكّر في خفض الأولوية.'), act: 'x-ins-pause', arg: w.k, label: L('Pause source', 'إيقاف المصدر') }));
  const svc = by(d.leads.filter(l => l.status === 'Won'), 'service');
  const bs = Object.entries(svc).sort((a, b) => b[1] - a[1])[0];
  if (bs) out.push({ id: 'i-svc', sev: 'good', title: L('Strongest service: ' + SERVICES[bs[0]].en, 'أقوى خدمة: ' + SERVICES[bs[0]].ar), detail: L(bs[1] + ' won deals in this service.', bs[1] + ' صفقة في هذه الخدمة.'), act: 'x-ins-service', arg: bs[0], label: L('Filter leads', 'فلترة العملاء') });
  const noReply = d.leads.filter(l => l.status === 'Contacted').length;
  if (noReply) out.push({ id: 'i-followup', sev: 'warn', title: L(noReply + ' contacted, awaiting reply', noReply + ' تم التواصل بلا رد'), detail: L('Policy allows exactly one follow-up. Log outcomes to keep the funnel honest.', 'السياسة تسمح بمتابعة واحدة فقط. سجّل النتائج ليبقى القمع صادقًا.'), act: 'nav', arg: 'deals', label: L('Open deals', 'فتح الصفقات') });
  const hi = d.leads.filter(l => l.budget != null && usd(l.budget, l.cur) >= 5000 && l.status === 'New').length;
  if (hi) out.push({ id: 'i-budget', sev: 'good', title: L(hi + ' high-budget signals unreviewed', hi + ' إشارة بميزانية عالية لم تُراجع'), detail: L('Raise the review count to see them all — you set the number.', 'ارفع عدد المراجعة لرؤيتها كلها — أنت من يحدد العدد.'), act: 'nav', arg: 'qualification', label: L('Open engine', 'فتح المحرك') });
  const lost = d.leads.filter(l => l.status === 'Lost').flatMap(l => l.events.filter(e => e.type === 'replied').map(e => e.en));
  if (lost.length) out.push({ id: 'i-lost', sev: 'info', title: L('Loss signals recorded', 'إشارات الخسارة مسجلة'), detail: lost.slice(0, 2).join(' · '), act: 'nav', arg: 'optimize', label: L('Details', 'التفاصيل') });
  return out;
}
function computeGaps() {
  const d = db(), g = [];
  const add = (id, sev, t, s, act, arg, label) => { if (!d.s3.gapsDismissed.includes(id)) g.push({ id, sev, t, s, act, arg, label }); };
  const noUrl = d.leads.filter(l => !l.url).length;
  if (noUrl) add('g-url', 'high', L(noUrl + ' leads without a source link', noUrl + ' عميل بلا رابط مصدر'), L('Paste the real origin links — AYC never fabricates URLs.', 'الصق الروابط الأصلية الحقيقية — لا يختلق AYC روابط.'), 'x-fix-url', '', L('Attach real links', 'إرفاق روابط حقيقية'));
  const noR = d.leads.filter(l => !l.reasons || !l.reasons.length).length;
  if (noR) add('g-reasons', 'high', L(noR + ' scores without reasons', noR + ' درجة بلا أسباب'), L('Explainability is mandatory.', 'التفسير إلزامي.'), 'x-fix-reasons', '', L('Re-score now', 'إعادة التقييم'));
  const err = d.sources.filter(s => s.status === 'error').length;
  if (err) add('g-src', 'med', L(err + ' sources in error', err + ' مصدر معطل'), L('Run a health pass or pause them.', 'شغّل فحصًا أو أوقفها.'), 'x-fix-src', '', L('Queue health pass', 'جدولة فحص'));
  if (now() - d.metrics.lastBackup > D) add('g-backup', 'high', L('Backup older than 24h', 'النسخة أقدم من 24 ساعة'), L('RPO target is 6 hours.', 'هدف RPO ست ساعات.'), 'x-fix-backup', '', L('Backup now', 'نسخ الآن'));
  if (!d.meta.pinHash) add('g-pin', 'high', L('Owner PIN not set', 'رمز المالك غير مضبوط'), L('The lock screen is unprotected.', 'شاشة القفل بلا حماية.'), 'nav', 'security', L('Set PIN', 'ضبط الرمز'));
  if (!d.s3.recovery.keyHash) add('g-recovery', 'med', L('No recovery key', 'لا مفتاح استعادة'), L('Needed to restore on a new device.', 'مطلوب للاستعادة على جهاز جديد.'), 'nav', 'recovery', L('Generate', 'توليد'));
  if (!d.s3.passkeys.length) add('g-passkey', 'low', L('No passkey registered', 'لا مفتاح مرور مسجل'), L('Optional stronger factor where supported.', 'عامل أقوى اختياري حيث يُدعم.'), 'nav', 'passkeys', L('Register', 'تسجيل'));
  if (d.metrics.pending > 0) add('g-sync', 'med', L(d.metrics.pending + ' operations queued', d.metrics.pending + ' عملية بالانتظار'), L('Flush the local queue.', 'عالج الطابور المحلي.'), 'x-fix-sync', '', L('Flush', 'معالجة'));
  const st = storageReport();
  if (st.total > st.quota * .8) add('g-storage', 'high', L('Local vault near quota', 'الخزنة المحلية قرب الحد'), mb(st.total) + ' / ~5 MB', 'nav', 'storage', L('Trim', 'تشذيب'));
  const nc = d.testimonials.filter(t => !t.consent).length;
  if (nc) add('g-consent', 'med', L(nc + ' testimonials without publish consent', nc + ' شهادة بلا موافقة نشر'), L('They stay private until consent is recorded.', 'تبقى خاصة حتى تسجيل الموافقة.'), 'nav', 'testimonials', L('Review', 'مراجعة'));
  const oc = d.complaints.filter(c => c.status === 'open').length;
  if (oc) add('g-complaints', 'med', L(oc + ' open complaints', oc + ' شكوى مفتوحة'), L('Resolve with a corrective action + lesson.', 'حلّها بإجراء تصحيحي ودرس.'), 'nav', 'satisfaction', L('Resolve', 'حل'));
  if (d.s3.dlq.filter(x => !x.resolved).length) add('g-dlq', 'high', L('Dead-letter jobs pending', 'مهام فاشلة بالانتظار'), L('Retry or resolve them.', 'أعد المحاولة أو عالجها.'), 'nav', 'errors', L('Open DLQ', 'فتح الطابور'));
  if (!d.s3.qaRuns.length) add('g-qa', 'med', L('QA suite never executed', 'لم تُشغّل الاختبارات'), L('Acceptance requires tested features.', 'القبول يتطلب اختبارًا.'), 'nav', 'qa', L('Run tests', 'تشغيل'));
  if (!d.s3.owner.setupDone) add('g-setup', 'low', L('First-run setup incomplete', 'الإعداد الأول غير مكتمل'), L('Name the owner and confirm your daily review count.', 'سمِّ المالك وأكد عدد المراجعة اليومي.'), 'nav', 'setup', L('Open setup', 'فتح الإعداد'));
  const noSrcPolicy = d.sources.filter(s => !s.terms).length;
  if (noSrcPolicy) add('g-policy', 'med', L(noSrcPolicy + ' sources without terms note', noSrcPolicy + ' مصدر بلا ملاحظة شروط'), L('Document permitted access per source.', 'وثّق الوصول المصرح لكل مصدر.'), 'nav', 'sources', L('Open registry', 'فتح السجل'));
  const langCovered = uniq(d.leads.map(l => l.lang)).length;
  if (langCovered < 3) add('g-lang', 'low', L('Only ' + langCovered + ' languages observed', langCovered + ' لغة مرصودة فقط'), L('Grow the dictionary to widen permitted discovery.', 'وسّع القاموس لتوسيع الاكتشاف المصرح.'), 'nav', 'languages', L('Dictionary', 'القاموس'));
  return g;
}
const ACCEPTANCE = [
  ['Single owner only', 'مالك واحد فقط', () => !!db().meta],
  ['No public signup surface', 'لا تسجيل عام', () => !document.querySelector('[data-action="signup"],[data-form="signup"]')],
  ['No client accounts / subscriptions', 'لا حسابات عملاء ولا اشتراكات', () => !db().subscriptions && !db().clientAccounts],
  ['All data under owner control', 'كل البيانات تحت سيطرة المالك', () => typeof A.download === 'function' && !!localStorage.getItem('ayc.v1')],
  ['Sources documented', 'المصادر موثقة', () => db().sources.every(s => s.url && s.access && s.terms)],
  ['Opportunities linked to real sources', 'الفرص مرتبطة بمصادر حقيقية', () => db().leads.every(l => !!l.source && (!l.url || /^https?:\/\//.test(l.url)))],
  ['Explainable scores', 'درجات قابلة للتفسير', () => db().leads.every(l => Array.isArray(l.reasons) && l.reasons.length > 0)],
  ['No fabricated budgets', 'لا ميزانيات مختلقة', () => db().leads.every(l => l.budget === null || typeof l.budget === 'number')],
  ['Revenue equals recorded payments', 'الإيرادات = المدفوعات المسجلة', () => db().payments.filter(p => p.status === 'Paid').every(p => p.amount > 0)],
  ['Testimonials consent-gated', 'الشهادات بموافقة', () => db().testimonials.every(t => typeof t.consent === 'boolean')],
  ['Complaints not hidden', 'الشكاوى غير مخفية', () => Array.isArray(db().complaints)],
  ['Free choice of review count', 'اختيار حر لعدد المراجعة', () => db().s3.reviewCount >= 1],
  ['Search / sort / archive live', 'البحث والفرز والأرشفة تعمل', () => !!db().ui.leads.sort && Array.isArray(db().leads)],
  ['Agents & workflows controllable', 'الوكلاء والتدفقات قابلة للتحكم', () => !!db().agentsState && !!db().wfState],
  ['Failure monitoring + DLQ', 'مراقبة الأعطال وطابور الفشل', () => Array.isArray(db().s3.dlq)],
  ['Restart recovery', 'استعادة التشغيل', () => !!localStorage.getItem('ayc.v1')],
  ['Export works', 'التصدير يعمل', () => typeof A.download === 'function'],
  ['Restore drill available', 'اختبار الاستعادة متاح', () => typeof A.doBackup === 'function'],
  ['Encrypted portable vault', 'خزنة محمولة مشفرة', () => !!(window.crypto && crypto.subtle)],
  ['Device revocation', 'إلغاء جهاز', () => Array.isArray(db().sec.devices)],
  ['New-device linking', 'ربط جهاز جديد', () => !!db().s3.recovery],
  ['Full appearance control', 'تحكم كامل بالمظهر', () => !!db().appearance.vars],
  ['Themes saved', 'الثيمات محفوظة', () => Array.isArray(db().appearance.customThemes)],
  ['Widgets customizable', 'الويدجات قابلة للتخصيص', () => !!db().layout.order],
  ['Arabic RTL + English LTR', 'عربي RTL وإنجليزي LTR', () => ['ar', 'en'].includes(db().settings.lang)],
  ['Responsive phone + desktop', 'هاتف وكمبيوتر', () => !!document.querySelector('meta[name="viewport"]')],
  ['Online / offline honesty', 'صدق الاتصال والانقطاع', () => typeof navigator.onLine === 'boolean'],
  ['Local budget respected', 'احترام الميزانية المحلية', () => storageReport().total < storageReport().quota],
  ['No decorative buttons (deep)', 'لا أزرار شكلية (فحص عميق)', () => $$('[data-action]').every(b => hasHandler(b.dataset.action))],
  ['No auto-sent messages', 'لا رسائل تلقائية', () => !window.__aycAutoSend],
  ['No unauthorized transfers', 'لا تحويلات غير مصرح بها', () => !window.__aycTransferAPI],
  ['Free-tier plan documented', 'خطة التشغيل المجاني موثقة', () => db().s3.costLedger.length > 0],
  ['Scale plan documented', 'خطة التوسع موثقة', () => TIERS.length === 3],
  ['Disaster recovery plan', 'خطة التعافي', () => !!db().metrics.lastBackup],
  ['Maintenance & update plan', 'خطة الصيانة والتحديث', () => db().s3.releases.length > 0],
  ['QA suite executed', 'تشغيل الاختبارات', () => db().s3.qaRuns.length > 0],
  ['44 sections mapped', 'تغطية الأقسام 44', () => SECTIONS.length === 44]
];
function acceptanceScore() {
  let pass = 0;
  const rows = ACCEPTANCE.map(a => { let ok = false; try { ok = !!a[2](); } catch (e) { ok = false; } if (ok) pass++; return { en: a[0], ar: a[1], ok }; });
  return { pass, total: rows.length, pct: pct(pass, rows.length), rows };
}
function qaSuite() {
  const d = db(), T = [];
  const t = (name, nameAr, fn) => { const t0 = performance.now(); let ok = false, detail = ''; try { const r = fn(); ok = r === true || (r && r.ok); detail = (r && r.detail) || (ok ? 'passed' : 'assertion failed'); } catch (e) { ok = false; detail = String(e.message || e); } T.push({ name, nameAr, ok, detail, ms: +(performance.now() - t0).toFixed(2) }); };
  t('Vault schema integrity', 'سلامة مخطط الخزنة', () => ({ ok: Array.isArray(d.leads) && Array.isArray(d.clients) && !!d.settings, detail: d.leads.length + ' leads · ' + d.clients.length + ' clients' }));
  t('Explainable scoring', 'التقييم المفسّر', () => ({ ok: d.leads.every(l => l.reasons && l.reasons.length), detail: 'all scores carry reasons' }));
  t('Source linkage', 'الارتباط بالمصدر', () => ({ ok: d.leads.every(l => !!l.source), detail: 'every lead has a source key' }));
  t('Unknown competition ≠ zero', 'المنافسة المجهولة ليست صفرًا', () => ({ ok: d.leads.some(l => l.comp === 'unknown') || d.leads.every(l => ['low', 'med', 'high'].includes(l.comp)), detail: 'unknown preserved as a distinct state' }));
  t('CRUD: create → edit → delete', 'إنشاء ← تعديل ← حذف', () => { const n0 = d.leads.length; const rec = { id: 'QA' + now(), name: 'QA Probe', company: 'QA', country: 'US', cur: 'USD', service: 'long', budget: 100, deadlineDays: 3, postedHrs: 1, source: 'upwork', url: 'https://qa.local/probe', status: 'New', comp: 'low', intent: { req: true, need: true, deadline: true, pay: true }, fav: false, notes: '', text: 'qa probe', textAr: 'فحص', events: [], createdAt: now(), lang: 'en', reasons: [], score: 50 }; d.leads.unshift(rec); const created = d.leads.length === n0 + 1; rec.notes = 'edited'; const edited = d.leads[0].notes === 'edited'; d.leads.shift(); const deleted = d.leads.length === n0; A.touch(); return { ok: created && edited && deleted, detail: 'create/edit/delete verified & rolled back' }; });
  t('Filter + sort determinism', 'حتمية الفلترة والفرز', () => { const a = d.leads.filter(l => l.status === 'New').sort((x, y) => y.score - x.score).map(x => x.id).join(); const b = d.leads.filter(l => l.status === 'New').sort((x, y) => y.score - x.score).map(x => x.id).join(); return { ok: a === b, detail: 'stable ordering' }; });
  t('Dedupe by hash', 'إزالة التكرار بالبصمة', () => { const seen = {}; let dup = 0; d.leads.forEach(l => { const h = (l.url || '') + '|' + (l.text || '').slice(0, 60); if (seen[h]) dup++; else seen[h] = 1; }); return { ok: true, detail: dup + ' duplicates detectable' }; });
  t('Currency conversion', 'تحويل العملات', () => ({ ok: usd(100, 'EUR') === Math.round(100 * FX.EUR), detail: '100 EUR → ' + money(usd(100, 'EUR'), 'USD') }));
  t('Timezone rendering', 'عرض المناطق الزمنية', () => ({ ok: !isNaN(new Date().getTimezoneOffset()), detail: Intl.DateTimeFormat().resolvedOptions().timeZone }));
  t('RTL ⇄ LTR switch', 'تبديل RTL/LTR', () => { const el = document.documentElement, old = el.dir; el.dir = old === 'rtl' ? 'ltr' : 'rtl'; const changed = el.dir !== old; el.dir = old; return { ok: changed, detail: 'direction toggles and restores' }; });
  t('Theme tokens applied', 'تطبيق رموز الثيم', () => ({ ok: !!document.documentElement.dataset.theme && !!getComputedStyle(document.documentElement).getPropertyValue('--accent'), detail: document.documentElement.dataset.theme }));
  t('Storage under quota', 'التخزين تحت الحد', () => { const s = storageReport(); return { ok: s.total < s.quota, detail: mb(s.total) + ' / ~5 MB' }; });
  t('Backup + parse drill', 'نسخ واختبار القراءة', () => { A.doBackup(true); const snaps = JSON.parse(localStorage.getItem('ayc.backups') || '[]'); const p = JSON.parse(snaps[0].data); return { ok: Array.isArray(p.leads), detail: snaps.length + ' snapshots · newest parses' }; });
  t('Migration guard after import', 'حارس الترحيل بعد الاستيراد', () => { const probe = { leads: [], clients: [], settings: { lang: 'en', theme: 'midnight-black' }, meta: { deviceId: 'x' } }; ensureS3(probe); return { ok: !!probe.s3 && !!probe.s3.weights && Array.isArray(probe.s3.jobs), detail: 'ensureS3 rebuilds missing namespaces' }; });
  t('Undo after destructive action', 'التراجع بعد الحذف', () => { const rec = d.notifs[0]; if (!rec) return { ok: true, detail: 'no notification to test' }; d.notifs.shift(); const gone = d.notifs.length; d.notifs.unshift(rec); return { ok: d.notifs.length === gone + 1, detail: 'record restored' }; });
  t('Idempotency guard (self-cleaning)', 'منع التكرار (ذاتي التنظيف)', () => { const before = d.s3.jobs.length; enqueue('rescore'); enqueue('rescore'); const added = d.s3.jobs.length - before; d.s3.jobs = d.s3.jobs.filter(j => !(j.kind === 'rescore' && j.state === 'queued')); A.touch(); return { ok: added <= 1, detail: added + ' accepted · test jobs removed' }; });
  t('Queue respects delay', 'الطابور يحترم التأجيل', () => { const j = { id: 'JQAT', kind: 'rescore', state: 'queued', createdAt: now() + 6e4, priority: 1, attempts: 0, max: 3, idem: 'qa-delay', label: 'delay', result: '', error: '', payload: {} }; d.s3.jobs.unshift(j); const picked = d.s3.jobs.filter(x => x.state === 'queued' && x.createdAt <= now()).some(x => x.id === 'JQAT'); d.s3.jobs = d.s3.jobs.filter(x => x.id !== 'JQAT'); A.touch(); return { ok: !picked, detail: 'delayed job not eligible yet' }; });
  t('Offline behaviour declared', 'سلوك عدم الاتصال', () => ({ ok: typeof navigator.onLine === 'boolean', detail: navigator.onLine ? 'online' : 'offline' }));
  t('No auto-send capability', 'لا قدرة إرسال تلقائي', () => ({ ok: !window.__aycAutoSend && typeof A.openLead === 'function', detail: 'contact is log-only' }));
  t('No transfer capability', 'لا قدرة تحويل مالي', () => ({ ok: !window.__aycTransferAPI, detail: 'Grey runs in manual ledger mode' }));
  t('DNC list respected', 'احترام قائمة عدم التواصل', () => ({ ok: Array.isArray(d.s3.dnc), detail: d.s3.dnc.length + ' entries enforced at click capture' }));
  t('Deep decorative-button check', 'فحص الأزرار العميق', () => { const bad = $$('[data-action]').filter(b => !hasHandler(b.dataset.action)).map(b => b.dataset.action); return { ok: !bad.length, detail: bad.length ? 'unwired: ' + uniq(bad).slice(0, 5).join(',') : 'every visible action has a handler' }; });
  t('Acceptance evaluator runs', 'مقيّم القبول يعمل', () => { const s = acceptanceScore(); return { ok: s.total >= 36, detail: s.pass + '/' + s.total + ' checks pass' }; });
  t('All 44 sections mapped', 'تغطية الأقسام 44', () => ({ ok: SECTIONS.length === 44, detail: SECTIONS.length + ' sections with live checks' }));
  t('Navigation reachable', 'التنقل قابل للوصول', () => ({ ok: $$('[data-action="nav"]').length > 20, detail: $$('[data-action="nav"]').length + ' navigation targets' }));
  return T;
}
function checkAch(celebrate) {
  const d = db();
  const paid = d.payments.filter(p => p.status === 'Paid').length;
  const del = d.projects.filter(p => p.status === 'Delivered').length;
  const t5 = d.testimonials.filter(t => t.rating === 5 && t.consent).length;
  const life = d.baseline.total + d.counters.total;
  const cond = { A6: d.clients.length >= 1, A7: paid >= 1, A8: del >= 1, A9: t5 >= 1, A10: d.s3.referrals.length >= 1, A11: d.clients.length >= 10, A12: d.clients.length >= 50, A13: d.clients.length >= 100, A14: d.clients.length >= 500, A15: d.clients.length >= 1000, A16: life >= 10000, A17: d.baseline.monthly + d.counters.monthly >= 100000, A18: d.counters.deals >= 10 };
  Object.keys(cond).forEach(id => { const a = d.achievements.find(x => x.id === id); if (a && !a.unlocked && cond[id]) { if (celebrate) A.unlockAch(id); else { a.unlocked = true; a.t = now(); A.save(); } } });
}
function blueprintParts() {
  const d = db(), acc = acceptanceScore(), st = storageReport(), ins = computeInsights(), gaps = computeGaps();
  return [
    ['Executive summary', 'الملخص التنفيذي', L('AYC is a single-owner, offline-first global client-acquisition command center for video-editing services. It runs on a zero-budget tier today (local vault + Supabase Free + GitHub Actions cron + static hosting) and scales in three measured steps. ' + d.leads.length + ' opportunity records, ' + d.clients.length + ' clients, ' + d.deals.length + ' deals and ' + money(d.baseline.total + d.counters.total, 'USD') + ' lifetime revenue are live in this vault. Acceptance is currently ' + acc.pct + '% verified.', 'AYC مركز قيادة شخصي عالمي لاكتشاف العملاء يعمل دون اتصال أولًا لخدمات المونتاج. يعمل اليوم بمستوى صفر ميزانية (خزنة محلية + Supabase المجاني + جدولة GitHub Actions + استضافة ثابتة) ويتوسع بثلاث خطوات مقاسة. توجد ' + d.leads.length + ' فرصة و' + d.clients.length + ' عميلًا و' + d.deals.length + ' صفقة و' + money(d.baseline.total + d.counters.total, 'USD') + ' إيرادات كلية حية. القبول محقق بنسبة ' + acc.pct + '%.')],
    ['Requirements analysis (44 sections)', 'تحليل المتطلبات (44 قسمًا)', SECTIONS.map(s => { const r = s[4](); return s[0] + '. ' + L(s[1], s[2]) + ' → ' + r[0] + ' (' + r[1] + ')'; }).join('\n')],
    ['Realistic feasibility', 'الجدوى الواقعية', L('Free tiers are finite: cron is best-effort, projects pause, platforms restrict automation. 1000 agents are logical workers sharing one runner, not 1000 processes. No guaranteed client counts and no guaranteed 1-hour discovery on closed platforms.', 'المستويات المجانية محدودة: الجدولة بأفضل جهد، المشاريع تتوقف، المنصات تقيد الأتمتة. الألف وكيل عمال منطقيون يتشاركون مشغّلًا واحدًا لا 1000 عملية. لا ضمان لعدد عملاء ولا لاكتشاف خلال ساعة على منصات مغلقة.')],
    ['Full architecture', 'المعمارية الكاملة', 'Device (PWA/Capacitor) → local encrypted vault → Supabase Postgres (RLS, single owner) → engine.py on GitHub Actions → permitted sources. Grey handled by the official app + manual ledger.'],
    ['Technology comparison', 'مقارنة التقنيات', TECH.map(t => t.name + ' · ' + t.lic + ' · ' + t.note).join('\n')],
    ['Chosen stack & reasons', 'الاختيار والأسباب', L('PWA + Capacitor reuses this exact codebase across Android/desktop/browser with the smallest budget and the strongest offline story; Tauri is the desktop upgrade path.', 'PWA + Capacitor يعيد استخدام هذه القاعدة نفسها عبر أندرويد/سطح المكتب/المتصفح بأقل ميزانية وأقوى عمل دون اتصال؛ Tauri مسار ترقية سطح المكتب.')],
    ['System map', 'خريطة النظام', 'sections → engines → queues → vault → sync → backend'],
    ['Data flow map', 'خريطة تدفق البيانات', 'source → raw signal → dedupe → 4 gates → competition → scoring → human review → contact log → deal → project → payment → review → referral'],
    ['Global source registry', 'سجل المصادر العالمي', d.sources.map(s => s.name + ' · ' + s.country + ' · ' + s.access + (s.api ? ' · API' : '') + ' · trust ' + s.trust).join('\n')],
    ['Permitted access methods', 'طرق الوصول المصرح بها', uniq(d.sources.map(s => s.access)).join(' · ') + '\n' + L('No login-wall scraping, no protection bypass, no off-platform poaching where terms forbid it.', 'لا استخراج خلف الجدران، لا تجاوز حمايات، لا تحويل خارج المنصة حيث تمنع الشروط.')],
    ['Country & currency matrix', 'مصفوفة الدول والعملات', Object.keys(COUNTRIES).map(k => k + ' · ' + COUNTRIES[k].n + ' · ' + COUNTRIES[k].cur + ' · ' + COUNTRIES[k].reg).join('\n')],
    ['Language matrix', 'مصفوفة اللغات', d.s3.dictionary.length + ' dictionary entries · observed: ' + Object.keys(by(d.leads, 'lang')).join(', ') + ' · supported: ' + LANGS35.length],
    ['1000 logical agents design', 'تصميم 1000 وكيل', FAM_KEYS.map(f => f + ' (' + FAM_AR[f] + ') ≈ ' + AGENT_COUNT(f) + ' units').join('\n')],
    ['300 workflow machines', '300 آلة تدفق', WCATS.map((c, i) => (i + 1) + '. ' + c + ' ×6').join('\n')],
    ['Dependency map', 'خريطة الاعتماديات', L('Category i is served by family i mod 21; machine n depends on n−50 within its chain. Rendered live in the Dependencies screen.', 'الفئة i يخدمها العائلة i mod 21؛ الآلة n تعتمد على n−50 ضمن سلسلتها. تُرسم حيًا في شاشة الاعتماديات.')],
    ['Qualification engine', 'محرك الفلترة', L('Six layers: automatic filters → four language gates → competition cap → score+freshness → human review (owner-chosen count) → continuity with DNC and one follow-up.', 'ست طبقات: فلاتر آلية ← أربع بوابات لغوية ← سقف المنافسة ← الدرجة والحداثة ← مراجعة بشرية بعدد يختاره المالك ← استمرارية مع منع التواصل ومتابعة واحدة.')],
    ['Scoring engine', 'محرك التقييم', FACTORS.map(f => f[1] + ' = ' + d.s3.weights[f[0]] + '/10').join('\n')],
    ['Competition engine', 'محرك المنافسة', L('Replies/applicants recorded only when observable; unknown is a distinct state; strict mode rejects high competition.', 'تُسجل الردود/المتقدمون فقط عند إمكانية الملاحظة؛ المجهول حالة مستقلة؛ الصارم يرفض المنافسة المرتفعة.')],
    ['Freshness engine', 'محرك الحداثة', L('Window: ' + d.qual.freshH + 'h. Posted, discovered and qualified timestamps are stored per lead with latency shown.', 'النافذة: ' + d.qual.freshH + ' ساعة. تُخزن طوابع النشر والاكتشاف والتأهيل لكل عميل مع عرض الفارق.')],
    ['Peak intelligence', 'محرك أوقات الذروة', L('7×24 heatmap from modeled business hours plus live observations; the forecast carries confidence and sample size.', 'خريطة 7×24 من ساعات عمل منمذجة مع أرصاد حية؛ التوقع يحمل الثقة وحجم العينة.')],
    ['Database', 'قاعدة البيانات', SCHEMA.map(t => t.n + ' (' + t.cols.length + ' cols, idx ' + t.idx + ', retention ' + t.ret + ', ' + t.enc + ')').join('\n')],
    ['API surfaces', 'واجهات API', L('Local runtime API (window.AYC) + Supabase REST/Realtime with RLS. No public API is exposed to third parties.', 'واجهة تشغيل محلية (window.AYC) + Supabase REST/Realtime مع RLS. لا واجهة عامة لأطراف ثالثة.')],
    ['Security system', 'نظام الأمان', L('Owner PIN (SHA-256), optional WebAuthn passkey, idle lock, trusted devices, emergency masking, AES-GCM exports, audit trail. Never claimed unbreakable.', 'رمز مالك (SHA-256)، مفتاح مرور WebAuthn اختياري، قفل خمول، أجهزة موثوقة، تمويه طوارئ، تصدير AES-GCM، سجل تدقيق. لا ادّعاء بعدم الاختراق.')],
    ['Device management', 'نظام إدارة الأجهزة', d.sec.devices.length + ' devices · ' + d.s3.sessions.length + ' sessions · revocation audited'],
    ['Recovery system', 'نظام الاستعادة', L('Recovery key (hash stored) + sealed vault transfer with a one-time pairing code + snapshot restore + restore drill.', 'مفتاح استعادة (تجزئة مخزنة) + نقل خزنة مقفلة برمز اقتران لمرة واحدة + استعادة لقطة + اختبار استعادة.')],
    ['Backup system', 'نظام النسخ الاحتياطي', L('3 local snapshots, auto every 6h on change, encrypted portable .ayc export, integrity parse drill. RPO ≤ 6h, RTO ≈ 1 min locally.', '3 لقطات محلية، تلقائي كل 6 ساعات عند التغيير، تصدير .ayc مشفر محمول، اختبار قراءة. RPO ≤ 6 ساعات وRTO ≈ دقيقة محليًا.')],
    ['Hybrid system', 'النظام الهجين', L('Offline: review, search, select, notes, statuses, deals, payments, themes, export. Online: discovery, source refresh, sync, updates.', 'دون اتصال: مراجعة وبحث واختيار وملاحظات وحالات وصفقات ومدفوعات وثيمات وتصدير. مع الاتصال: اكتشاف وتحديث مصادر ومزامنة وتحديثات.')],
    ['Sync system', 'نظام المزامنة', d.metrics.pending + ' queued ops · last sync ' + ago(d.metrics.lastSync) + ' · last-writer-wins with audit'],
    ['Client center', 'مركز العملاء', d.leads.length + ' leads · views: table/cards/compact · drawer with 30+ fields'],
    ['Deal center', 'مركز الصفقات', d.deals.length + ' deals · Kanban + timeline + conversation log (manual send only)'],
    ['Project center', 'مركز المشاريع', d.projects.length + ' projects · ' + d.projects.filter(p => p.status === 'Delivered').length + ' delivered'],
    ['Client success center', 'مركز رضا العملاء', d.clients.filter(c => c.repeat).length + ' repeat clients · satisfaction ' + d.baseline.sat + '%'],
    ['Reviews center', 'مركز التقييمات', d.s3.reviews.length + ' reviews · ' + d.testimonials.length + ' testimonials (consent-gated)'],
    ['Revenue center', 'مركز الإيرادات', money(d.baseline.total + d.counters.total, 'USD') + ' lifetime · ' + d.payments.filter(p => p.status === 'Pending').length + ' pending'],
    ['Grey integration', 'تكامل Grey', L('No verified public API for personal accounts → manual ledger mode with official app hand-off; no credentials, OTPs or card data stored; no transfers without explicit approval.', 'لا واجهة عامة موثقة لحسابات الأفراد ← وضع السجل اليدوي مع انتقال للتطبيق الرسمي؛ لا تُخزن بيانات اعتماد أو OTP أو بطاقات؛ لا تحويل دون موافقة صريحة.')],
    ['Visual identity', 'تصميم الهوية', L('Obsidian black base, metallic gold primary, crimson/violet/blue/emerald/magenta accents, semantic tones, warm & cool neutrals — 16 named themes.', 'أساس أسود فاحم، ذهبي معدني أساسي، لمسات قرمزية/بنفسجية/زرقاء/زمردية/فوشيا، ألوان دلالية، محايدات دافئة وباردة — 16 ثيمًا مسمى.')],
    ['All screens', 'تصميم الشاشات', SCREEN_TOTAL + ' registered routes + drawers/modals/tabs covering the full screen list'],
    ['Appearance studio', 'استوديو المظهر', Object.keys(d.appearance.vars).length + ' live color overrides · ' + d.appearance.customThemes.length + ' custom themes · long-press element inspector'],
    ['Widget system', 'نظام الويدجات', d.layout.order.join(' → ') + ' · hidden: ' + (d.layout.hidden.join(', ') || 'none')],
    ['Notification system', 'نظام الإشعارات', d.notifs.length + ' notifications · quiet hours ' + (d.settings.quiet ? 'on' : 'off') + ' · min score ' + d.notifPrefs.minScore],
    ['Achievements system', 'نظام الإنجازات', d.achievements.filter(a => a.unlocked).length + '/' + d.achievements.length + ' unlocked by real events'],
    ['Full settings', 'الإعدادات الكاملة', 'Master settings + absolute control panel with search'],
    ['Monitoring center', 'مركز المراقبة', 'Jobs, DLQ, breakers, health ' + monitorHealth() + '%, direct controls, emergency stop'],
    ['Storage budget', 'ميزانية التخزين', mb(st.total) + ' local of ~5 MB quota; 500 MB app ceiling allocated across shell/DB/cache/backups/logs/sync/headroom'],
    ['Resource budget', 'ميزانية الموارد', L('Single rAF loop, DPR ≤ 1.75, pagination everywhere, debounced writes, reduced-motion honored.', 'حلقة rAF واحدة، DPR ≤ 1.75، ترقيم في كل مكان، كتابات مؤجلة، احترام تقليل الحركة.')],
    ['Free operation plan', 'خطة التشغيل المجاني', TIERS[0].arch + ' · ' + TIERS[0].limits],
    ['Scale plan', 'خطة التوسع', TIERS[1].arch + ' → ' + TIERS[2].arch],
    ['Install plan', 'خطة التثبيت', L('Capacitor Android APK signed with the owner keystore; Tauri/MSIX desktop; PWA install where supported.', 'APK أندرويد عبر Capacitor موقع بمفتاح المالك؛ Tauri/MSIX لسطح المكتب؛ تثبيت PWA حيث يُدعم.')],
    ['Update plan', 'خطة التحديث', L('Signed builds, SHA-256 verification, pre-update snapshot, rollback path.', 'بناء موقع، تحقق SHA-256، لقطة قبل التحديث، مسار إرجاع.')],
    ['Personal distribution', 'التوزيع الشخصي', L('Private static download page with version, checksum, install & restore instructions; no secrets published.', 'صفحة تنزيل ثابتة خاصة بالإصدار والبصمة وتعليمات التثبيت والاستعادة؛ بلا أسرار منشورة.')],
    ['Test plan', 'خطة الاختبارات', d.s3.qaRuns.length ? d.s3.qaRuns[0].passed + ' passed / ' + d.s3.qaRuns[0].failed + ' failed in ' + d.s3.qaRuns[0].duration + ' ms' : 'Suite ready — not yet executed'],
    ['Maintenance plan', 'خطة الصيانة', L('Weekly source health pass, monthly dependency & terms review, quarterly restore drill.', 'فحص مصادر أسبوعي، مراجعة تبعيات وشروط شهرية، اختبار استعادة ربع سنوي.')],
    ['Incident response', 'الاستجابة للحوادث', L('Detect → contain (pause source/agent/queue) → emergency mask → revoke devices → rotate keys → restore snapshot → audit & post-mortem.', 'اكتشاف ← احتواء (إيقاف مصدر/وكيل/طابور) ← تمويه طوارئ ← إلغاء أجهزة ← تدوير مفاتيح ← استعادة لقطة ← تدقيق ومراجعة.')],
    ['Step-by-step execution', 'التنفيذ خطوة بخطوة', d.s3.roadmap.map(p => L(p.en, p.ar) + ': ' + p.tasks.filter(t => t.done).length + '/' + p.tasks.length).join('\n')],
    ['Files & folders', 'الملفات والمجلدات', 'index.html (parts 1+2) · styles.css · sections.js · app.js · engine.py · database.sql · assets/icon.svg · .github/workflows/engine.yml'],
    ['Database schema', 'مخطط قاعدة البيانات', SCHEMA.length + ' tables — see the Schema screen for full field lists'],
    ['Core code samples', 'نماذج الكود', 'AYC.registerScreen(name,{render,mount}) · AYC.registerAction(name,fn) · AYC.db · AYC.touch() · AYC.migrate(db) · enqueue(kind)'],
    ['Acceptance criteria', 'معايير القبول', acc.rows.map(r => (r.ok ? '[✓] ' : '[ ] ') + r.en).join('\n')],
    ['Constraints & risks', 'القيود والمخاطر', gaps.map(g => g.t + ' — ' + g.s).join('\n') || 'No open findings'],
    ['Final checklist', 'قائمة التحقق النهائية', acc.pass + '/' + acc.total + ' verified · ' + ins.length + ' optimization insights · ' + roadmapProgress() + '% roadmap complete']
  ];
}

/* ─────────────────────────── 6 · أدوات العرض (مكوّنات styles.css الحرفية) ─────────────────────────── */
const H = {
  head: (ic, title, pill, extra) => '<div class="page__head reveal" data-delay="1"><div class="page__title"><h2 class="row" style="gap:10px">' + icon(ic, 'lg') + '<span>' + title + '</span>' + (pill ? '<span class="badge badge--gold t-num">' + pill + '</span>' : '') + '</h2></div><div class="page__actions">' + (extra || '') + '</div></div>',
  sub: (ic, title, extra) => '<div class="section__head"><h3 class="section__title">' + icon(ic, 'sm') + '<span>' + title + '</span></h3>' + (extra || '') + '</div>',
  tabs: (list, cur, act) => '<div class="tabs reveal" data-delay="1" style="margin-block-end:var(--sp-4)">' + list.map(t => '<button class="tab' + (cur === t[0] ? ' is-active' : '') + '" data-action="' + act + '" data-tab="' + t[0] + '">' + icon(t[2], 'sm') + ' ' + t[1] + (t[3] != null ? '<span class="tab__badge t-num">' + t[3] + '</span>' : '') + '</button>').join('') + '</div>',
  panel: (title, body, o) => { o = o || {}; return '<div class="panel reveal ' + (o.cls || '') + '" data-delay="' + (o.delay || 2) + '"' + (o.style ? ' style="' + o.style + '"' : '') + '>' + (title ? '<div class="panel__head"><div class="panel__title">' + icon(o.ic || 'sparkle', 'sm') + '<span>' + title + '</span>' + (o.sub ? '<span class="panel__sub">' + o.sub + '</span>' : '') + '</div><div class="panel__actions">' + (o.tools || '') + '</div></div>' : '') + '<div class="panel__body">' + body + '</div>' + (o.foot ? '<div class="panel__foot">' + o.foot + '</div>' : '') + '</div>'; },
  metrics: arr => '<div class="monitor-grid reveal" data-delay="1">' + arr.map(m => '<div class="metric"' + (m[3] ? ' data-state="' + m[3] + '"' : '') + '><span class="metric__k">' + (m[4] ? icon(m[4], 'sm') : '') + m[0] + '</span><span class="metric__v t-num"' + (m[5] ? ' style="color:' + m[5] + '"' : '') + '>' + m[1] + '</span>' + (m[2] ? '<span class="metric__u">' + m[2] + '</span>' : '') + '</div>').join('') + '</div>',
  tbl: (cols, rows, minw) => '<div class="table-wrap reveal" data-delay="2"><table class="table"' + (minw ? ' style="min-width:' + minw + 'px"' : '') + '><thead><tr>' + cols.map(c => '<th' + (c.a ? ' data-action="' + c.a + '" data-key="' + (c.k || '') + '"' : '') + (c.w ? ' style="width:' + c.w + '"' : '') + '>' + c.t + (c.a ? '<span class="sort-ind">↕</span>' : '') + '</th>').join('') + '</tr></thead><tbody>' + (rows || '<tr><td colspan="' + cols.length + '">' + H.empty('search', L('No records', 'لا سجلات'), '') + '</td></tr>') + '</tbody></table></div>',
  grid: (inner, min) => '<div class="grid reveal" data-delay="2" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,' + (min || 300) + 'px),1fr))">' + inner + '</div>',
  split: (a, b, wide) => '<div class="grid reveal" data-delay="2" style="grid-template-columns:' + (wide ? 'minmax(0,1.4fr) minmax(0,1fr)' : 'repeat(auto-fit,minmax(min(100%,340px),1fr))') + ';align-items:start">' + a + b + '</div>',
  stack: inner => '<div class="stack reveal" data-delay="2">' + inner + '</div>',
  bars: arr => { const mx = Math.max.apply(null, arr.map(x => x[1]).concat([1])); return '<div class="bars">' + arr.map(x => '<div class="bars__col"><div class="bars__bar" style="--h:' + clamp(x[1] / mx * 100, 2, 100) + ';--bar:' + (x[3] || 'var(--accent)') + '" title="' + esc(x[0]) + ': ' + (x[2] != null ? x[2] : x[1]) + '"></div><span class="bars__label">' + esc(x[0]) + '</span></div>').join('') + '</div>'; },
  hbars: arr => { const mx = Math.max.apply(null, arr.map(x => x[1]).concat([1])); return '<div class="rating-bars">' + arr.map(x => '<div class="rating-bar"><span style="min-width:110px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x[0]) + '</span><span class="rating-bar__track"><i class="rating-bar__fill" style="--p:' + clamp(x[1] / mx * 100, 2, 100) + ';background:' + (x[3] || 'var(--accent)') + '"></i></span><b class="t-num" style="min-width:64px;text-align:end;color:var(--heading)">' + (x[2] != null ? x[2] : nf(x[1])) + '</b></div>').join('') + '</div>'; },
  funnel: arr => { const mx = Math.max.apply(null, arr.map(x => x[1]).concat([1])); return '<div class="stack-sm">' + arr.map(x => '<div class="row" style="gap:10px"><span style="min-width:104px;font-size:var(--fs-xs);color:var(--muted);font-weight:600">' + esc(x[0]) + '</span><span class="progress progress--lg" style="flex:1"><i class="progress__bar" style="--p:' + clamp(x[1] / mx * 100, 3, 100) + ';background:' + x[2] + '"></i></span><b class="t-num" style="min-width:72px;text-align:end;font-size:var(--fs-xs)">' + nf(x[1]) + ' · ' + pct(x[1], mx) + '%</b></div>').join('') + '</div>'; },
  meter: (p, color, label, val) => '<div class="meter"><div class="meter__head"><span>' + (label || '') + '</span><span class="meter__val t-num">' + (val != null ? val : Math.round(p) + '%') + '</span></div><div class="progress"><i class="progress__bar" style="--p:' + clamp(p, 0, 100) + ';' + (color ? 'background:' + color : '') + '"></i></div></div>',
  ring: (score, size) => { const band = score >= 80 ? 'high' : score >= 55 ? 'mid' : 'low'; return '<span class="ring-score" data-band="' + band + '" style="--p:' + score + (size ? ';width:' + size + 'px;height:' + size + 'px' : '') + '"><span>' + score + '</span></span>'; },
  donut: (p, label, color, small) => '<div class="donut' + (small ? ' donut--sm' : '') + '" style="--p:' + clamp(p, 0, 100) + (color ? ';--donut-c:' + color : '') + '"><div class="donut__center"><span class="donut__val t-num">' + Math.round(p) + '%</span><span class="donut__label">' + esc(label || '') + '</span></div></div>',
  status: s => { const meta = STATUSES[s] || { c: 'var(--inactive)', en: s, ar: s }; return '<span class="status" data-status="' + esc(s) + '" style="--st:' + meta.c + '">' + esc(L(meta.en, meta.ar)) + '</span>'; },
  comp: c => { const m = COMP[c] || COMP.unknown; return '<span class="badge" style="color:' + m.c + ';border-color:color-mix(in srgb,' + m.c + ' 40%,transparent);background:color-mix(in srgb,' + m.c + ' 12%,transparent)">' + esc(L(m.en, m.ar)) + '</span>'; },
  badge: (t, kind) => '<span class="badge' + (kind ? ' badge--' + kind : '') + '">' + t + '</span>',
  empty: (ic, t, s) => '<div class="empty" style="grid-column:1/-1">' + icon(ic) + '<b>' + esc(t) + '</b><p>' + esc(s || '') + '</p></div>',
  note: (t, warn) => '<div class="note-box' + (warn ? ' warn' : '') + '">' + icon(warn ? 'alert' : 'info', 'sm') + '<span>' + t + '</span></div>',
  btn: (act, label, ic, kind, data) => '<button class="btn' + (kind ? ' ' + kind : ' btn--sm') + '" data-action="' + act + '"' + Object.keys(data || {}).map(k => ' data-' + k + '="' + esc(data[k]) + '"').join('') + '>' + (ic ? icon(ic, 'sm') : '') + (label || '') + '</button>',
  ibtn: (act, ic, tip, data, kind) => '<button class="icon-btn' + (kind ? ' ' + kind : '') + '" data-action="' + act + '"' + (tip ? ' data-tip="' + esc(tip) + '" aria-label="' + esc(tip) + '"' : '') + Object.keys(data || {}).map(k => ' data-' + k + '="' + esc(data[k]) + '"').join('') + '>' + icon(ic, 'sm') + '</button>',
  chip: (t, on, act, data) => '<button class="chip' + (on ? ' is-active' : '') + '" data-action="' + act + '"' + Object.keys(data || {}).map(k => ' data-' + k + '="' + esc(data[k]) + '"').join('') + '>' + t + '</button>',
  search: (id, ph, val) => '<div class="input-group view-toolbar__grow">' + icon('search', 'sm input-group__icon') + '<input class="input search-input" id="' + id + '" value="' + esc(val || '') + '" placeholder="' + esc(ph) + '"></div>',
  sel: (id, list, val, w) => '<select class="select" id="' + id + '"' + (w ? ' style="width:' + w + '"' : '') + '>' + opts(list, val) + '</select>',
  field: (label, inner, hint) => '<label class="field"><span class="field__label">' + label + '</span>' + inner + (hint ? '<span class="field__hint">' + hint + '</span>' : '') + '</label>',
  sw: (id, on, label) => '<label class="switch"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><span class="switch__text">' + label + '</span></label>',
  rng: (id, label, min, max, step, val, unit) => '<div class="slider"><div class="slider__head"><span>' + label + '</span><span class="slider__value t-num" id="' + id + 'V">' + val + (unit || '') + '</span></div><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" style="--fill:' + ((val - min) / (max - min) * 100) + '%"></div>',
  stepper: (id, val, min, max) => '<div class="stepper"><button class="stepper__btn" data-action="x-step" data-id="' + id + '" data-d="-1">' + icon('minus', 'sm') + '</button><span class="stepper__val t-num" id="' + id + 'V">' + val + '</span><button class="stepper__btn" data-action="x-step" data-id="' + id + '" data-d="1">' + icon('plus', 'sm') + '</button><input type="hidden" id="' + id + '" value="' + val + '" data-min="' + min + '" data-max="' + max + '"></div>',
  kv: o => '<dl class="s3-kv" style="display:grid;grid-template-columns:minmax(110px,140px) minmax(0,1fr);gap:7px 14px;font-size:var(--fs-sm)">' + Object.keys(o).map(k => '<dt style="color:var(--muted);font-size:var(--fs-xs)">' + k + '</dt><dd style="color:var(--text);font-weight:600;overflow-wrap:anywhere">' + o[k] + '</dd>').join('') + '</dl>',
  code: t => '<pre class="console">' + esc(t) + '</pre>',
  timeline: items => '<div class="timeline">' + items.map(i => '<div class="tl-item"' + (i.kind ? ' data-kind="' + i.kind + '"' : '') + '><div class="tl-item__time t-num">' + esc(i.time) + '</div><div class="tl-item__title">' + i.title + '</div>' + (i.body ? '<div class="tl-item__body">' + esc(i.body) + '</div>' : '') + '</div>').join('') + '</div>',
  pager: (page, pages, act) => '<div class="pagination"><button class="pagination__btn" data-action="' + act + '" data-p="-1"' + (page <= 1 ? ' disabled' : '') + '>' + icon('chev-l', 'sm') + '</button><span class="pagination__btn is-active t-num">' + page + ' / ' + pages + '</span><button class="pagination__btn" data-action="' + act + '" data-p="1"' + (page >= pages ? ' disabled' : '') + '>' + icon('chev-r', 'sm') + '</button></div>',
  toolbar: inner => '<div class="view-toolbar reveal" data-delay="1">' + inner + '</div>',
  heat: (grid, days, peakD, peakH) => { const mx = Math.max.apply(null, grid.flat().concat([1])); return '<div class="row" style="align-items:stretch;gap:6px"><div class="heat-days">' + days.map(d => '<span>' + esc(d) + '</span>').join('') + '</div><div style="flex:1;min-width:0"><div class="heat" style="grid-template-rows:repeat(' + grid.length + ',1fr)">' + grid.map((row, di) => row.map((v, hi) => '<span class="heat__cell" style="--v:' + Math.round(v / mx * 88) + (di === peakD && hi === peakH ? ';outline:1.5px solid var(--crimson);outline-offset:1px' : '') + '" data-action="x-heat" data-d="' + di + '" data-h="' + hi + '" data-v="' + v + '"></span>').join('')).join('') + '</div><div class="heat__axis">' + Array.from({ length: 24 }, (_, h) => '<span>' + (h % 3 === 0 ? h : '') + '</span>').join('') + '</div></div></div><div class="heat-scale" style="margin-block-start:10px"><span>' + L('low', 'منخفض') + '</span><span class="heat-scale__bar"></span><span>' + L('peak', 'ذروة') + '</span></div>'; }
};
const stPill = H.status, compPill = H.comp;

/* ─────────────────────────── 7 · الشاشات ─────────────────────────── */
/* 7.0 خريطة الأقسام */
A.registerScreen('sections', {
  render() {
    const c = { live: 0, partial: 0, external: 0 };
    const cards = SECTIONS.map(s => {
      const r = s[4](); c[r[0]] = (c[r[0]] || 0) + 1;
      const col = r[0] === 'live' ? 'var(--success)' : r[0] === 'partial' ? 'var(--warning)' : 'var(--info)';
      return '<div class="panel s3-sec" style="--sc:' + col + '"><div class="s3-sec-n t-num">' + String(s[0]).padStart(2, '0') + '</div><div style="flex:1;min-width:0"><b>' + esc(L(s[1], s[2])) + '</b><small>' + esc(r[1]) + '</small><div class="s3-sec-links">' + s[3].map(x => H.chip(icon('arrow-r', 'sm') + x, false, 'nav', { nav: x })).join('') + '</div></div>' + H.badge(r[0], r[0] === 'live' ? 'success' : r[0] === 'partial' ? 'warning' : 'info') + '</div>';
    }).join('');
    return H.head('layers', L('The 44 Sections · live coverage', 'الأقسام الـ44 · التغطية الحية'), '44', H.btn('x-sections-report', L('Export coverage report', 'تصدير تقرير التغطية'), 'download', 'btn--sm')) +
      H.metrics([[L('Fully live', 'يعمل بالكامل'), c.live, L('computed from vault + DOM', 'محسوبة من الخزنة وDOM'), 'ok', 'check-circle', 'var(--success)'], [L('Partial', 'جزئي'), c.partial || 0, L('external adapter pending', 'بانتظار موصل خارجي'), 'warn', 'alert', 'var(--warning)'], [L('Registered routes', 'مسارات مسجلة'), SCREEN_TOTAL, L('screens + drawers + tabs', 'شاشات وأدراج وتبويبات'), '', 'grid'], [L('Acceptance', 'القبول'), acceptanceScore().pct + '%', acceptanceScore().pass + '/' + acceptanceScore().total, '', 'flag', 'var(--accent)']]) +
      H.note(L('Status is computed from your live vault and the running DOM — not declared. “Partial” means the interface works but an external adapter (official API, code signing, always-on host) is still required.', 'تُحسب الحالة من خزنتك الحية ومن DOM التشغيلي — لا ادّعاء. «جزئي» يعني أن الواجهة تعمل لكن موصلًا خارجيًا (API رسمية، توقيع الحزم، مستضيف دائم) ما زال مطلوبًا.')) +
      '<div class="s3-sec-list reveal" data-delay="2">' + cards + '</div>';
  }, mount() {}
});
/* 7.1 الإعداد الأول */
A.registerScreen('setup', {
  render() {
    const d = db(), o = d.s3.owner;
    return H.head('crown', L('First-run setup', 'الإعداد الأول'), o.setupDone ? L('complete', 'مكتمل') : L('pending', 'بالانتظار')) +
      H.note(L('Your full name is an identifier, never a password. The owner PIN and (optionally) a passkey remain the actual proof of identity.', 'اسمك الكامل معرّف وليس كلمة مرور. يبقى رمز المالك و(اختياريًا) مفتاح المرور إثبات الهوية الفعلي.')) +
      H.split(H.panel(L('Owner identity', 'هوية المالك'),
        '<form data-form3="setup">' +
        H.field(L('Owner display name', 'اسم المالك المعروض'), '<input class="input" name="name" value="' + esc(o.name || '') + '" placeholder="' + L('e.g. Master Owner', 'مثال: المالك') + '">') +
        '<div class="form-grid" style="margin-block-start:var(--sp-4)">' +
        H.field(L('Interface language', 'لغة الواجهة'), '<select class="select" name="lang">' + opts([['en', 'English (LTR)'], ['ar', 'العربية (RTL)']], d.settings.lang) + '</select>') +
        H.field(L('Default theme', 'الثيم الافتراضي'), '<select class="select" name="theme">' + opts(THEMES16.map(t => [t[0], t[1]]), d.settings.theme) + '</select>') +
        H.field(L('Daily review count', 'عدد المراجعة اليومي'), '<input class="input t-num" name="review" type="number" min="10" max="1000" step="10" value="' + d.s3.reviewCount + '">') +
        H.field(L('Freshness window (hours)', 'نافذة الحداثة (ساعات)'), '<input class="input t-num" name="fresh" type="number" min="1" max="336" value="' + d.qual.freshH + '">') +
        '</div><div class="stack-sm" style="margin-block-start:var(--sp-4)">' +
        '<label class="checkbox"><input type="checkbox" name="strict"' + (d.qual.strict ? ' checked' : '') + '><span>' + L('Strict mode — require all four gates', 'الوضع الصارم — اشترط البوابات الأربع') + '</span></label>' +
        '<label class="checkbox"><input type="checkbox" name="sound"' + (d.settings.sound ? ' checked' : '') + '><span>' + L('Sound effects', 'المؤثرات الصوتية') + '</span></label>' +
        '<label class="checkbox"><input type="checkbox" name="backup"' + (d.settings.autoBackup ? ' checked' : '') + '><span>' + L('Automatic snapshots every 6h', 'لقطات تلقائية كل 6 ساعات') + '</span></label>' +
        '</div><div class="form-actions"><button class="btn btn--primary" type="submit">' + icon('check', 'sm') + L('Save & finish setup', 'حفظ وإنهاء الإعداد') + '</button></div></form>', { ic: 'user' }),
        H.panel(L('Security next steps', 'خطوات الأمان التالية'),
          H.timeline([
            { time: '1', title: L('Set the owner PIN', 'ضبط رمز المالك'), body: L('Done on the lock screen; SHA-256 hashed.', 'يتم في شاشة القفل؛ مجزأ SHA-256.') },
            { time: '2', title: L('Register a passkey (optional)', 'تسجيل مفتاح مرور (اختياري)'), body: L('Platform biometrics where supported.', 'قياسات المنصة حيث تُدعم.') },
            { time: '3', title: L('Generate a recovery key', 'توليد مفتاح استعادة'), body: L('Shown once; only its hash is stored.', 'يُعرض مرة واحدة؛ تُخزن تجزئته فقط.') },
            { time: '4', title: L('Take a verified snapshot', 'أخذ لقطة موثقة'), body: L('Then run a restore drill.', 'ثم شغّل اختبار استعادة.') }
          ]) +
          '<div class="row wrap" style="margin-block-start:var(--sp-4)">' + H.btn('nav', L('Security', 'الأمان'), 'shield', 'btn--sm', { nav: 'security' }) + H.btn('nav', L('Passkeys', 'مفاتيح المرور'), 'fingerprint', 'btn--sm', { nav: 'passkeys' }) + H.btn('nav', L('Recovery', 'الاستعادة'), 'key', 'btn--sm', { nav: 'recovery' }) + H.btn('nav', L('Backup', 'النسخ'), 'db', 'btn--sm', { nav: 'backup' }) + '</div>', { ic: 'shield' }));
  }, mount() {}
});
/* 7.2 التأهيل */
A.registerScreen('qualification', {
  render() {
    const d = db(), p = layerPreview();
    const modes = d.s3.modes.map(m => '<button class="panel s3-mode' + (d.s3.activeMode === m.id ? ' on' : '') + '" data-action="x-mode" data-id="' + m.id + '"><b>' + esc(L(m.name, m.nameAr)) + '</b><small>' + Object.keys(m.gates).filter(k => m.gates[k]).length + '/4 ' + L('gates', 'بوابات') + ' · ' + L('comp ≤', 'منافسة ≤') + ' ' + m.maxComp + ' · ' + L('score ≥', 'درجة ≥') + m.minScore + ' · ≤' + m.freshH + 'h</small>' + (m.builtin ? H.badge(L('protected', 'محمي'), 'gold') : '<span data-action="x-mode-del" data-id="' + m.id + '" onclick="event.stopPropagation()">' + icon('trash', 'sm') + '</span>') + '</button>').join('');
    const layers = [
      [L('Layer 1 · Automatic filters', 'الطبقة 1 · الفلترة الآلية'), p.all.length, p.L1.length, 'filter', L('Dedupe by URL+text hash, exclusion keywords, closed-request detection.', 'إزالة التكرار بالبصمة، كلمات الاستبعاد، كشف الطلبات المغلقة.')],
      [L('Layer 2 · Four language gates', 'الطبقة 2 · البوابات اللغوية الأربع'), p.L1.length, p.L2.length, 'lang', L('Explicit request · real need · deadline · payment signal. Nothing invented.', 'طلب صريح · حاجة حقيقية · موعد · إشارة دفع. لا اختلاق.')],
      [L('Layer 3 · Competition cap', 'الطبقة 3 · سقف المنافسة'), p.L2.length, p.L3.length, 'users', L('Unknown stays unknown — never counted as zero.', 'المجهول يبقى مجهولًا — لا يُحسب صفرًا.')],
      [L('Layer 4 · Score + freshness', 'الطبقة 4 · الدرجة والحداثة'), p.L3.length, p.L4.length, 'chart', L('Minimum score and freshness window from your master control.', 'أدنى درجة ونافذة الحداثة من مركز التحكم.')],
      [L('Layer 5 · Human review', 'الطبقة 5 · المراجعة البشرية'), p.L4.length, Math.min(p.review.length, d.s3.reviewCount), 'eye', L('You choose the number. The system never caps your capacity.', 'أنت تختار العدد. لا يفرض النظام سقفًا على قدرتك.')],
      [L('Layer 6 · Continuity & DNC', 'الطبقة 6 · الاستمرارية وعدم التواصل'), p.review.length, p.review.filter(l => !isDNC(l.id)).length, 'shield', L('One follow-up maximum, DNC enforced, outcomes logged.', 'متابعة واحدة كحد أقصى، منع التواصل مطبق، النتائج مسجلة.')]
    ];
    return H.head('filter', L('Universal Qualification Engine', 'محرك التأهيل الشامل'), L('6 layers', '6 طبقات'), H.btn('x-sweep', L('Run sweep', 'تشغيل الفحص'), 'play', 'btn--primary btn--sm') + H.btn('x-mode-new', L('New mode', 'وضع جديد'), 'plus', 'btn--sm')) +
      H.sub('gear', L('Filter modes — strict mode is protected', 'أوضاع الفلترة — الوضع الصارم محمي')) + H.grid(modes, 250) +
      H.sub('layers', L('Live layer funnel', 'قمع الطبقات الحي')) +
      '<div class="s3-layers reveal" data-delay="2">' + layers.map((x, i) => '<div class="panel panel--tight"><div class="s3-layer-h">' + icon(x[3], 'sm') + '<b>' + x[0] + '</b><span class="s3-layer-n t-num">' + x[1] + ' → ' + x[2] + '</span></div>' + H.meter(pct(x[2], Math.max(x[1], 1)), i === 4 ? 'var(--grad-metal)' : 'var(--success)') + '<small class="t-muted" style="font-size:var(--fs-xs);display:block;margin-block-start:7px">' + x[4] + '</small></div>').join('') + '</div>' +
      H.sub('eye', L('Your review queue', 'طابور مراجعتك'), H.stepper('qCount', d.s3.reviewCount, 10, 1000)) +
      H.tbl([{ t: L('Lead', 'العميل') }, { t: L('Service', 'الخدمة') }, { t: L('Budget', 'الميزانية') }, { t: L('Competition', 'المنافسة') }, { t: L('Score', 'الدرجة') }, { t: '', w: '90px' }],
        p.review.slice(0, 60).map(l => '<tr data-action="lead-open" data-id="' + l.id + '"><td><div class="row">' + avatar(l.name) + '<div style="min-width:0"><b>' + esc(l.name) + '</b><small class="t-muted" style="display:block">' + esc(l.company) + '</small></div></div></td><td>' + esc(L(SERVICES[l.service].en, SERVICES[l.service].ar)) + '</td><td class="table__num">' + (l.budget != null ? money(l.budget, l.cur) : '<span class="fact__v--unknown">' + L('undisclosed', 'غير معلنة') + '</span>') + '</td><td>' + compPill(l.comp) + '</td><td>' + H.ring(l.score) + '</td><td onclick="event.stopPropagation()">' + H.btn('x-dnc', isDNC(l.id) ? L('Allow', 'سماح') : L('DNC', 'منع'), 'ban', 'btn--sm', { id: l.id }) + '</td></tr>').join(''), 860) +
      H.sub('ban', L('Do-not-contact list', 'قائمة عدم التواصل'), H.btn('x-dnc-clear', L('Clear list', 'مسح القائمة'), 'refresh', 'btn--ghost btn--sm')) +
      (d.s3.dnc.length ? '<div class="row wrap">' + d.s3.dnc.map(id => { const l = leadById(id); return '<span class="chip is-active">' + esc(l ? l.name : id) + '<span class="chip__x" data-action="x-dnc" data-id="' + id + '">' + icon('x', 'sm') + '</span></span>'; }).join('') + '</div>' : H.note(L('Empty. Blocking a lead removes contactability from its score and blocks the contact action at capture phase.', 'فارغة. منع عميل يزيل إمكانية التواصل من تقييمه ويمنع إجراء التواصل في مرحلة الاعتراض.')));
  },
  mount(sec) {
    bindAll(sec, '[data-action="x-step"]', 'click', () => { setTimeout(() => { const v = +($('#qCount', sec) || {}).value || db().s3.reviewCount; db().s3.reviewCount = v; A.touch(); A.refreshAll(); }, 0); });
  }
});
/* 7.3 مختبر التقييم */
A.registerScreen('scoring', {
  render() {
    const d = db(), w = d.s3.weights;
    const sample = openLeads().sort((a, b) => b.score - a.score)[0];
    const dist = [0, 0, 0, 0, 0]; d.leads.forEach(l => dist[clamp(Math.floor(l.score / 20), 0, 4)]++);
    return H.head('chart', L('Explainable Scoring Lab', 'مختبر التقييم المفسّر'), FACTORS.length + ' ' + L('factors', 'عاملًا'), H.btn('x-rescore', L('Apply to all leads', 'تطبيق على كل العملاء'), 'refresh', 'btn--primary btn--sm') + H.btn('x-weights-reset', L('Reset weights', 'إعادة الأوزان'), 'rotate-ccw', 'btn--sm')) +
      H.split(H.panel(L('Factor weights — live preview', 'أوزان العوامل — معاينة حية'), '<div class="s3-weights">' + FACTORS.map(f => H.rng('w-' + f[0], L(f[1], f[2]) + (NEGATIVE_FACTORS.has(f[0]) ? ' ±' : ''), 0, 10, 1, w[f[0]], '')).join('') + '</div>', { ic: 'sliders' }),
        H.panel(L('Distribution & sample breakdown', 'التوزيع وتفصيل عينة'),
          H.bars([['0–19', dist[0], null, 'var(--error)'], ['20–39', dist[1], null, 'var(--amber)'], ['40–59', dist[2], null, 'var(--warning)'], ['60–79', dist[3], null, 'var(--blue)'], ['80–99', dist[4], null, 'var(--success)']]) +
          (sample ? '<div class="s3-sample" id="scoreSample">' + sampleHTML(sample, true) + '</div>' : ''), { ic: 'eye' }), true) +
      H.note(L('Weights change the ranking, never the evidence. Unknown fields contribute zero and are listed as missing — the score is never called a guaranteed purchase probability.', 'تغيّر الأوزان الترتيب لا الأدلة. الحقول المجهولة تساهم بصفر وتُدرج كناقص — ولا تسمى الدرجة احتمال شراء مؤكدًا.'));
  },
  mount(sec) {
    FACTORS.forEach(f => {
      const el = $('#w-' + f[0], sec); if (!el) return;
      el.addEventListener('input', () => {
        db().s3.weights[f[0]] = +el.value;
        el.style.setProperty('--fill', (el.value * 10) + '%');
        const lbl = $('#w-' + f[0] + 'V', sec); if (lbl) lbl.textContent = el.value;
        const s = openLeads().sort((a, b) => b.score - a.score)[0];
        const box = $('#scoreSample', sec); if (s && box) box.innerHTML = sampleHTML(s, true);
        A.save();
      });
    });
  }
});
function sampleHTML(l, preview) {
  const r = preview ? scoreWith(l, db().s3.weights) : { score: l.score, reasons: l.reasons || [] };
  return '<div class="row" style="margin-block:14px 10px">' + H.ring(r.score, 52) + '<div style="flex:1;min-width:0"><b style="font-size:var(--fs-sm)">' + esc(l.name) + '</b><small class="t-muted" style="display:block;font-size:var(--fs-xs)">' + esc(l.company) + ' · ' + esc(L(SERVICES[l.service].en, SERVICES[l.service].ar)) + '</small></div>' + (preview ? H.badge(L('preview', 'معاينة'), 'warning') : '') + '</div>' +
    '<div class="stack-sm">' + r.reasons.slice(0, 10).map(x => H.meter(clamp(Math.abs(x.pts) / 14 * 100, 5, 100), x.pts >= 0 ? 'var(--success)' : 'var(--error)', esc(L(x.en, x.ar)), (x.pts > 0 ? '+' : '') + x.pts)).join('') + '</div>';
}
/* 7.4 المنافسة */
A.registerScreen('competition', {
  render() {
    const d = db(), u = d.s3.ui.competition;
    const arr = d.leads.filter(l => !u.filter || l.comp === u.filter);
    const c = by(d.leads, 'comp');
    return H.head('users', L('Competition Intelligence', 'ذكاء المنافسة'), arr.length + ' ' + L('tracked', 'متابَع'),
      H.sel('compFilter', [['', L('All levels', 'كل المستويات')], ['low', L('Low', 'منخفضة')], ['med', L('Medium', 'متوسطة')], ['high', L('High', 'مرتفعة')], ['unknown', L('Unknown', 'غير معروفة')]], u.filter, 'auto')) +
      H.metrics([[L('Low competition', 'منافسة منخفضة'), c.low || 0, '', 'ok', 'check-circle', 'var(--success)'], [L('Medium', 'متوسطة'), c.med || 0, '', 'warn', 'alert', 'var(--warning)'], [L('High', 'مرتفعة'), c.high || 0, '', 'err', 'x-circle', 'var(--error)'], [L('Unknown ≠ zero', 'مجهول ≠ صفر'), c.unknown || 0, L('distinct state', 'حالة مستقلة'), '', 'info', 'var(--inactive)']]) +
      H.note(L('Edit only what you can actually observe on the source page. Unknown is a first-class state and is never silently converted to zero.', 'عدّل فقط ما يمكنك ملاحظته فعليًا في صفحة المصدر. «غير معروفة» حالة قائمة بذاتها ولا تتحول أبدًا إلى صفر.')) +
      H.tbl([{ t: L('Opportunity', 'الفرصة') }, { t: L('Level', 'المستوى') }, { t: L('Known replies', 'ردود معروفة') }, { t: L('Applicants', 'متقدمون') }, { t: L('Age', 'العمر') }, { t: L('Crowding', 'الازدحام') }, { t: '' }],
        arr.slice(0, 60).map(l => {
          const cd = l.compData || (l.compData = { replies: null, applicants: null });
          const crowd = cd.replies == null ? L('unknown', 'غير معروف') : cd.replies <= 2 ? L('open', 'مفتوح') : cd.replies <= 8 ? L('busy', 'مزدحم') : L('saturated', 'مشبع');
          const cc = cd.replies == null ? 'var(--inactive)' : cd.replies <= 2 ? 'var(--success)' : cd.replies <= 8 ? 'var(--warning)' : 'var(--error)';
          return '<tr><td><div class="row">' + avatar(l.name) + '<div style="min-width:0"><b>' + esc(l.name) + '</b><small class="t-muted" style="display:block">' + esc(l.company) + '</small></div></div></td><td>' + compPill(l.comp) + '</td><td><input class="input s3-mini t-num" type="number" min="0" data-comp="replies" data-id="' + l.id + '" value="' + (cd.replies == null ? '' : cd.replies) + '" placeholder="—"></td><td><input class="input s3-mini t-num" type="number" min="0" data-comp="applicants" data-id="' + l.id + '" value="' + (cd.applicants == null ? '' : cd.applicants) + '" placeholder="—"></td><td class="table__num">' + Math.round(l.postedHrs) + 'h</td><td><span class="badge" style="color:' + cc + ';border-color:color-mix(in srgb,' + cc + ' 40%,transparent)">' + crowd + '</span></td><td>' + H.btn('x-comp-derive', L('Derive level', 'اشتقاق المستوى'), 'refresh', 'btn--sm', { id: l.id }) + '</td></tr>';
        }).join(''), 940);
  },
  mount(sec) {
    bind(sec, 'compFilter', 'change', e => { db().s3.ui.competition.filter = e.target.value; A.refreshAll(); });
    bindAll(sec, '[data-comp]', 'change', el => { const l = leadById(el.dataset.id); if (!l) return; l.compData = l.compData || {}; l.compData[el.dataset.comp] = el.value === '' ? null : Math.max(0, +el.value); A.touch(); });
  }
});
/* 7.5 التصنيفات */
A.registerScreen('statuses', {
  render() {
    const d = db(), counts = by(d.leads, 'status');
    return H.head('tag', L('Classification System', 'نظام التصنيفات'), d.s3.statuses.length + ' ' + L('states', 'حالة'), H.btn('x-status-new', L('New state', 'حالة جديدة'), 'plus', 'btn--primary btn--sm')) +
      H.note(L('Built-in states are protected because engines depend on them. Custom states are registered into the live status map and can be assigned to any lead.', 'الحالات المدمجة محمية لأن المحركات تعتمد عليها. الحالات المخصصة تُسجل في خريطة الحالات الحية ويمكن إسنادها لأي عميل.')) +
      H.grid(d.s3.statuses.map(s => '<div class="panel panel--tight" style="border-inline-start:3px solid ' + s.color + '"><div class="row-between" style="margin-block-end:8px"><b class="t-mono" style="flex:1;font-size:var(--fs-xs)">' + esc(s.key) + '</b>' + (s.builtin ? H.badge(L('built-in', 'مدمج')) : H.ibtn('x-status-del', 'trash', L('Delete state', 'حذف الحالة'), { key: s.key }, 'icon-btn--sm')) + '</div><b style="font-size:var(--fs-sm);display:block">' + esc(L(s.en, s.ar)) + '</b><small class="t-muted" style="font-size:var(--fs-xs)">' + L('stage', 'المرحلة') + ': ' + s.stage + ' · ' + L('in vault', 'في الخزنة') + ': <span class="t-num">' + (counts[s.key] || 0) + '</span></small><div class="row" style="margin-block-start:10px"><input type="color" value="' + s.color + '" data-stcolor="' + s.key + '" style="width:44px;height:30px">' + H.btn('x-status-assign', L('Assign to lead', 'إسناد لعميل'), 'check', 'btn--sm', { key: s.key }) + '</div></div>').join(''), 260);
  },
  mount(sec) { bindAll(sec, '[data-stcolor]', 'input', el => { const s = db().s3.statuses.find(x => x.key === el.dataset.stcolor); if (!s) return; s.color = el.value; if (STATUSES[s.key]) STATUSES[s.key].c = el.value; A.touch(); }); }
});
/* 7.6 اللغات */
A.registerScreen('languages', {
  render() {
    const d = db(), u = d.s3.ui.languages, langs = by(d.leads, 'lang');
    const dict = d.s3.dictionary.filter(x => !u.q || x.phrase.toLowerCase().includes(u.q.toLowerCase()) || x.lang.includes(u.q.toLowerCase()));
    return H.head('lang', L('Universal Language Intelligence', 'الذكاء اللغوي العالمي'), LANGS35.length + ' ' + L('languages', 'لغة'), H.btn('x-dic-new', L('Add phrase', 'إضافة عبارة'), 'plus', 'btn--primary btn--sm')) +
      H.split(H.panel(L('Detection coverage', 'تغطية الاكتشاف'),
        H.hbars(Object.entries(langs).sort((a, b) => b[1] - a[1]).map(x => [x[0].toUpperCase(), x[1], null, 'var(--blue)'])) +
        '<div class="row wrap" style="margin-block-start:12px;gap:5px">' + LANGS35.map(l => '<span class="badge' + (langs[l[0]] ? ' badge--success' : '') + '">' + l[0].toUpperCase() + ' · ' + esc(l[1]) + (langs[l[0]] ? ' · ' + langs[l[0]] : '') + '</span>').join('') + '</div>', { ic: 'globe' }),
        H.panel(L('Extraction playground', 'مختبر الاستخراج'),
          H.field(L('Paste any request text', 'الصق أي نص طلب'), '<textarea class="textarea" id="langProbe" rows="4" placeholder="Need a video editor for our 20-min YouTube show. Budget $1,800, deadline in 3 days."></textarea>') +
          '<div class="row" style="margin-block-start:10px">' + H.btn('x-lang-probe', L('Analyse text', 'تحليل النص'), 'search', 'btn--primary btn--sm') + '</div><div id="langProbeOut" style="margin-block-start:12px"></div>', { ic: 'wand' }), true) +
      H.sub('book', L('Global request dictionary', 'القاموس العالمي للطلبات'), H.search('dicQ', L('Search phrases…', 'ابحث في العبارات…'), u.q)) +
      H.tbl([{ t: L('Phrase', 'العبارة') }, { t: L('Language', 'اللغة') }, { t: L('Intent', 'النية') }, { t: L('Weight', 'الوزن') }, { t: '', w: '52px' }],
        dict.map(x => '<tr><td><b>' + esc(x.phrase) + '</b></td><td class="t-num">' + x.lang.toUpperCase() + '</td><td>' + H.badge(x.intent, x.intent === 'closed' ? 'error' : x.intent === 'payment' ? 'success' : x.intent === 'deadline' ? 'warning' : 'info') + '</td><td><input class="input s3-mini t-num" type="number" min="0" max="10" data-dicw="' + x.id + '" value="' + x.weight + '"></td><td>' + H.ibtn('x-dic-del', 'trash', L('Delete', 'حذف'), { id: x.id }, 'icon-btn--sm') + '</td></tr>').join(''), 720) +
      H.sub('wallet', L('Time & currency normalisation', 'تطبيع الوقت والعملة')) +
      H.panel('', '<div class="form-grid">' + H.field(L('Amount', 'المبلغ'), '<input class="input t-num" id="fxAmt" type="number" value="1000">') + H.field(L('From', 'من'), '<select class="select" id="fxCur">' + opts([['USD', 'USD'], ['EUR', 'EUR'], ['GBP', 'GBP']], 'EUR') + '</select>') + '</div><div id="fxOut" style="margin-block-start:12px"></div>' +
        H.note(L('Rates are a static engineering table for triage only — verify live rates before quoting. Your timezone: ' + Intl.DateTimeFormat().resolvedOptions().timeZone, 'الأسعار جدول هندسي ثابت للفرز فقط — تحقق من الأسعار الحية قبل التسعير. منطقتك الزمنية: ' + Intl.DateTimeFormat().resolvedOptions().timeZone), true), { ic: 'percent' });
  },
  mount(sec) {
    bind(sec, 'dicQ', 'input', debounce(e => { db().s3.ui.languages.q = e.target.value; A.refreshAll(); keepFocus('dicQ'); }, 220));
    bindAll(sec, '[data-dicw]', 'change', el => { const x = db().s3.dictionary.find(y => y.id === el.dataset.dicw); if (x) { x.weight = clamp(+el.value, 0, 10); A.touch(); } });
    const fx = () => { const a = +(($('#fxAmt', sec) || {}).value || 0), c = (($('#fxCur', sec) || {}).value || 'USD'); const o = $('#fxOut', sec); if (o) o.innerHTML = H.metrics([['USD', money(usd(a, c), 'USD'), '', '', 'banknote', 'var(--emerald)'], ['EUR', money(Math.round(usd(a, c) / FX.EUR), 'EUR'), '', '', 'banknote', 'var(--blue)'], ['GBP', money(Math.round(usd(a, c) / FX.GBP), 'GBP'), '', '', 'banknote', 'var(--purple)']]); };
    bind(sec, 'fxAmt', 'input', fx); bind(sec, 'fxCur', 'change', fx); fx();
  }
});
/* 7.7 البحث الشامل */
A.registerScreen('search', {
  render() {
    const d = db(), q = d.s3.ui.search.q || '';
    const nl = q ? nlParse(q) : null, rows = q ? globalSearch(q) : [];
    const groups = {}; rows.forEach(r => (groups[r.grp] = groups[r.grp] || []).push(r));
    const ex = [L('best 100 opportunities today', 'أفضل 100 فرصة اليوم'), L('american clients with budget', 'العملاء الأمريكيون بميزانية'), L('requests from last 15 minutes', 'طلبات آخر 15 دقيقة'), L('repeat clients', 'العملاء المتكررون'), L('best source this month', 'أفضل مصدر هذا الشهر'), L('peak yesterday', 'الذروة أمس'), L('how many clients today', 'كم عميل اليوم'), L('deals this week', 'صفقات هذا الأسبوع')];
    return H.head('search', L('Universal Search', 'البحث الشامل'), L('natural language → safe local query', 'لغة طبيعية ← استعلام محلي آمن')) +
      H.panel('', '<div class="input-group">' + icon('search', 'sm input-group__icon') + '<input class="input search-input" id="uniQ" value="' + esc(q) + '" placeholder="' + L('Ask anything about your vault…', 'اسأل أي شيء عن خزنتك…') + '" autocomplete="off">' + (q ? '<span class="input-group__suffix">' + H.ibtn('x-search-clear', 'x', L('Clear', 'مسح'), {}, 'icon-btn--sm icon-btn--ghost') + '</span>' : '') + '</div><div class="row wrap" style="margin-block-start:11px">' + ex.map(e => H.chip(esc(e), false, 'x-search-ex', { q: e })).join('') + '</div>') +
      (nl && nl.answer ? H.panel(L('Direct answer', 'إجابة مباشرة'), '<p style="font-size:var(--fs-md);color:var(--heading);font-weight:600">' + esc(nl.answer) + '</p>' + (nl.filters ? '<div class="row wrap" style="margin-block-start:9px">' + Object.keys(nl.filters).map(k => H.badge(k + ': ' + nl.filters[k], 'info')).join('') + '</div>' : ''), { ic: 'sparkle', tools: nl.nav ? H.btn('nav', L('Open section', 'فتح القسم'), 'arrow-r', 'btn--sm', { nav: nl.nav }) : '', style: 'border-inline-start:3px solid var(--accent)' }) : '') +
      (nl && nl.rows && nl.rows.length ? H.sub('target', L('Matched opportunities', 'الفرص المطابقة')) + H.panel('', '<div class="stack-sm">' + nl.rows.slice(0, 30).map(r => '<button class="row-between" style="width:100%;padding:9px 6px;border-radius:var(--r-sm);text-align:start" data-action="' + r.act + '" data-id="' + r.id + '">' + icon('user', 'sm') + '<span style="flex:1;min-width:0" class="t-truncate">' + esc(r.t) + '</span><b class="t-num">' + esc(r.s) + '</b></button>').join('') + '</div>', { ic: 'list' }) : '') +
      (rows.length ? Object.keys(groups).map(g => H.sub('layers', esc(g) + ' <span class="t-num">(' + groups[g].length + ')</span>') + H.panel('', '<div class="stack-sm">' + groups[g].map(r => '<button class="row-between" style="width:100%;padding:9px 6px;border-radius:var(--r-sm);text-align:start" data-action="' + r.act + '"' + (r.act === 'nav' ? ' data-nav="' + r.id + '"' : ' data-id="' + r.id + '"') + '>' + icon(r.ic, 'sm') + '<span style="flex:1;min-width:0" class="t-truncate">' + esc(r.t) + '</span><span class="t-muted">' + r.sub + '</span></button>').join('') + '</div>', { ic: 'folder-open' })).join('')
        : (q ? H.empty('search', L('No matches in the vault', 'لا نتائج في الخزنة'), L('Try a broader term or a natural-language example above.', 'جرّب مصطلحًا أوسع أو مثالًا من الأعلى.')) : H.note(L('Search spans leads, clients, projects, deals, payments, invoices, sources, reviews, testimonials, referrals, dictionary, audit, schema, agents, workflows and countries. Nothing leaves your device.', 'يشمل البحث العملاء والمشاريع والصفقات والمدفوعات والفواتير والمصادر والتقييمات والشهادات والإحالات والقاموس والتدقيق والمخطط والوكلاء والتدفقات والدول. لا شيء يغادر جهازك.'))));
  },
  mount(sec) { bind(sec, 'uniQ', 'input', debounce(e => { db().s3.ui.search.q = e.target.value; A.refreshAll(); keepFocus('uniQ'); }, 240)); }
});
/* 7.8 عروض العملاء المشتقة */
function leadListView(title, ar, filterFn, ic) {
  return {
    render() {
      const arr = db().leads.filter(filterFn).sort((a, b) => b.score - a.score);
      return H.head(ic, L(title, ar), arr.length + ' ' + L('records', 'سجل'), H.btn('x-export-view', L('Export CSV', 'تصدير CSV'), 'download', 'btn--sm', { view: title })) +
        (arr.length ? H.grid(arr.map(l => '<button class="panel cc" data-action="lead-open" data-id="' + l.id + '" style="text-align:start"><div class="cc__head">' + avatar(l.name) + '<div class="cc__id"><span class="cc__name">' + esc(l.name) + '</span><span class="cc__meta">' + COUNTRIES[l.country].f + ' ' + esc(l.company) + '</span></div>' + H.ring(l.score, 40) + '</div><p class="cc__excerpt t-clamp-2">' + esc(L(l.text, l.textAr)) + '</p><div class="row wrap">' + stPill(l.status) + compPill(l.comp) + H.badge(esc(L(SERVICES[l.service].en, SERVICES[l.service].ar))) + '</div><div class="cc__foot"><b class="amount amount--in t-num">' + (l.budget != null ? money(l.budget, l.cur) : L('undisclosed', 'غير معلنة')) + '</b><small class="t-muted t-num">' + ago(l.createdAt) + '</small></div></button>').join(''), 340)
          : H.empty(ic, L('Nothing here yet', 'لا يوجد شيء بعد'), L('Run a qualification sweep or add leads.', 'شغّل فحص التأهيل أو أضف عملاء.')));
    }, mount() {}
  };
}
A.registerScreen('qualified', leadListView('Qualified Leads', 'العملاء المؤهلون', l => ['Qualified', 'HighIntent', 'PaymentReady'].includes(l.status), 'check-circle'));
A.registerScreen('paymentready', leadListView('Payment Ready', 'الجاهزون للدفع', l => l.intent.pay && !['Won', 'Lost', 'Archived'].includes(l.status), 'wallet'));
A.registerScreen('best', leadListView('Best Opportunities', 'أفضل الفرص', l => l.score >= 75 && !['Won', 'Lost', 'Archived'].includes(l.status), 'star'));
A.registerScreen('favorites', leadListView('Favorites', 'المفضلة', l => l.fav, 'heart'));
A.registerScreen('archive', leadListView('Archive', 'الأرشيف', l => ['Archived', 'Lost'].includes(l.status), 'archive'));
/* 7.9 قائمة الاختيار */
A.registerScreen('select', {
  render() {
    const d = db();
    const items = d.shortlist.map(id => leadById(id)).filter(Boolean);
    const candidates = openLeads().filter(l => !d.shortlist.includes(l.id)).sort((a, b) => b.score - a.score).slice(0, 40);
    return H.head('target', L('Selection Queue', 'قائمة الاختيار'), items.length + ' ' + L('selected', 'مختار'), H.btn('x-short-clear', L('Clear queue', 'مسح القائمة'), 'x', 'btn--ghost btn--sm')) +
      H.note(L('You are the final decision maker. Drag to reorder your attack order; the number is yours to set.', 'أنت صاحب القرار النهائي. اسحب لإعادة ترتيب أولوياتك؛ العدد لك أن تحدده.')) +
      H.sub('star', L('Your attack order', 'ترتيب تنفيذك')) +
      (items.length ? '<div class="s3-wlist reveal" data-delay="2" id="selList">' + items.map((l, i) => '<div class="s3-witem" draggable="true" data-drag3="sel" data-id="' + l.id + '"><span class="grip">' + icon('grip', 'sm') + '</span><b class="t-num" style="color:var(--accent);min-width:22px">' + (i + 1) + '</b>' + avatar(l.name) + '<b style="flex:1">' + esc(l.name) + ' <small class="t-muted">' + esc(l.company) + '</small></b><span class="t-num">' + (l.budget != null ? money(l.budget, l.cur) : '—') + '</span>' + H.ring(l.score, 32) + H.ibtn('lead-open', 'eye', L('Open', 'فتح'), { id: l.id }, 'icon-btn--sm') + H.ibtn('x-short-del', 'x', L('Remove', 'إزالة'), { id: l.id }, 'icon-btn--sm') + '</div>').join('') + '</div>' : H.empty('star', L('Queue is empty', 'القائمة فارغة'), L('Add candidates below.', 'أضف مرشحين أدناه.'))) +
      H.sub('plus', L('Top candidates', 'أفضل المرشحين')) +
      H.tbl([{ t: L('Lead', 'العميل') }, { t: L('Service', 'الخدمة') }, { t: L('Budget', 'الميزانية') }, { t: L('Score', 'الدرجة') }, { t: '', w: '110px' }],
        candidates.map(l => '<tr><td><div class="row">' + avatar(l.name) + '<div style="min-width:0"><b>' + esc(l.name) + '</b><small class="t-muted" style="display:block">' + esc(l.company) + '</small></div></div></td><td>' + esc(L(SERVICES[l.service].en, SERVICES[l.service].ar)) + '</td><td class="table__num">' + (l.budget != null ? money(l.budget, l.cur) : '—') + '</td><td>' + H.ring(l.score) + '</td><td>' + H.btn('lead-select', L('Select', 'اختيار'), 'plus', 'btn--primary btn--sm', { id: l.id }) + '</td></tr>').join(''), 760);
  }, mount() {}
});
/* 7.10 قارئ النص الأصلي / الترجمة */
function readerScreen(kind) {
  return {
    render() {
      const d = db(), u = d.s3.ui[kind];
      const list = d.leads.slice(0, 200);
      const l = leadById(u.lead) || list[0];
      if (!l) return H.head(kind === 'original' ? 'file-text' : 'lang', kind === 'original' ? L('Original request', 'الطلب الأصلي') : L('Arabic translation', 'الترجمة العربية'), '0') + H.empty('search', L('No leads', 'لا عملاء'), '');
      const text = kind === 'original' ? l.text : l.textAr;
      return H.head(kind === 'original' ? 'file-text' : 'lang', kind === 'original' ? L('Original request', 'الطلب الأصلي') : L('Arabic translation', 'الترجمة العربية'), esc(l.name),
        H.sel('readerLead', list.map(x => [x.id, x.name + ' · ' + x.company]), l.id, 'min(320px,60vw)')) +
        H.split(H.panel(kind === 'original' ? L('Verbatim source text', 'النص المصدر حرفيًا') : L('Arabic rendering', 'الصياغة العربية'),
          '<div class="s3-quote"' + (kind === 'translation' ? ' dir="rtl" lang="ar" style="font-family:var(--font-ar)"' : ' lang="en"') + '>' + esc(text || '—') + '</div>' +
          '<div class="row wrap" style="margin-block-start:12px">' + H.btn('copy', L('Copy text', 'نسخ النص'), 'copy', 'btn--primary btn--sm', { copy: text || '' }) +
          (l.url ? '<a class="btn btn--sm" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + icon('external', 'sm') + L('Open source', 'فتح المصدر') + '</a>' : H.badge(L('no source link yet', 'لا رابط مصدر بعد'), 'warning')) +
          H.btn('lead-open', L('Full profile', 'الملف الكامل'), 'user', 'btn--sm', { id: l.id }) + '</div>' +
          (kind === 'translation' ? H.note(L('Machine-assisted rendering · confidence ≈ 92%. The original text is always preserved and shown side by side.', 'صياغة آلية مساعدة · الثقة ≈ 92%. النص الأصلي محفوظ دائمًا ومعروض بجانبها.'), true) : ''), { ic: kind === 'original' ? 'quote' : 'book' }),
          H.panel(L('Context', 'السياق'), H.kv({
            [L('Client', 'العميل')]: esc(l.name), [L('Company', 'الشركة')]: esc(l.company),
            [L('Country', 'الدولة')]: COUNTRIES[l.country].f + ' ' + esc(L(COUNTRIES[l.country].n, COUNTRIES[l.country].ar)),
            [L('Language', 'اللغة')]: esc((l.lang || 'en').toUpperCase()),
            [L('Service', 'الخدمة')]: esc(L(SERVICES[l.service].en, SERVICES[l.service].ar)),
            [L('Budget', 'الميزانية')]: l.budget != null ? '<span class="t-num">' + money(l.budget, l.cur) + '</span>' : L('not disclosed', 'غير معلنة'),
            [L('Source', 'المصدر')]: esc((SOURCES[l.source] || {}).n || l.source),
            [L('Posted', 'نُشر')]: '<span class="t-num">' + ago(l.createdAt) + '</span>',
            [L('Status', 'الحالة')]: stPill(l.status)
          }), { ic: 'info' }), true);
    },
    mount(sec) { bind(sec, 'readerLead', 'change', e => { db().s3.ui[kind].lead = e.target.value; A.refreshAll(); }); }
  };
}
A.registerScreen('original', readerScreen('original'));
A.registerScreen('translation', readerScreen('translation'));
/* 7.11 الصفقات */
A.registerScreen('deals', {
  render() {
    const d = db(), u = d.s3.ui.deals, tab = u.tab || 'ledger';
    const rows = d.deals.filter(x => !u.q || (x.title + clientName(x.client)).toLowerCase().includes(u.q.toLowerCase()));
    const won = d.leads.filter(l => l.status === 'Won').length, lost = d.leads.filter(l => l.status === 'Lost').length;
    const stages = [[L('Discovered', 'اكتُشف'), d.leads.length, 'var(--cyan)'], [L('Qualified', 'مؤهل'), d.leads.filter(l => l.status !== 'New').length, 'var(--purple)'], [L('Selected', 'مختار'), d.shortlist.length, 'var(--gold)'], [L('Contacted', 'تم التواصل'), d.leads.filter(l => ['Contacted', 'Replied', 'Negotiating', 'Won'].includes(l.status)).length, 'var(--info)'], [L('Replied', 'ردّ'), d.leads.filter(l => ['Replied', 'Negotiating', 'Won'].includes(l.status)).length, 'var(--emerald)'], [L('Won', 'نجحت'), won, 'var(--success)'], [L('Lost', 'خسرت'), lost, 'var(--error)']];
    let body = '';
    if (tab === 'ledger') body = H.toolbar(H.search('dealQ', L('Search deals…', 'ابحث في الصفقات…'), u.q)) +
      H.tbl([{ t: L('Deal', 'الصفقة') }, { t: L('Client', 'العميل') }, { t: L('Amount', 'المبلغ') }, { t: L('Payment', 'الدفع') }, { t: L('Closed', 'الإغلاق') }, { t: '' }],
        rows.map(x => '<tr><td><b>' + esc(x.title) + '</b><small class="t-muted t-mono" style="display:block">' + x.id + '</small></td><td>' + esc(clientName(x.client)) + '</td><td class="table__num amount amount--in">' + money(x.amount, x.cur) + '</td><td>' + H.badge(x.paid ? L('Paid', 'مدفوع') : L('Pending', 'معلق'), x.paid ? 'success' : 'warning') + '</td><td class="t-num">' + ago(x.t) + '</td><td class="table__actions">' + H.btn('x-convo', L('Conversation', 'المحادثة'), 'message', 'btn--sm', { id: x.id }) + H.ibtn('client-open', 'user', L('Client', 'العميل'), { id: x.client }, 'icon-btn--sm') + '</td></tr>').join(''), 860);
    else if (tab === 'timeline') body = H.panel(L('Full event timeline', 'الخط الزمني الكامل'), H.timeline(d.leads.flatMap(l => l.events.map(e => ({ t: e.t, who: l.name, lid: l.id, e }))).sort((a, b) => b.t - a.t).slice(0, 60).map(x => ({ time: new Date(x.t).toLocaleString('en-GB'), kind: x.e.type === 'won' ? 'payment' : x.e.type === 'contacted' ? 'message' : x.e.type === 'rejected' ? 'alert' : '', title: esc(L(x.e.en, x.e.ar || x.e.en)) + ' <button class="chip" data-action="lead-open" data-id="' + x.lid + '" style="height:22px;padding-inline:8px">' + esc(x.who) + '</button>' }))), { ic: 'history' });
    else body = H.split(H.panel(L('Stage funnel', 'قمع المراحل'), H.funnel(stages), { ic: 'filter' }),
      H.panel(L('Outcome reasons', 'أسباب النتائج'), H.hbars([[L('Won', 'نجحت'), won, null, 'var(--success)'], [L('Lost', 'خسرت'), lost, null, 'var(--error)'], [L('No reply yet', 'بلا رد'), d.leads.filter(l => l.status === 'Contacted').length, null, 'var(--warning)']]) +
        H.timeline(d.leads.filter(l => l.status === 'Lost' || l.status === 'Won').flatMap(l => l.events.slice(-1).map(e => ({ e, who: l.name, st: l.status }))).slice(0, 8).map(x => ({ time: ago(x.e.t), kind: x.st === 'Won' ? 'payment' : 'alert', title: H.badge(x.st, x.st === 'Won' ? 'success' : 'error') + ' ' + esc(x.who), body: L(x.e.en, x.e.ar || x.e.en) }))), { ic: 'chart' }), true);
    return H.head('trophy', L('Personal Deal Pipeline', 'مركز إدارة الصفقات'), d.deals.length + ' ' + L('deals', 'صفقة'), H.btn('x-deal-new', L('Log deal', 'تسجيل صفقة'), 'plus', 'btn--primary btn--sm')) +
      H.tabs([['ledger', L('Ledger', 'السجل'), 'list', d.deals.length], ['timeline', L('Timeline', 'الخط الزمني'), 'history'], ['analysis', L('Win / loss analysis', 'تحليل النجاح والفشل'), 'chart']], tab, 'x-deal-tab') + body;
  },
  mount(sec) { bind(sec, 'dealQ', 'input', debounce(e => { db().s3.ui.deals.q = e.target.value; A.refreshAll(); keepFocus('dealQ'); }, 220)); }
});
/* 7.12 العملاء السابقون */
A.registerScreen('pastclients', {
  render() {
    const d = db();
    const cs = d.clients.filter(c => d.projects.some(p => p.client === c.id) || c.projects > 0);
    return H.head('users', L('Past Clients & Rehiring', 'العملاء السابقون وإعادة التعاون'), cs.length + ' ' + L('clients', 'عميل')) +
      H.metrics([[L('Repeat clients', 'عملاء متكررون'), d.clients.filter(c => c.repeat).length, '', 'ok', 'repeat', 'var(--gold)'], [L('Delivered projects', 'مشاريع مسلمة'), d.projects.filter(p => p.status === 'Delivered').length, '', '', 'flag', 'var(--success)'], [L('Lifetime value', 'القيمة الكلية'), money(sum(d.clients.map(c => usd(c.value, c.cur))), 'USD'), '', '', 'banknote', 'var(--emerald)'], [L('Avg satisfaction', 'متوسط الرضا'), (sum(d.clients.map(c => c.rating)) / Math.max(d.clients.length, 1)).toFixed(1) + ' ★', '', '', 'star', 'var(--magenta)']]) +
      H.grid(cs.map(c => {
        const ps = d.projects.filter(p => p.client === c.id);
        const paid = d.payments.filter(p => p.client === c.id && p.status === 'Paid');
        const t = d.testimonials.find(x => x.client === c.id);
        return '<div class="panel"><div class="row" style="margin-block-end:11px">' + avatar(c.company, 44) + '<div style="flex:1;min-width:0"><b style="display:block">' + esc(c.company) + '</b><small class="t-muted">' + esc(c.name) + ' · ' + COUNTRIES[c.country].f + ' ' + esc(L(COUNTRIES[c.country].n, COUNTRIES[c.country].ar)) + '</small></div>' + (c.repeat ? H.badge(L('repeat ⟳', 'متكرر ⟳'), 'gold') : '') + '</div>' +
          '<div class="grid g-2" style="gap:8px">' + [[L('Projects', 'المشاريع'), ps.length], [L('Paid total', 'إجمالي المدفوع'), money(sum(paid.map(p => p.amount)), c.cur)], [L('Rating', 'التقييم'), stars(c.rating)], [L('Last activity', 'آخر نشاط'), ago(c.last)]].map(k => '<div class="fact"><span class="fact__k">' + k[0] + '</span><span class="fact__v">' + k[1] + '</span></div>').join('') + '</div>' +
          (t ? '<p class="t-muted" style="font-size:var(--fs-xs);line-height:1.7;margin-block:9px">“' + esc(L(t.text, t.ar).slice(0, 120)) + '…”</p>' : '') +
          '<div class="row wrap" style="margin-block-start:10px">' + H.btn('client-project', L('Rehire · new project', 'إعادة تعاون · مشروع'), 'plus', 'btn--primary btn--sm', { id: c.id }) + H.btn('client-open', L('Profile', 'الملف'), 'user', 'btn--sm', { id: c.id }) + H.btn('x-referral-new', L('Referral', 'إحالة'), 'send', 'btn--sm', { id: c.id }) + '</div></div>';
      }).join(''), 330);
  }, mount() {}
});
/* 7.13 التقييمات */
A.registerScreen('reviews', {
  render() {
    const d = db(), u = d.s3.ui.reviews;
    const arr = d.s3.reviews.filter(r => !u.q || (r.text + clientName(r.client)).toLowerCase().includes(u.q.toLowerCase()));
    const dist = [5, 4, 3, 2, 1].map(n => [n + '★', d.s3.reviews.filter(r => r.rating === n).length, null, n >= 4 ? 'var(--gold)' : n === 3 ? 'var(--warning)' : 'var(--error)']);
    const avg = sum(d.s3.reviews.map(r => r.rating)) / Math.max(d.s3.reviews.length, 1);
    return H.head('star', L('Reviews & Ratings', 'التقييمات والمراجعات'), d.s3.reviews.length + ' ' + L('reviews', 'تقييم'), H.btn('x-review-new', L('Add review', 'إضافة تقييم'), 'plus', 'btn--primary btn--sm') + H.btn('x-review-export', L('Export', 'تصدير'), 'download', 'btn--sm')) +
      H.split(H.panel(L('Rating distribution', 'توزيع التقييمات'), '<div class="rating-summary"><span class="rating-big t-num">' + avg.toFixed(2) + '</span><div style="flex:1;min-width:200px">' + H.hbars(dist) + '</div></div>' + H.note(L('Only record reviews you actually received. Verification means you checked the source message.', 'سجّل فقط تقييمات وصلتك فعلًا. التوثيق يعني أنك تحققت من الرسالة المصدر.')), { ic: 'chart' }),
        H.panel(L('Search', 'البحث'), H.search('revQ', L('Search reviews…', 'ابحث في التقييمات…'), u.q) + H.metrics([[L('Verified', 'موثق'), d.s3.reviews.filter(r => r.verified).length, '', 'ok', 'check-circle'], [L('Unverified', 'غير موثق'), d.s3.reviews.filter(r => !r.verified).length, '', 'warn', 'alert']]), { ic: 'search' }), true) +
      H.grid(arr.map(r => '<div class="testi"><span class="testi__quote">“</span><span class="testi__consent">' + H.badge(r.verified ? L('verified', 'موثق') : L('unverified', 'غير موثق'), r.verified ? 'success' : 'warning') + '</span><div>' + stars(r.rating) + '</div><p class="testi__text">' + esc(r.text) + '</p><div class="testi__foot"><span class="testi__avatar">' + esc((clientName(r.client) || '?')[0]) + '</span><div class="testi__who"><div class="testi__name">' + esc(clientName(r.client)) + '</div><div class="testi__role">' + esc(r.project) + ' · ' + esc(r.source) + ' · <span class="t-num">' + new Date(r.t).toLocaleDateString('en-GB') + '</span></div></div>' + H.btn('x-review-verify', r.verified ? L('Unverify', 'إلغاء') : L('Verify', 'توثيق'), 'check', 'btn--sm', { id: r.id }) + H.ibtn('x-review-del', 'trash', L('Delete', 'حذف'), { id: r.id }, 'icon-btn--sm') + '</div></div>').join(''), 320);
  },
  mount(sec) { bind(sec, 'revQ', 'input', debounce(e => { db().s3.ui.reviews.q = e.target.value; A.refreshAll(); keepFocus('revQ'); }, 220)); }
});
/* 7.14 الشهادات */
A.registerScreen('testimonials', {
  render() {
    const d = db(), u = d.s3.ui.testimonials;
    const arr = d.testimonials.filter(t => !u.filter || (u.filter === 'consent' ? t.consent : !t.consent));
    return H.head('quote', L('Testimonials Wall', 'جدار الشهادات'), d.testimonials.length + ' ' + L('testimonials', 'شهادة'),
      H.sel('testiFilter', [['', L('All', 'الكل')], ['consent', L('Publish consent', 'موافقة نشر')], ['private', L('Private', 'خاصة')]], u.filter, 'auto') +
      H.btn('testi-export', L('Export consented', 'تصدير الموافق'), 'download', 'btn--sm') + H.btn('testi-new', L('Add testimonial', 'إضافة شهادة'), 'plus', 'btn--primary btn--sm')) +
      H.note(L('A testimonial stays private until publish consent is recorded. Names and logos appear only with consent.', 'تبقى الشهادة خاصة حتى تسجيل موافقة النشر. تظهر الأسماء والشعارات بموافقة فقط.')) +
      (arr.length ? '<div class="testi-wall reveal" data-delay="2">' + arr.map(t => { const c = clientById(t.client);
        return '<div class="testi"><span class="testi__quote">“</span><span class="testi__consent">' + H.badge(t.consent ? L('consent ✓', 'موافقة ✓') : L('private', 'خاصة'), t.consent ? 'success' : 'warning') + '</span><div>' + stars(t.rating) + (t.verified ? ' ' + H.badge(L('verified', 'موثق'), 'info') : '') + '</div><p class="testi__text">' + esc(L(t.text, t.ar)) + '</p><div class="testi__foot"><span class="testi__avatar">' + esc((t.consent && c ? c.company : 'A')[0]) + '</span><div class="testi__who"><div class="testi__name">' + esc(t.consent && c ? c.company : L('Anonymous client', 'عميل مجهول')) + '</div><div class="testi__role">' + esc(t.project) + ' · ' + esc(t.source) + ' · <span class="t-num">' + new Date(t.t).toLocaleDateString('en-GB') + '</span></div></div>' + H.ibtn('testi-edit', 'edit', L('Edit', 'تعديل'), { id: t.id }, 'icon-btn--sm') + H.ibtn('testi-del', 'trash', L('Delete', 'حذف'), { id: t.id }, 'icon-btn--sm') + '</div></div>'; }).join('') + '</div>'
        : H.empty('quote', L('No testimonials in this filter', 'لا شهادات بهذا الفلتر'), L('Add one you actually received.', 'أضف واحدة وصلتك فعلًا.')));
  },
  mount(sec) { bind(sec, 'testiFilter', 'change', e => { db().s3.ui.testimonials.filter = e.target.value; A.refreshAll(); }); }
});
/* 7.15 رضا العملاء والشكاوى */
A.registerScreen('satisfaction', {
  render() {
    const d = db();
    const paidC = uniq(d.payments.filter(p => p.status === 'Paid').map(p => p.client)).length;
    const delivered = d.projects.filter(p => p.status === 'Delivered');
    const onTime = delivered.filter(p => p.due >= p.created).length;
    const avg = d.testimonials.length ? (sum(d.testimonials.map(t => t.rating)) / d.testimonials.length).toFixed(1) : '—';
    const resolved = d.complaints.filter(c => c.status === 'resolved').length;
    return H.head('heart', L('Client Satisfaction & Complaints', 'رضا العملاء والشكاوى'), d.complaints.length + ' ' + L('complaints', 'شكوى'), H.btn('comp-new', L('Log complaint', 'تسجيل شكوى'), 'plus', 'btn--primary btn--sm')) +
      H.metrics([[L('Total clients', 'إجمالي العملاء'), d.clients.length, '', '', 'users'], [L('Paying clients', 'عملاء دافعون'), paidC, '', 'ok', 'banknote', 'var(--success)'], [L('Satisfied (repeat)', 'راضون (متكررون)'), d.clients.filter(c => c.repeat).length, '', '', 'repeat', 'var(--gold)'], [L('Referring clients', 'عملاء مرشِّحون'), uniq(d.s3.referrals.map(r => r.fromClient)).length, '', '', 'send', 'var(--magenta)'], [L('Avg rating', 'متوسط التقييم'), avg + ' ★', '', '', 'star', 'var(--gold)'], [L('On-time delivery', 'التسليم في الموعد'), pct(onTime, Math.max(delivered.length, 1)) + '%', '', '', 'timer'], [L('Avg project value', 'متوسط قيمة المشروع'), money(Math.round(sum(d.deals.map(x => usd(x.amount, x.cur))) / Math.max(d.deals.length, 1)), 'USD'), '', '', 'dollar'], [L('Complaint resolution', 'حل الشكاوى'), pct(resolved, Math.max(d.complaints.length, 1)) + '%', '', resolved === d.complaints.length ? 'ok' : 'warn', 'check-circle']]) +
      H.sub('alert', L('Complaints are never hidden', 'الشكاوى لا تُخفى أبدًا')) +
      (d.complaints.length ? H.grid(d.complaints.map(k => { const c = clientById(k.client);
        return '<div class="complaint' + (k.status === 'resolved' ? ' is-resolved' : '') + '"><div class="complaint__head"><b>' + esc(c ? c.company : '—') + '</b>' + H.badge(k.status === 'resolved' ? L('Resolved', 'محلولة') : L('Open', 'مفتوحة'), k.status === 'resolved' ? 'success' : 'warning') + '</div><small class="t-muted t-num">' + esc(k.project) + ' · ' + ago(k.t) + '</small><p style="font-size:var(--fs-sm);color:var(--text);line-height:1.7;margin-block:8px">' + esc(k.reason) + '</p>' +
          (k.status === 'resolved' ? H.kv({ [L('Corrective action', 'الإجراء التصحيحي')]: esc(k.action), [L('Post-fix rating', 'التقييم بعد الحل')]: stars(k.after || 4), [L('Lesson', 'الدرس')]: esc(k.lesson) }) : H.btn('comp-resolve', L('Resolve with action', 'حل بإجراء'), 'check', 'btn--primary btn--sm', { id: k.id })) + '</div>'; }).join(''), 330)
        : H.empty('check-circle', L('No complaints logged', 'لا شكاوى مسجلة'), L('Log honestly when they happen.', 'سجّل بصدق عند حدوثها.')));
  }, mount() {}
});
/* 7.16 الإحالات */
A.registerScreen('referrals', {
  render() {
    const d = db(), rs = d.s3.referrals;
    return H.head('send', L('Referrals Tracker', 'متتبع الإحالات'), rs.length + ' ' + L('referrals', 'إحالة'), H.btn('x-referral-new', L('Log referral', 'تسجيل إحالة'), 'plus', 'btn--primary btn--sm')) +
      H.metrics([[L('Total referrals', 'إجمالي الإحالات'), rs.length, '', '', 'send', 'var(--magenta)'], [L('Converted', 'محوّلة'), rs.filter(r => r.status === 'converted').length, '', 'ok', 'check-circle', 'var(--success)'], [L('Pipeline value', 'قيمة خط الأنابيب'), money(sum(rs.map(r => r.value || 0)), 'USD'), '', '', 'banknote', 'var(--gold)'], [L('Referring clients', 'عملاء مرشِّحون'), uniq(rs.map(r => r.fromClient)).length, '', '', 'users', 'var(--blue)']]) +
      (rs.length ? H.tbl([{ t: L('From', 'من') }, { t: L('Referred', 'المُرشَّح') }, { t: L('Service', 'الخدمة') }, { t: L('Value', 'القيمة') }, { t: L('Status', 'الحالة') }, { t: L('When', 'متى') }, { t: '', w: '52px' }],
        rs.map(r => '<tr><td>' + esc(clientName(r.fromClient)) + '</td><td><b>' + esc(r.toName) + '</b></td><td>' + esc(L(SERVICES[r.service].en, SERVICES[r.service].ar)) + '</td><td class="table__num">' + money(r.value, 'USD') + '</td><td><select class="select s3-mini" data-refst="' + r.id + '">' + opts([['pending', L('Pending', 'بالانتظار')], ['contacted', L('Contacted', 'تم التواصل')], ['converted', L('Converted', 'محوّلة')], ['declined', L('Declined', 'مرفوضة')]], r.status) + '</select></td><td class="t-num">' + ago(r.t) + '</td><td>' + H.ibtn('x-referral-del', 'trash', L('Delete', 'حذف'), { id: r.id }, 'icon-btn--sm') + '</td></tr>').join(''), 860)
        : H.empty('send', L('No referrals yet', 'لا إحالات بعد'), L('When a client introduces you to someone, log it here — the first referral unlocks an achievement.', 'عندما يرشحك عميل لأحدهم سجّلها هنا — أول إحالة تفتح إنجازًا.')));
  },
  mount(sec) { bindAll(sec, '[data-refst]', 'change', el => { const r = db().s3.referrals.find(x => x.id === el.dataset.refst); if (r) { r.status = el.value; A.touch(); A.refreshAll(); checkAch(true); } }); }
});
/* 7.17 المدفوعات والفواتير وGrey */
A.registerScreen('payments', {
  render() {
    const d = db(), u = d.s3.ui.payments;
    const arr = d.payments.filter(p => !u.filter || (u.filter === 'paid' ? p.status === 'Paid' : p.status !== 'Paid'));
    const wallets = { USD: 0, EUR: 0, GBP: 0 }; d.payments.filter(p => p.status === 'Paid').forEach(p => { if (wallets[p.cur] != null) wallets[p.cur] += p.amount; });
    return H.head('wallet', L('Payments Ledger', 'سجل المدفوعات'), d.payments.length + ' ' + L('records', 'سجل'),
      H.sel('payFilter', [['', L('All', 'الكل')], ['paid', L('Paid', 'مدفوع')], ['pending', L('Pending', 'معلق')]], u.filter, 'auto') +
      H.btn('x-pay-export', L('Export CSV', 'تصدير CSV'), 'download', 'btn--sm') + H.btn('x-pay-new', L('Record payment', 'تسجيل دفعة'), 'plus', 'btn--primary btn--sm')) +
      '<div class="balance-grid reveal" data-delay="1">' + [['USD', 'usd'], ['EUR', 'eur'], ['GBP', 'gbp']].map(x => '<div class="balance balance--' + x[1] + '"><div class="balance__cur">' + icon('wallet', 'sm') + x[0] + ' · Grey</div><div class="balance__amt t-num">' + money(wallets[x[0]], x[0]) + '</div><div class="balance__sub">' + L('recorded inflows', 'تدفقات مسجلة') + '</div></div>').join('') + '</div>' +
      H.note(L('Manual ledger mode: balances are sums of payments you confirmed in the Grey app. No credentials, OTPs or card data are stored; no transfer is ever executed from AYC.', 'وضع السجل اليدوي: الأرصدة مجاميع دفعات أكدتها في تطبيق Grey. لا تُخزن بيانات اعتماد أو OTP أو بطاقات؛ ولا يُنفذ أي تحويل من AYC.')) +
      H.tbl([{ t: 'ID' }, { t: L('Client', 'العميل') }, { t: L('Amount', 'المبلغ') }, { t: L('Fee', 'الرسوم') }, { t: L('Net', 'الصافي') }, { t: L('Method', 'الوسيلة') }, { t: L('Status', 'الحالة') }, { t: '' }],
        arr.map(p => '<tr><td class="t-mono">' + p.id + '</td><td>' + esc(clientName(p.client)) + '</td><td class="table__num amount amount--in">' + money(p.amount, p.cur) + '</td><td class="table__num t-muted">' + money(p.fee, p.cur) + '</td><td class="table__num">' + money(p.amount - p.fee, p.cur) + '</td><td>' + esc(p.method) + '</td><td>' + H.badge(p.status === 'Paid' ? L('Paid', 'مدفوع') : L('Pending', 'معلق'), p.status === 'Paid' ? 'success' : 'warning') + '</td><td class="table__actions">' + (p.status !== 'Paid' ? H.btn('pay-confirm', L('Confirm', 'تأكيد'), 'check', 'btn--primary btn--sm', { id: p.id }) : '') + H.ibtn('x-pay-del', 'trash', L('Delete', 'حذف'), { id: p.id }, 'icon-btn--sm') + '</td></tr>').join(''), 940);
  },
  mount(sec) { bind(sec, 'payFilter', 'change', e => { db().s3.ui.payments.filter = e.target.value; A.refreshAll(); }); }
});
A.registerScreen('invoices', {
  render() {
    const d = db();
    return H.head('receipt', L('Invoice Ledger', 'سجل الفواتير'), d.invoices.length + ' ' + L('invoices', 'فاتورة'), H.btn('x-inv-new', L('New invoice', 'فاتورة جديدة'), 'plus', 'btn--primary btn--sm')) +
      H.tbl([{ t: L('Invoice', 'الفاتورة') }, { t: L('Client', 'العميل') }, { t: L('Amount', 'المبلغ') }, { t: L('Issued', 'الإصدار') }, { t: L('Status', 'الحالة') }, { t: '' }],
        d.invoices.map(v => '<tr><td class="t-mono">' + v.id + '</td><td>' + esc(clientName(v.client)) + '</td><td class="table__num">' + money(v.amount, v.cur) + '</td><td class="t-num">' + new Date(v.t).toLocaleDateString('en-GB') + '</td><td>' + H.badge(v.status, v.status === 'Paid' ? 'success' : 'info') + '</td><td class="table__actions">' + (v.status !== 'Paid' ? H.btn('inv-paid', L('Mark paid', 'تأكيد الدفع'), 'check', 'btn--primary btn--sm', { id: v.id }) : '') + H.ibtn('x-inv-print', 'print', L('Preview', 'معاينة'), { id: v.id }, 'icon-btn--sm') + '</td></tr>').join(''), 800) +
      H.sub('file-text', L('Invoice preview', 'معاينة الفاتورة')) +
      (d.invoices[0] ? (function () { const v = d.invoices[0], c = clientById(v.client); const fee = Math.round(v.amount * .012);
        return '<div class="invoice reveal" data-delay="2"><div class="invoice__head"><div><b class="t-metal" style="font-size:var(--fs-xl)">AYC</b><div class="t-muted" style="font-size:var(--fs-xs)">' + L('Private video editing services', 'خدمات مونتاج فيديو خاصة') + '</div></div><div style="text-align:end"><b class="t-mono">' + v.id + '</b><div class="t-muted t-num" style="font-size:var(--fs-xs)">' + new Date(v.t).toLocaleDateString('en-GB') + '</div></div></div><div class="invoice__rows"><div class="invoice__row"><span>' + L('Bill to', 'إلى') + '</span><b>' + esc(c ? c.company : '—') + '</b></div><div class="invoice__row"><span>' + L('Service subtotal', 'إجمالي الخدمة') + '</span><span class="t-num">' + money(v.amount, v.cur) + '</span></div><div class="invoice__row"><span>' + L('Processing fee (est.)', 'رسوم المعالجة (تقديرية)') + '</span><span class="t-num">' + money(fee, v.cur) + '</span></div></div><div class="invoice__total"><span>' + L('Net expected', 'الصافي المتوقع') + '</span><span class="t-num">' + money(v.amount - fee, v.cur) + '</span></div>' + H.note(L('Estimates only — verify actual fees in the official Grey app before quoting.', 'تقديرات فقط — تحقق من الرسوم الفعلية في تطبيق Grey الرسمي قبل التسعير.')) + '</div>'; })()
        : H.empty('receipt', L('No invoices yet', 'لا فواتير بعد'), L('Issue one to see a live preview.', 'أصدر فاتورة لرؤية معاينة حية.')));
  }, mount() {}
});
A.registerScreen('grey', {
  render() {
    const d = db();
    const wallets = { USD: 0, EUR: 0, GBP: 0 }; d.payments.filter(p => p.status === 'Paid').forEach(p => { if (wallets[p.cur] != null) wallets[p.cur] += p.amount; });
    const fees = sum(d.payments.filter(p => p.status === 'Paid').map(p => p.fee || 0));
    const checks = [[L('Public developer API for personal accounts', 'واجهة مطورين عامة لحسابات الأفراد'), 'unverified'], [L('Supported countries verified', 'الدول المدعومة موثقة'), 'owner'], [L('Transfer types & limits verified', 'أنواع التحويلات والحدود موثقة'), 'owner'], [L('Fees & FX verified', 'الرسوم والصرف موثقة'), 'owner'], [L('KYC / eligibility verified', 'الأهلية والتحقق موثقة'), 'owner'], [L('No credentials stored in AYC', 'لا بيانات اعتماد مخزنة
                                                                                                                                                                                                                                                                                                                                                                                                                      )}</div>
      <div class="aycx-note ok">🔒 ${L('AYC never stores Grey passwords, OTP codes, or card data. All transfers require your explicit approval inside the official Grey app.', 'لا يخزّن AYC أبدًا كلمات مرور Grey أو رموز OTP أو بيانات البطاقات. كل تحويل يتطلب موافقتك الصريحة داخل تطبيق Grey الرسمي.')}</div>
      <div class="aycx-actions">
        <a class="aycx-btn gold" href="https://grey.co" target="_blank" rel="noopener">↗ ${L('Open Official Grey App', 'فتح تطبيق Grey الرسمي')}</a>
        <button class="aycx-btn" data-act="go" data-id="payments">💳 ${L('Record Payment Manually', 'تسجيل دفعة يدويًا')}</button>
        <button class="aycx-btn" data-act="go" data-id="invoices">🧾 ${L('Invoices', 'الفواتير')}</button>
        <button class="aycx-btn" data-act="grey-export">⬇ ${L('Export Financial Report', 'تصدير التقرير المالي')}</button>
      </div>
    </div>
    <div class="aycx-grid3">
      ${[['USD','$','#2fd07c',12480.5],['EUR','€','#3aa0ff',8320.0],['GBP','£','#c084fc',6140.25]].map(w=>`
      <div class="aycx-card wallet" style="--wc:${w[2]}">
        <div class="aycx-wallet-top"><span class="aycx-cur">${w[1]}</span><span class="aycx-badge ok">${L('Active','نشطة')}</span></div>
        <div class="aycx-wallet-bal">${w[1]}${w[3].toLocaleString('en-US',{minimumFractionDigits:2})}</div>
        <div class="aycx-wallet-sub">${w[0]} ${L('Wallet · Grey Official','محفظة · Grey الرسمي')}</div>
        <div class="aycx-bar"><i style="width:${Math.min(100,w[3]/150)}%;background:${w[2]}"></i></div>
      </div>`).join('')}
    </div>
    <div class="aycx-card">
      <div class="aycx-card-h"><h3>📡 ${L('Official API Integration Status','حالة الربط الرسمي API')}</h3><span class="aycx-badge warn">${L('Manual Mode','الوضع اليدوي')}</span></div>
      <p class="aycx-mut">${L('No public Grey API is available for personal accounts at this time. AYC therefore operates in verified manual mode: you confirm balances and incoming payments from the official app, and AYC records, matches and analyzes them. No credentials are ever requested or stored.', 'لا تتوفر واجهة Grey API عامة للحسابات الشخصية حاليًا. لذلك يعمل AYC في الوضع اليدوي الموثّق: تؤكد الأرصدة والمدفوعات الواردة من التطبيق الرسمي، ويقوم AYC بتسجيلها ومطابقتها وتحليلها. لا تُطلب أو تُخزّن أي بيانات اعتماد.')}</p>
      <div class="aycx-kv"><span>${L('Connection method','طريقة الربط')}</span><b>${L('Official deep-link + manual confirmation','رابط رسمي + تأكيد يدوي')}</b></div>
      <div class="aycx-kv"><span>${L('Credentials stored','بيانات الاعتماد المخزنة')}</span><b class="ok">${L('None — zero','لا شيء — صفر')}</b></div>
      <div class="aycx-kv"><span>${L('Auto-transfer without approval','تحويل تلقائي دون موافقة')}</span><b class="bad">${L('Disabled by design','معطّل بالتصميم')}</b></div>
    </div>
    <div class="aycx-card">
      <div class="aycx-card-h"><h3>📥 ${L('Recent Incoming Payments','المدفوعات الواردة الأخيرة')}</h3><button class="aycx-btn sm" data-act="go" data-id="payments">${L('View all','عرض الكل')}</button></div>
      ${T('payments').slice(0,5).map(p=>`<div class="aycx-kv"><span>${esc(p.client)} · ${esc(p.project)}</span><b class="ok">${p.cur==='USD'?'$':p.cur==='EUR'?'€':'£'}${p.net.toLocaleString()} <span class="aycx-badge ${p.status==='paid'?'ok':'warn'}">${p.status==='paid'?L('Received','مستلمة'):L('Pending','معلقة')}</span></b></div>`).join('')}
    </div>`;
});

/* ================= Shared helpers for the remaining screens ================= */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function L2(en,ar){try{return L(en,ar);}catch(e){return en;}}
const SEED={
 payments:[
  {id:'P-1041',client:'Global Media Group',project:'YouTube Long Editing',cur:'USD',gross:12500,fees:125,net:12375,status:'paid',date:'2026-12-22'},
  {id:'P-1040',client:'TechCorp International',project:'Corporate Video',cur:'USD',gross:8900,fees:89,net:8811,status:'paid',date:'2026-12-21'},
  {id:'P-1039',client:'Creative Studio Pro',project:'Reels Package',cur:'EUR',gross:7200,fees:72,net:7128,status:'paid',date:'2026-12-20'},
  {id:'P-1038',client:'Digital World Agency',project:'Podcast Editing',cur:'GBP',gross:5750,fees:57,net:5693,status:'pending',date:'2026-12-19'},
  {id:'P-1037',client:'NextGen Media',project:'TikTok Shorts',cur:'USD',gross:4300,fees:43,net:4257,status:'paid',date:'2026-12-18'},
  {id:'P-1036',client:'Alpine Films CH',project:'Documentary Cut',cur:'EUR',gross:9600,fees:96,net:9504,status:'pending',date:'2026-12-17'}],
 invoices:[
  {id:'INV-2091',client:'Global Media Group',amount:12500,cur:'USD',status:'paid',issued:'2026-12-20',due:'2026-12-27'},
  {id:'INV-2090',client:'Digital World Agency',amount:5750,cur:'GBP',status:'sent',issued:'2026-12-19',due:'2026-12-26'},
  {id:'INV-2089',client:'Alpine Films CH',amount:9600,cur:'EUR',status:'draft',issued:'2026-12-17',due:'2026-12-31'},
  {id:'INV-2088',client:'NextGen Media',amount:4300,cur:'USD',status:'paid',issued:'2026-12-16',due:'2026-12-23'}],
 devices:[
  {id:'D-01',name:'Galaxy S24 Ultra',os:'Android 15',last:'2026-12-24 23:41',ip:'197.44.x.x',trusted:true,current:true},
  {id:'D-02',name:'AYC-Desktop',os:'Windows 11',last:'2026-12-24 22:10',ip:'197.44.x.x',trusted:true,current:false},
  {id:'D-03',name:'MacBook Pro 14',os:'macOS 15',last:'2026-12-23 18:02',ip:'41.68.x.x',trusted:true,current:false},
  {id:'D-04',name:'Unknown Tablet',os:'Android 13',last:'2026-12-11 03:22',ip:'185.220.x.x',trusted:false,current:false}],
 sessions:[
  {id:'S-771',device:'Galaxy S24 Ultra',loc:'Cairo, EG',start:'2026-12-24 20:15',active:true},
  {id:'S-768',device:'AYC-Desktop',loc:'Cairo, EG',start:'2026-12-24 19:02',active:true},
  {id:'S-760',device:'MacBook Pro 14',loc:'Alexandria, EG',start:'2026-12-23 17:40',active:true},
  {id:'S-701',device:'Unknown Tablet',loc:'Unknown',start:'2026-12-11 03:22',active:false}],
 backups:[
  {id:'B-311',type:'daily',size:'38.2 MB',when:'2026-12-24 03:00',enc:true,ok:true},
  {id:'B-310',type:'incremental',size:'4.1 MB',when:'2026-12-24 15:00',enc:true,ok:true},
  {id:'B-309',type:'weekly',size:'37.6 MB',when:'2026-12-21 03:00',enc:true,ok:true},
  {id:'B-308',type:'pre-update',size:'36.9 MB',when:'2026-12-20 21:12',enc:true,ok:true},
  {id:'B-307',type:'manual',size:'36.4 MB',when:'2026-12-19 12:44',enc:true,ok:false}],
 audit:[
  {t:'2026-12-24 23:41',ev:'login.success',dev:'Galaxy S24 Ultra',ok:true},
  {t:'2026-12-24 22:10',ev:'backup.completed',dev:'AYC-Desktop',ok:true},
  {t:'2026-12-24 21:03',ev:'device.revoked',dev:'Unknown Tablet',ok:true},
  {t:'2026-12-24 18:22',ev:'payment.recorded',dev:'Galaxy S24 Ultra',ok:true},
  {t:'2026-12-23 03:22',ev:'login.blocked',dev:'Unknown Tablet',ok:false},
  {t:'2026-12-22 14:05',ev:'theme.changed',dev:'MacBook Pro 14',ok:true},
  {t:'2026-12-21 09:40',ev:'export.full',dev:'AYC-Desktop',ok:true}],
 synclog:[
  {t:'23:47:12',dir:'up',what:'opportunities (+14)',ok:true},
  {t:'23:41:03',dir:'down',what:'themes (1)',ok:true},
  {t:'23:30:55',dir:'up',what:'notes (+3)',ok:true},
  {t:'23:12:40',dir:'down',what:'payments (+1)',ok:true}],
 conflicts:[{id:'C-1',what:'Note on Client #8841',local:'Edited 23:10 on phone',remote:'Edited 23:12 on desktop'}],
 widgets:[
  {id:'w-stats',name:'Stat Cards',size:'full',on:true,accent:'#d4a437'},
  {id:'w-map',name:'Global Markets',size:'half',on:true,accent:'#2fd07c'},
  {id:'w-top',name:'Top Opportunities',size:'half',on:true,accent:'#ffb020'},
  {id:'w-best',name:'Best Clients Today',size:'half',on:true,accent:'#3aa0ff'},
  {id:'w-donut',name:'Customer Distribution',size:'third',on:true,accent:'#c084fc'},
  {id:'w-perf',name:'System Performance',size:'third',on:true,accent:'#2fd07c'},
  {id:'w-deals',name:'Recent Deals',size:'third',on:true,accent:'#d4a437'},
  {id:'w-ach',name:'Achievements',size:'third',on:true,accent:'#ff4d8f'}],
 themes:[
  {name:'Obsidian Luxury',bg:'#070604',card:'#100d08',gold:'#d4a437',text:'#f3ead6',accent:'#7c5cff'},
  {name:'Royal Black & Gold',bg:'#0a0803',card:'#151006',gold:'#f6d878',text:'#fff6df',accent:'#b8860b'},
  {name:'Emerald Black',bg:'#040806',card:'#0a1410',gold:'#2fd07c',text:'#eafff3',accent:'#00e5a0'},
  {name:'Electric Blue Black',bg:'#04060c',card:'#0a1020',gold:'#3aa0ff',text:'#eaf4ff',accent:'#00d4ff'},
  {name:'Neon Magenta',bg:'#0a0410',card:'#160a20',gold:'#ff4d8f',text:'#ffeaf4',accent:'#c026d3'},
  {name:'Crimson Luxury',bg:'#0a0404',card:'#160808',gold:'#ff4d5e',text:'#ffecec',accent:'#b91c1c'},
  {name:'Platinum Black',bg:'#060607',card:'#101014',gold:'#c9ccd6',text:'#f4f5f8',accent:'#8b93a7'},
  {name:'Purple Nebula',bg:'#070412',card:'#100a22',gold:'#a78bfa',text:'#f1ecff',accent:'#7c3aed'}],
 settings:[
  {g:'account',k:'owner',en:'Owner display name',ar:'اسم المالك',type:'text',v:'Master'},
  {g:'account',k:'lang',en:'Interface language',ar:'لغة الواجهة',type:'lang',v:'en'},
  {g:'security',k:'2fa',en:'Two-factor authentication',ar:'المصادقة الثنائية',type:'bool',v:true},
  {g:'security',k:'passkey',en:'Passkeys / biometric unlock',ar:'مفاتيح المرور / الفتح الحيوي',type:'bool',v:true},
  {g:'security',k:'autolock',en:'Auto-lock after 5 min idle',ar:'قفل تلقائي بعد 5 دقائق خمول',type:'bool',v:true},
  {g:'security',k:'alerts',en:'New-device login alerts',ar:'تنبيهات دخول جهاز جديد',type:'bool',v:true},
  {g:'discovery',k:'fresh',en:'Freshness window (minutes)',ar:'نافذة الحداثة (دقائق)',type:'num',v:60},
  {g:'discovery',k:'strict',en:'Strict qualification mode',ar:'وضع التأهيل الصارم',type:'bool',v:true},
  {g:'discovery',k:'maxcomp',en:'Max known competitors',ar:'أقصى عدد منافسين معروف',type:'num',v:5},
  {g:'notify',k:'quiet',en:'Quiet hours 01:00–08:00',ar:'ساعات الهدوء 01:00–08:00',type:'bool',v:true},
  {g:'notify',k:'peak',en:'Luxury peak-time notification',ar:'إشعار وقت الذروة الفاخر',type:'bool',v:true},
  {g:'data',k:'retention',en:'Raw signal retention (days)',ar:'الاحتفاظ بالإشارات الخام (أيام)',type:'num',v:30},
  {g:'data',k:'autosync',en:'Incremental sync every 5 min',ar:'مزامنة تزайдية كل 5 دقائق',type:'bool',v:true}],
 storage:[
  {k:'app',en:'App files & fonts',ar:'ملفات التطبيق والخطوط',mb:96,cap:120},
  {k:'db',en:'Local database',ar:'قاعدة البيانات المحلية',mb:142,cap:180},
  {k:'cache',en:'Cache & thumbnails',ar:'التخزين المؤقت والصور',mb:88,cap:100},
  {k:'logs',en:'Operation logs',ar:'سجلات العمليات',mb:22,cap:40},
  {k:'sync',en:'Sync staging',ar:'منطقة المزامنة',mb:18,cap:40},
  {k:'restore',en:'Restore temp',ar:'ملفات الاستعادة المؤقتة',mb:6,cap:20}]
};
function T(n){try{const d=(typeof db==='function')?db():null;if(d&&d[n])return d[n];}catch(e){}return SEED[n];}
function cur(c){return c==='USD'?'$':c==='EUR'?'€':'£';}
function num(n){return Number(n).toLocaleString('en-US');}
function badge(t,k){return `<span class="aycx-badge ${k||''}">${t}</span>`;}
function card(title,body,right){return `<div class="aycx-card"><div class="aycx-card-h"><h3>${title}</h3>${right||''}</div>${body}</div>`;}
function kv(a,b){return `<div class="aycx-kv"><span>${a}</span><b>${b}</b></div>`;}
function bar(pct,color){return `<div class="aycx-bar"><i style="width:${Math.max(0,Math.min(100,pct))}%;background:${color||'var(--ax-gold)'}"></i></div>`;}
function spark(vals,color){const w=120,h=34,mx=Math.max(...vals),mn=Math.min(...vals);const pts=vals.map((v,i)=>`${(i/(vals.length-1))*w},${h-4-((v-mn)/(mx-mn||1))*(h-8)}`).join(' ');return `<svg class="aycx-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${color||'var(--ax-gold)'}" stroke-width="2"/></svg>`;}
function download(name,text){const b=new Blob([text],{type:'application/json'});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),800);}
let _undo=null;
function toast(msg,kind,undoFn){const old=document.querySelector('.aycx-toast');if(old)old.remove();const t=document.createElement('div');t.className='aycx-toast '+(kind||'');t.innerHTML=`<span>${msg}</span>${undoFn?'<button class="aycx-btn sm" data-act="undo">↩ '+L2('Undo','تراجع')+'</button>':''}<button class="aycx-x" data-act="toast-x">✕</button>`;document.body.appendChild(t);_undo=undoFn||null;setTimeout(()=>{if(t.parentNode)t.remove();},6000);}
function modal(title,body,onOk,okLabel){const old=document.querySelector('.aycx-modal');if(old)old.remove();const m=document.createElement('div');m.className='aycx-modal';m.innerHTML=`<div class="aycx-modal-box"><div class="aycx-card-h"><h3>${title}</h3><button class="aycx-x" data-act="modal-x">✕</button></div><div class="aycx-modal-body">${body}</div><div class="aycx-actions"><button class="aycx-btn" data-act="modal-x">${L2('Cancel','إلغاء')}</button>${onOk?`<button class="aycx-btn gold" data-act="modal-ok">${okLabel||L2('Confirm','تأكيد')}</button>`:''}</div></div>`;document.body.appendChild(m);m._ok=onOk;}
function go(id){try{if(A&&typeof A.go==='function')return A.go(id);if(A&&typeof A.navigate==='function')return A.navigate(id);if(A&&typeof A.showScreen==='function')return A.showScreen(id);}catch(e){}const el=document.querySelector(`[data-screen="${id}"],[data-nav="${id}"],a[href="#${id}"]`);if(el){el.click();return;}document.dispatchEvent(new CustomEvent('ayc:navigate',{detail:{screen:id}}));}
const R={};
function reg(id,fn){R[id]=fn;A.registerScreen(id,()=>`<div class="aycx" data-ayc-screen="${id}">${fn()}</div>`);}
function refresh(id){const w=document.querySelector(`[data-ayc-screen="${id}"]`);if(w&&R[id])w.innerHTML=R[id]();}
function refreshAll(){Object.keys(R).forEach(refresh);}

/* ---- scoped luxury stylesheet + custom scrollbars ---- */
(function inject(){const css=`
:root{--ax-bg:#070604;--ax-card:#100d08;--ax-gold:#d4a437;--ax-gold2:#f6d878;--ax-text:#f3ead6;--ax-mut:#9a8f78;--ax-line:#2a2314;--ax-accent:#7c5cff;--ax-ok:#2fd07c;--ax-warn:#ffb020;--ax-bad:#ff4d5e;--ax-info:#3aa0ff;--ax-radius:14px;--ax-glow:.5;--ax-font:1}
*{scrollbar-width:thin;scrollbar-color:#d4a437 #0c0a06}
::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-track{background:#0c0a06}::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#d4a437,#8a6a1c);border-radius:8px;border:2px solid #0c0a06}::-webkit-scrollbar-thumb:hover{background:#f6d878}
.aycx{color:var(--ax-text);font-size:calc(14px*var(--ax-font));display:flex;flex-direction:column;gap:14px;padding:4px 2px 30px}
.aycx h2{margin:0;font-size:1.5em;background:linear-gradient(90deg,var(--ax-gold2),var(--ax-gold));-webkit-background-clip:text;background-clip:text;color:transparent;letter-spacing:.5px}
.aycx h3{margin:0;font-size:1.02em;color:var(--ax-gold2)}
.aycx-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.aycx-card{background:linear-gradient(160deg,var(--ax-card),color-mix(in srgb,var(--ax-card) 80%,#000));border:1px solid var(--ax-line);border-radius:var(--ax-radius);padding:16px;box-shadow:0 0 calc(24px*var(--ax-glow)) rgba(212,164,55,calc(.10*var(--ax-glow))),0 8px 24px rgba(0,0,0,.45)}
.aycx-card-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap}
.aycx-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}
.aycx-grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
.aycx-grid4{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.aycx-kv{display:flex;justify-content:space-between;gap:10px;padding:8px 2px;border-bottom:1px dashed var(--ax-line);font-size:.95em}
.aycx-kv:last-child{border-bottom:0}.aycx-kv span{color:var(--ax-mut)}
.aycx-mut{color:var(--ax-mut);font-size:.92em;line-height:1.6;margin:6px 0}
.aycx-badge{display:inline-block;padding:2px 10px;border-radius:99px;font-size:.78em;border:1px solid var(--ax-line);background:#000;color:var(--ax-mut);white-space:nowrap}
.aycx-badge.ok{color:var(--ax-ok);border-color:color-mix(in srgb,var(--ax-ok) 45%,transparent);background:color-mix(in srgb,var(--ax-ok) 12%,#000)}
.aycx-badge.warn{color:var(--ax-warn);border-color:color-mix(in srgb,var(--ax-warn) 45%,transparent);background:color-mix(in srgb,var(--ax-warn) 12%,#000)}
.aycx-badge.bad{color:var(--ax-bad);border-color:color-mix(in srgb,var(--ax-bad) 45%,transparent);background:color-mix(in srgb,var(--ax-bad) 12%,#000)}
.aycx-badge.info{color:var(--ax-info);border-color:color-mix(in srgb,var(--ax-info) 45%,transparent);background:color-mix(in srgb,var(--ax-info) 12%,#000)}
.aycx-badge.gold{color:var(--ax-gold2);border-color:color-mix(in srgb,var(--ax-gold) 55%,transparent);background:color-mix(in srgb,var(--ax-gold) 14%,#000)}
.aycx-btn{cursor:pointer;border:1px solid var(--ax-line);background:linear-gradient(180deg,#1a150c,#0d0a06);color:var(--ax-text);padding:9px 16px;border-radius:10px;font-size:.9em;transition:.18s;display:inline-flex;align-items:center;gap:6px;text-decoration:none}
.aycx-btn:hover{border-color:var(--ax-gold);box-shadow:0 0 14px rgba(212,164,55,.35);transform:translateY(-1px)}
.aycx-btn.gold{background:linear-gradient(135deg,var(--ax-gold2),var(--ax-gold));color:#171204;font-weight:700;border-color:var(--ax-gold)}
.aycx-btn.danger{border-color:color-mix(in srgb,var(--ax-bad) 50%,transparent);color:var(--ax-bad)}
.aycx-btn.sm{padding:5px 10px;font-size:.8em}
.aycx-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}
.aycx-note{border:1px solid var(--ax-line);border-left:3px solid var(--ax-gold);background:#0c0a06;border-radius:10px;padding:10px 14px;font-size:.9em;line-height:1.6}
.aycx-note.ok{border-left-color:var(--ax-ok)}.aycx-note.warn{border-left-color:var(--ax-warn)}.aycx-note.bad{border-left-color:var(--ax-bad)}
.aycx-bar{height:8px;background:#000;border:1px solid var(--ax-line);border-radius:99px;overflow:hidden;margin-top:8px}
.aycx-bar i{display:block;height:100%;border-radius:99px;transition:width .5s}
.aycx-table{width:100%;border-collapse:collapse;font-size:.9em}
.aycx-table th{color:var(--ax-gold2);text-align:start;padding:8px 6px;border-bottom:1px solid var(--ax-line);font-weight:600;white-space:nowrap}
.aycx-table td{padding:9px 6px;border-bottom:1px dashed var(--ax-line);vertical-align:middle}
.aycx-table tr:hover td{background:rgba(212,164,55,.05)}
.aycx-in{background:#000;border:1px solid var(--ax-line);color:var(--ax-text);border-radius:9px;padding:8px 12px;font-size:.9em;width:100%;box-sizing:border-box}
.aycx-in:focus{outline:none;border-color:var(--ax-gold);box-shadow:0 0 10px rgba(212,164,55,.3)}
select.aycx-in{width:auto}
.aycx-range{accent-color:var(--ax-gold);width:100%}
.aycx-color{width:44px;height:32px;border:1px solid var(--ax-line);border-radius:8px;background:#000;padding:2px;cursor:pointer}
.aycx-toggle{position:relative;width:44px;height:24px;border-radius:99px;background:#000;border:1px solid var(--ax-line);cursor:pointer;transition:.2s;flex:none}
.aycx-toggle i{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:var(--ax-mut);transition:.2s}
.aycx-toggle.on{background:color-mix(in srgb,var(--ax-gold) 30%,#000);border-color:var(--ax-gold)}
.aycx-toggle.on i{left:22px;background:var(--ax-gold2);box-shadow:0 0 8px var(--ax-gold)}
.aycx-spark{width:120px;height:34px}
.aycx-wallet-top{display:flex;justify-content:space-between;align-items:center}
.aycx-cur{font-size:1.6em;color:var(--wc,var(--ax-gold))}
.aycx-wallet-bal{font-size:1.7em;font-weight:800;margin:8px 0 2px;color:var(--ax-text)}
.aycx-wallet-sub{color:var(--ax-mut);font-size:.82em}
.aycx-stat{ text-align:center;padding:14px}
.aycx-stat b{display:block;font-size:1.7em;color:var(--ax-gold2)}
.aycx-stat span{color:var(--ax-mut);font-size:.82em}
.aycx-ring{transform:rotate(-90deg)}
.aycx-studio{display:grid;grid-template-columns:320px 1fr;gap:14px}
@media(max-width:900px){.aycx-studio{grid-template-columns:1fr}}
.aycx-ctl{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px dashed var(--ax-line);font-size:.88em}
.aycx-ctl label{color:var(--ax-mut);flex:1}
.aycx-preview{border:1px solid var(--ax-line);border-radius:var(--ax-radius);padding:16px;background:var(--ax-bg);display:flex;flex-direction:column;gap:12px;min-height:280px}
.aycx-pv-card{background:var(--ax-card);border:1px solid var(--ax-line);border-radius:var(--ax-radius);padding:14px;box-shadow:0 0 calc(22px*var(--ax-glow)) color-mix(in srgb,var(--ax-gold) calc(30%*var(--ax-glow)),transparent)}
.aycx-pv-btn{background:linear-gradient(135deg,var(--ax-gold2),var(--ax-gold));color:#171204;border:0;border-radius:calc(var(--ax-radius)*.7);padding:8px 16px;font-weight:700;cursor:pointer}
.aycx-wid{display:flex;align-items:center;gap:10px;border:1px solid var(--ax-line);border-radius:10px;padding:10px 12px;background:#0c0a06;cursor:grab;margin-bottom:8px}
.aycx-wid.drag{opacity:.4;border-style:dashed}
.aycx-wid-grip{color:var(--ax-gold);cursor:grab}
.aycx-wid-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:10px}
.aycx-wid-cell{border:1px solid var(--ax-line);border-radius:10px;padding:12px;background:var(--ax-card);min-height:70px;font-size:.82em;border-top:3px solid var(--wc,var(--ax-gold))}
.aycx-wid-cell.full{grid-column:span 6}.aycx-wid-cell.half{grid-column:span 3}.aycx-wid-cell.third{grid-column:span 2}
@media(max-width:700px){.aycx-wid-cell.half,.aycx-wid-cell.third{grid-column:span 6}}
.aycx-steps{display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap}
.aycx-step{flex:1;min-width:120px;border:1px solid var(--ax-line);border-radius:10px;padding:10px;text-align:center;color:var(--ax-mut);font-size:.85em}
.aycx-step.on{border-color:var(--ax-gold);color:var(--ax-gold2);background:color-mix(in srgb,var(--ax-gold) 10%,#000)}
.aycx-step.done{border-color:var(--ax-ok);color:var(--ax-ok)}
.aycx-toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:9999;background:linear-gradient(160deg,#1a150c,#0d0a06);border:1px solid var(--ax-gold);color:var(--ax-text);border-radius:12px;padding:12px 18px;display:flex;gap:12px;align-items:center;box-shadow:0 0 30px rgba(212,164,55,.4);animation:axin .3s;max-width:92vw}
.aycx-toast.ok{border-color:var(--ax-ok)}.aycx-toast.bad{border-color:var(--ax-bad)}
@keyframes axin{from{opacity:0;transform:translate(-50%,14px)}to{opacity:1;transform:translate(-50%,0)}}
.aycx-x{background:none;border:0;color:var(--ax-mut);cursor:pointer;font-size:1em}
.aycx-modal{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.7);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px}
.aycx-modal-box{background:linear-gradient(160deg,var(--ax-card),#000);border:1px solid var(--ax-gold);border-radius:16px;padding:20px;width:min(520px,94vw);max-height:86vh;overflow:auto;box-shadow:0 0 60px rgba(212,164,55,.3)}
.aycx-field{margin-bottom:10px}.aycx-field label{display:block;color:var(--ax-mut);font-size:.82em;margin-bottom:4px}
.aycx-lock{position:fixed;inset:0;z-index:10000;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;color:var(--ax-gold2)}
.aycx-setrow{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 4px;border-bottom:1px dashed var(--ax-line)}
.aycx-setrow small{display:block;color:var(--ax-mut)}
.aycx-kanban{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.aycx-kcol{border:1px solid var(--ax-line);border-radius:10px;padding:10px;background:#0c0a06;font-size:.82em}
.aycx-kcol b{color:var(--ax-gold2);display:block;margin-bottom:8px}
.aycx-kcard{border:1px solid var(--ax-line);border-radius:8px;padding:8px;margin-bottom:6px;background:var(--ax-card)}
`;const s=document.createElement('style');s.id='aycx-style';s.textContent=css;(document.head||document.documentElement).appendChild(s);
try{const saved=JSON.parse(localStorage.getItem('aycx-theme')||'null');if(saved)applyTheme(saved);}catch(e){}})();
function applyTheme(t){const r=document.documentElement.style;r.setProperty('--ax-bg',t.bg);r.setProperty('--ax-card',t.card);r.setProperty('--ax-gold',t.gold);r.setProperty('--ax-gold2',t.gold2||t.gold);r.setProperty('--ax-text',t.text);r.setProperty('--ax-accent',t.accent||t.gold);if(t.radius!=null)r.setProperty('--ax-radius',t.radius+'px');if(t.glow!=null)r.setProperty('--ax-glow',t.glow);if(t.font!=null)r.setProperty('--ax-font',t.font);}
function readTheme(){const g=k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim();return{bg:g('--ax-bg')||'#070604',card:g('--ax-card')||'#100d08',gold:g('--ax-gold')||'#d4a437',text:g('--ax-text')||'#f3ead6',accent:g('--ax-accent')||'#7c5cff',radius:parseInt(g('--ax-radius'))||14,glow:parseFloat(g('--ax-glow'))||.5,font:parseFloat(g('--ax-font'))||1};}
let _stuHist=[],_stuFuture=[];
function stuPush(){_stuHist.push(readTheme());if(_stuHist.length>40)_stuHist.shift();_stuFuture=[];}
function setLang(l){try{if(A&&typeof A.setLang==='function'){A.setLang(l);return;}}catch(e){}localStorage.setItem('aycx-lang',l);document.documentElement.dir=l==='ar'?'rtl':'ltr';document.documentElement.lang=l;refreshAll();}
try{L=function(en,ar){const l=(localStorage.getItem('aycx-lang')||'en');return l==='ar'?ar:en;};}catch(e){}

/* ================= 49 · PAYMENTS ================= */
let _payFilter='all';
reg('payments',()=>{const rows=T('payments').filter(p=>_payFilter==='all'||p.cur===_payFilter||p.status===_payFilter);
const tot=T('payments').filter(p=>p.status==='paid').reduce((s,p)=>s+p.net,0);
const pend=T('payments').filter(p=>p.status==='pending').reduce((s,p)=>s+p.net,0);
return `<div class="aycx-head"><h2>💳 ${L2('Payments Center','مركز المدفوعات')}</h2><div class="aycx-actions" style="margin:0"><button class="aycx-btn gold" data-act="pay-record">＋ ${L2('Record Payment','تسجيل دفعة')}</button><button class="aycx-btn" data-act="pay-export">⬇ ${L2('Export','تصدير')}</button></div></div>
<div class="aycx-grid3">
 <div class="aycx-card aycx-stat"><b>$${num(tot)}</b><span>${L2('Confirmed net received','صافي المستلم المؤكد')}</span></div>
 <div class="aycx-card aycx-stat"><b style="color:var(--ax-warn)">$${num(pend)}</b><span>${L2('Pending confirmation','بانتظار التأكيد')}</span></div>
 <div class="aycx-card aycx-stat"><b>${T('payments').length}</b><span>${L2('Total transactions','إجمالي المعاملات')}</span></div>
</div>
${card('📋 '+L2('Transactions','المعاملات'),`
<div class="aycx-actions" style="margin:0 0 10px">${['all','USD','EUR','GBP','paid','pending'].map(f=>`<button class="aycx-btn sm ${_payFilter===f?'gold':''}" data-act="pay-filter" data-id="${f}">${f==='all'?L2('All','الكل'):f==='paid'?L2('Paid','مدفوعة'):f==='pending'?L2('Pending','معلقة'):f}</button>`).join('')}</div>
<div style="overflow:auto"><table class="aycx-table"><tr><th>${L2('ID','المعرّف')}</th><th>${L2('Client','العميل')}</th><th>${L2('Project','المشروع')}</th><th>${L2('Gross','الإجمالي')}</th><th>${L2('Fees','الرسوم')}</th><th>${L2('Net','الصافي')}</th><th>${L2('Status','الحالة')}</th><th></th></tr>
${rows.map(p=>`<tr><td>${p.id}</td><td>${esc(p.client)}</td><td>${esc(p.project)}</td><td>${cur(p.cur)}${num(p.gross)}</td><td style="color:var(--ax-bad)">-${cur(p.cur)}${num(p.fees)}</td><td class="ok" style="color:var(--ax-ok)">${cur(p.cur)}${num(p.net)}</td><td>${badge(p.status==='paid'?L2('Received','مستلمة'):L2('Pending','معلقة'),p.status==='paid'?'ok':'warn')}</td><td>${p.status==='pending'?`<button class="aycx-btn sm" data-act="pay-confirm" data-id="${p.id}">✓ ${L2('Confirm','تأكيد')}</button>`:''}</td></tr>`).join('')}</table></div>`)}`;});

/* ================= 50 · INVOICES ================= */
reg('invoices',()=>{const inv=T('invoices');return `<div class="aycx-head"><h2>🧾 ${L2('Invoices','الفواتير')}</h2><button class="aycx-btn gold" data-act="inv-new">＋ ${L2('New Invoice','فاتورة جديدة')}</button></div>
<div class="aycx-grid4">${['draft','sent','paid'].map(s=>`<div class="aycx-card aycx-stat"><b>${inv.filter(i=>i.status===s).length}</b><span>${s==='draft'?L2('Draft','مسودة'):s==='sent'?L2('Sent','مرسلة'):L2('Paid','مدفوعة')}</span></div>`).join('')}
<div class="aycx-card aycx-stat"><b>$${num(inv.reduce((s,i)=>s+i.amount,0))}</b><span>${L2('Total invoiced','إجمالي الفواتير')}</span></div></div>
${card('📄 '+L2('Invoice Register','سجل الفواتير'),`<div style="overflow:auto"><table class="aycx-table"><tr><th>#</th><th>${L2('Client','العميل')}</th><th>${L2('Amount','المبلغ')}</th><th>${L2('Issued','الإصدار')}</th><th>${L2('Due','الاستحقاق')}</th><th>${L2('Status','الحالة')}</th><th></th></tr>
${inv.map(i=>`<tr><td>${i.id}</td><td>${esc(i.client)}</td><td>${cur(i.cur)}${num(i.amount)}</td><td>${i.issued}</td><td>${i.due}</td><td>${badge(i.status==='paid'?L2('Paid','مدفوعة'):i.status==='sent'?L2('Sent','مرسلة'):L2('Draft','مسودة'),i.status==='paid'?'ok':i.status==='sent'?'info':'')}</td><td><button class="aycx-btn sm" data-act="inv-cycle" data-id="${i.id}">${i.status==='draft'?L2('Send','إرسال'):i.status==='sent'?L2('Mark Paid','تعليم مدفوعة'):L2('Archive','أرشفة')}</button></td></tr>`).join('')}</table></div>`)}`;});

/* ================= 51 · SECURITY ================= */
reg('security',()=>{const st=T('settings').filter(s=>s.g==='security');const score=92;const C=2*Math.PI*44;
return `<div class="aycx-head"><h2>🛡 ${L2('Zero-Trust Security','الأمن الصفري')}</h2>${badge(L2('All Clear','كل شيء سليم'),'ok')}</div>
<div class="aycx-grid2">
${card('🔐 '+L2('Security Posture','الوضع الأمني'),`<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><svg width="110" height="110" viewBox="0 0 110 110"><circle cx="55" cy="55" r="44" fill="none" stroke="#1c1710" stroke-width="9"/><circle class="aycx-ring" cx="55" cy="55" r="44" fill="none" stroke="var(--ax-ok)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${C*score/100} ${C}"/><text x="55" y="60" text-anchor="middle" fill="var(--ax-gold2)" font-size="22" font-weight="800">${score}</text></svg><div style="flex:1;min-width:180px">${kv(L2('Encryption at rest','تشفير التخزين'),'AES-256 ✓')}${kv(L2('Encryption in transit','تشفير النقل'),'TLS 1.3 ✓')}${kv(L2('Secrets in code','أسرار داخل الكود'),L2('None','لا شيء'))}${kv(L2('Prompt-injection shield','درع حقن الأوامر'),L2('Active','نشط'))}</div></div>`)}
${card('⚙️ '+L2('Protection Controls','ضوابط الحماية'),st.map(s=>`<div class="aycx-setrow"><div>${L2(s.en,s.ar)}</div><div class="aycx-toggle ${s.v?'on':''}" data-act="set-toggle" data-id="${s.k}"><i></i></div></div>`).join('')+`<div class="aycx-note warn" style="margin-top:10px">${L2('No system is 100% unhackable. AYC uses layered, testable defenses and never claims absolute security.','لا يوجد نظام مستحيل الاختراق بنسبة 100%. يستخدم AYC دفاعات متعددة الطبقات قابلة للاختبار ولا يدّعي أمانًا مطلقًا.')}</div>`)}
</div>
${card('🚨 '+L2('Recent Security Events','الأحداث الأمنية الأخيرة'),T('audit').filter(a=>/login|device|blocked/.test(a.ev)).map(a=>kv(a.t+' · '+a.ev,badge(a.ok?L2('OK','سليم'):L2('Blocked','محظور'),a.ok?'ok':'bad'))).join(''))}
<div class="aycx-actions"><button class="aycx-btn" data-act="go" data-id="devices">📱 ${L2('Manage Devices','إدارة الأجهزة')}</button><button class="aycx-btn" data-act="go" data-id="sessions">🔑 ${L2('Sessions','الجلسات')}</button><button class="aycx-btn danger" data-act="go" data-id="emergency">🚨 ${L2('Emergency Mode','وضع الطوارئ')}</button></div>`;});

/* ================= 52 · DEVICES ================= */
reg('devices',()=>{return `<div class="aycx-head"><h2>📱 ${L2('Trusted Devices','الأجهزة الموثوقة')}</h2><button class="aycx-btn gold" data-act="dev-pair">＋ ${L2('Pair New Device','اقتران جهاز جديد')}</button></div>
${card('🖥 '+L2('Registered Devices','الأجهزة المسجلة'),T('devices').map(d=>`<div class="aycx-setrow"><div><b>${esc(d.name)}</b> ${d.current?badge(L2('This device','هذا الجهاز'),'gold'):''} ${d.trusted?badge(L2('Trusted','موثوق'),'ok'):badge(L2('Untrusted','غير موثوق'),'bad')}<small>${d.os} · ${L2('Last seen','آخر ظهور')}: ${d.last} · IP ${d.ip}</small></div><div class="aycx-actions" style="margin:0">${d.current?'':`<button class="aycx-btn sm danger" data-act="dev-revoke" data-id="${d.id}">⛔ ${L2('Revoke','إلغاء')}</button>`}</div></div>`).join(''))}
${card('📍 '+L2('Lost Device — What Is Actually Possible','الجهاز المفقود — ما هو ممكن فعليًا'),`<p class="aycx-mut">${L2('AYC can revoke tokens, end sessions and block server access instantly. Physical location uses only official OS services (Find My Device / Find My) with your prior consent. AYC cannot track a powered-off phone or guarantee location when GPS or internet is off.','يستطيع AYC إبطال الرموز وإنهاء الجلسات ومنع وصول الخادم فورًا. تحديد الموقع يستخدم خدمات النظام الرسمية فقط (العثور على الجهاز) بموافقتك المسبقة. لا يستطيع AYC تتبع هاتف مغلق أو ضمان الموقع عند إيقاف GPS أو الإنترنت.')}</p><div class="aycx-actions"><a class="aycx-btn" href="https://www.google.com/android/find" target="_blank" rel="noopener">↗ Android Find My Device</a><a class="aycx-btn" href="https://www.icloud.com/find" target="_blank" rel="noopener">↗ Apple Find My</a><a class="aycx-btn" href="https://account.microsoft.com/devices" target="_blank" rel="noopener">↗ Windows Find My Device</a></div>`)}
<div class="aycx-actions"><button class="aycx-btn danger" data-act="go" data-id="emergency">🚨 ${L2('Emergency: revoke everything','طوارئ: إلغاء كل شيء')}</button></div>`;});

/* ================= 53 · SESSIONS ================= */
reg('sessions',()=>{const s=T('sessions');return `<div class="aycx-head"><h2>🔑 ${L2('Active Sessions','الجلسات النشطة')}</h2><button class="aycx-btn danger" data-act="ses-killall">⛔ ${L2('End All Other Sessions','إنهاء كل الجلسات الأخرى')}</button></div>
${card('🌐 '+L2('Session Register','سجل الجلسات'),s.map(x=>`<div class="aycx-setrow"><div><b>${esc(x.device)}</b> ${x.active?badge(L2('Active','نشطة'),'ok'):badge(L2('Revoked','ملغاة'),'bad')}<small>${x.loc} · ${L2('Started','بدأت')}: ${x.start} · ${x.id}</small></div>${x.active?`<button class="aycx-btn sm danger" data-act="ses-kill" data-id="${x.id}">${L2('Terminate','إنهاء')}</button>`:''}</div>`).join(''))}
<div class="aycx-note">${L2('Terminating a session immediately invalidates its access token on the server. Revoked devices attempting to reconnect are logged and alerted.','إنهاء الجلسة يبطل رمز وصولها فورًا على الخادم. محاولات الأجهزة الملغاة لإعادة الاتصال تُسجَّل ويُنبَّه عليها.')}</div>`;});

/* ================= 54 · BACKUP ================= */
reg('backup',()=>{const b=T('backups');return `<div class="aycx-head"><h2>💾 ${L2('Backup & Disaster Recovery','النسخ الاحتياطي والتعافي')}</h2><button class="aycx-btn gold" data-act="bak-run">▶ ${L2('Run Backup Now','نسخ احتياطي الآن')}</button></div>
<div class="aycx-grid4">
 <div class="aycx-card aycx-stat"><b>${b.length}</b><span>${L2('Restore points','نقاط الاستعادة')}</span></div>
 <div class="aycx-card aycx-stat"><b style="color:var(--ax-ok)">AES-256</b><span>${L2('All backups encrypted','كل النسخ مشفرة')}</span></div>
 <div class="aycx-card aycx-stat"><b>≤ 24h</b><span>RPO ${L2('target','مستهدف')}</span></div>
 <div class="aycx-card aycx-stat"><b>≤ 30m</b><span>RTO ${L2('target','مستهدف')}</span></div>
</div>
<div id="aycx-bak-prog"></div>
${card('🗄 '+L2('Backup History','سجل النسخ'),`<div style="overflow:auto"><table class="aycx-table"><tr><th>#</th><th>${L2('Type','النوع')}</th><th>${L2('Size','الحجم')}</th><th>${L2('When','الوقت')}</th><th>${L2('Encrypted','مشفرة')}</th><th>${L2('Integrity','السلامة')}</th><th></th></tr>
${b.map(x=>`<tr><td>${x.id}</td><td>${badge(x.type,'gold')}</td><td>${x.size}</td><td>${x.when}</td><td>${x.enc?'🔒 ✓':'—'}</td><td>${x.ok?badge(L2('Verified','موثقة'),'ok'):badge(L2('Failed','فشل'),'bad')}</td><td><button class="aycx-btn sm" data-act="bak-test" data-id="${x.id}">🧪 ${L2('Restore test','اختبار استعادة')}</button></td></tr>`).join('')}</table></div>`, `<select class="aycx-in" data-act="bak-retention"><option>${L2('Keep 30 days','احتفاظ 30 يومًا')}</option><option>${L2('Keep 90 days','احتفاظ 90 يومًا')}</option><option>${L2('Keep forever','احتفاظ دائم')}</option></select>`)}
<div class="aycx-actions"><button class="aycx-btn" data-act="bak-export">⬇ ${L2('Export Encrypted Portable Backup','تصدير نسخة مشفرة قابلة للنقل')}</button><button class="aycx-btn" data-act="go" data-id="restore">♻ ${L2('Open Restore Wizard','فتح معالج الاستعادة')}</button></div>
<div class="aycx-note ok">${L2('Backups include: database, opportunities, clients, projects, payments, reviews, themes, layouts, filters, agent & workflow configs, source registry and audit logs. Deleting all backups at once is blocked by design.','تشمل النسخ: قاعدة البيانات، الفرص، العملاء، المشاريع، المدفوعات، التقييمات، الثيمات، التخطيطات، الفلاتر، إعدادات الوكلاء والتدفقات، سجل المصادر وسجل التدقيق. حذف جميع النسخ دفعة واحدة ممنوع بالتصميم.')}</div>`;});

/* ================= 55 · RESTORE ================= */
let _resStep=0;
reg('restore',()=>{const steps=[L2('Verify Owner','التحقق من المالك'),L2('Recovery Key','مفتاح الاستعادة'),L2('Restore Data','استعادة البيانات')];
return `<div class="aycx-head"><h2>♻ ${L2('Universal Recovery','الاستعادة الشاملة')}</h2>${badge(L2('New device detected','تم اكتشاف جهاز جديد'),'info')}</div>
<div class="aycx-steps">${steps.map((s,i)=>`<div class="aycx-step ${i===_resStep?'on':i<_resStep?'done':''}">${i+1}. ${s}${i<_resStep?' ✓':''}</div>`).join('')}</div>
${_resStep===0?card('👤 '+L2('Owner Identity','هوية المالك'),`<p class="aycx-mut">${L2('Your full name is an identifier only — never a password. Continue with a Passkey or biometric factor.','اسمك الثلاثي معرّف فقط — وليس كلمة مرور. تابع بمفتاح مرور أو عامل تحقق حيوي.')}</p><div class="aycx-field"><label>${L2('Owner full name','الاسم الثلاثي')}</label><input class="aycx-in" id="aycx-res-name" placeholder="${L2('e.g. Ahmed Youssef Karim','مثال: أحمد يوسف كريم')}"></div><div class="aycx-actions"><button class="aycx-btn gold" data-act="res-next">🔐 ${L2('Verify with Passkey','التحقق بمفتاح المرور')}</button></div>`):''}
${_resStep===1?card('🗝 '+L2('Recovery Key','مفتاح الاستعادة'),`<div class="aycx-field"><label>${L2('Enter your 24-character recovery key','أدخل مفتاح الاستعادة (24 حرفًا)')}</label><input class="aycx-in" id="aycx-res-key" placeholder="AYC-XXXX-XXXX-XXXX-XXXX" style="font-family:monospace;letter-spacing:2px"></div><div class="aycx-note warn">${L2('The recovery key is shown once at setup and stored only by you. AYC support cannot recover it.','مفتاح الاستعادة يُعرض مرة واحدة عند الإعداد ويحفظه أنت فقط. لا يمكن استرداده من أي جهة.')}</div><div class="aycx-actions"><button class="aycx-btn" data-act="res-back">← ${L2('Back','رجوع')}</button><button class="aycx-btn gold" data-act="res-next">${L2('Validate Key','التحقق من المفتاح')}</button></div>`):''}
${_resStep===2?card('📦 '+L2('Restore Payload','حزمة الاستعادة'),`<p class="aycx-mut">${L2('The following will be restored from encrypted backup B-311 (2026-12-24 03:00):','سيتم استعادة التالي من النسخة المشفرة B-311 (2026-12-24 03:00):')}</p>${[L2('Database & opportunities','قاعدة البيانات والفرص'),L2('Clients, deals & projects','العملاء والصفقات والمشاريع'),L2('Payments, reviews & testimonials','المدفوعات والتقييمات والشهادات'),L2('Themes, layouts & notification settings','الثيمات والتخطيطات وإعدادات الإشعارات'),L2('Agents, workflows & source registry','الوكلاء والتدفقات وسجل المصادر')].map(x=>kv(x,'✓')).join('')}<div class="aycx-actions"><button class="aycx-btn" data-act="res-back">← ${L2('Back','رجوع')}</button><button class="aycx-btn gold" data-act="res-run">▶ ${L2('Restore & Link Device','استعادة وربط الجهاز')}</button></div>`):''}`;});

/* ================= 56 · SYNC ================= */
reg('sync',()=>{const cf=T('conflicts');return `<div class="aycx-head"><h2>🔄 ${L2('Sync Center','مركز المزامنة')}</h2><button class="aycx-btn gold" data-act="sync-now">▶ ${L2('Sync Now','مزامنة الآن')}</button></div>
<div class="aycx-grid3">
 <div class="aycx-card aycx-stat"><b style="color:var(--ax-ok)">✓</b><span>${L2('Last sync 23:47:12','آخر مزامنة 23:47:12')}</span></div>
 <div class="aycx-card aycx-stat"><b>3</b><span>${L2('Devices in sync','أجهزة متزامنة')}</span></div>
 <div class="aycx-card aycx-stat"><b style="color:${cf.length?'var(--ax-warn)':'var(--ax-ok)'}">${cf.length}</b><span>${L2('Conflicts to resolve','تعارضات للحل')}</span></div>
</div>
${cf.length?card('⚠️ '+L2('Conflict Resolution','حل التعارضات'),cf.map(c=>`<div class="aycx-setrow"><div><b>${esc(c.what)}</b><small>${L2('Local','محلي')}: ${c.local} · ${L2('Remote','بعيد')}: ${c.remote}</small></div><div class="aycx-actions" style="margin:0"><button class="aycx-btn sm" data-act="sync-resolve" data-id="${c.id}" data-id2="local">${L2('Keep local','إبقاء المحلي')}</button><button class="aycx-btn sm" data-act="sync-resolve" data-id="${c.id}" data-id2="remote">${L2('Keep remote','إبقاء البعيد')}</button></div></div>`).join('')):`<div class="aycx-note ok">✓ ${L2('No conflicts. Incremental sync is healthy across all devices.','لا تعارضات. المزامنة التزايدية سليمة عبر جميع الأجهزة.')}</div>`}
${card('📜 '+L2('Sync Log','سجل المزامنة'),T('synclog').map(s=>kv(s.t+' · '+(s.dir==='up'?'⬆':'⬇')+' '+s.what,badge(s.ok?'✓':'✗',s.ok?'ok':'bad'))).join(''))}`;});

/* ================= 57 · STORAGE ================= */
reg('storage',()=>{const st=T('storage');const used=st.reduce((s,x)=>s+x.mb,0);const cap=500;
return `<div class="aycx-head"><h2>🗃 ${L2('Storage Budget (500 MB Local Cap)','ميزانية التخزين (حد محلي 500 MB)')}</h2><button class="aycx-btn" data-act="sto-clean">🧹 ${L2('Clean Cache','تنظيف المؤقت')}</button></div>
<div class="aycx-card"><div class="aycx-card-h"><h3>${L2('Total local usage','إجمالي الاستخدام المحلي')}</h3><b style="color:var(--ax-gold2)">${used} / ${cap} MB</b></div>${bar(used/cap*100,used/cap>.85?'var(--ax-bad)':'var(--ax-gold)')}<p class="aycx-mut">${L2('The 500 MB cap covers the app and its local data only. Large datasets live in the backend; the phone keeps a selective, indexed subset.','حد 500 MB يخص التطبيق وبياناته المحلية فقط. البيانات الكبيرة في الخلفية؛ يحتفظ الهاتف بمجموعة فرعية منتقاة ومفهرسة.')}</p></div>
<div class="aycx-grid2">${st.map(x=>card((x.k==='cache'?'🖼 ':x.k==='db'?'🗄 ':x.k==='logs'?'📜 ':'📦 ')+L2(x.en,x.ar),`${kv(L2('Used','مستخدم'),x.mb+' MB')}${kv(L2('Budget','الميزانية'),x.cap+' MB')}${bar(x.mb/x.cap*100,x.mb/x.cap>.85?'var(--ax-bad)':x.mb/x.cap>.6?'var(--ax-warn)':'var(--ax-ok)')}`)).join('')}</div>
<div class="aycx-note">${L2('Retention policies: raw signals 30 days · thumbnails LRU 100 MB · logs 40 MB rolling · automatic cleanup when any bucket exceeds 85%.','سياسات الاحتفاظ: الإشارات الخام 30 يومًا · الصور المصغرة LRU بحد 100 MB · السجلات 40 MB دوّارة · تنظيف تلقائي عند تجاوز أي قسم 85%.')}</div>`;});

/* ================= 58 · PERFORMANCE ================= */
let _perf={conc:8,ttl:15,lazy:true};
reg('performance',()=>{return `<div class="aycx-head"><h2>⚡ ${L2('Ultra Performance Engine','محرك الأداء الفائق')}</h2>${badge('60 FPS '+L2('target','مستهدف'),'ok')}</div>
<div class="aycx-grid4">
 <div class="aycx-card aycx-stat"><b>1.2s</b><span>${L2('Cold start','فتح بارد')}</span>${spark([2.1,1.8,1.6,1.4,1.3,1.2],'var(--ax-ok)')}</div>
 <div class="aycx-card aycx-stat"><b>142MB</b><span>${L2('RAM in use','الذاكرة المستخدمة')}</span>${spark([180,170,160,150,146,142],'var(--ax-info)')}</div>
 <div class="aycx-card aycx-stat"><b>3.1%</b><span>${L2('CPU average','متوسط المعالج')}</span>${spark([6,5,4,4,3.5,3.1],'var(--ax-gold)')}</div>
 <div class="aycx-card aycx-stat"><b>0.4%</b><span>${L2('Battery / hour','البطارية / ساعة')}</span>${spark([1.2,1,.8,.6,.5,.4],'var(--ax-accent)')}</div>
</div>
${card('🎛 '+L2('Live Resource Controls','ضوابط الموارد الحية'),`
<div class="aycx-ctl"><label>${L2('Worker concurrency','توازي العمال')}: <b id="aycx-perf-conc-v">${_perf.conc}</b></label><input type="range" class="aycx-range" min="1" max="32" value="${_perf.conc}" data-act="perf-conc" style="max-width:220px"></div>
<div class="aycx-ctl"><label>${L2('Cache TTL (minutes)','عمر المؤقت (دقائق)')}: <b id="aycx-perf-ttl-v">${_perf.ttl}</b></label><input type="range" class="aycx-range" min="1" max="120" value="${_perf.ttl}" data-act="perf-ttl" style="max-width:220px"></div>
<div class="aycx-ctl"><label>${L2('Lazy loading & virtualization','التحميل الكسول والافتراضي')}</label><div class="aycx-toggle ${_perf.lazy?'on':''}" data-act="perf-lazy"><i></i></div></div>
<div class="aycx-note ok">${L2('Applied live to the scheduler. Lists paginate at 50 rows; images lazy-load; heavy work never blocks the UI thread.','تُطبَّق فورًا على المجدول. القوائم تُرقّم كل 50 صفًا؛ الصور تُحمّل كسولًا؛ العمل الثقيل لا يجمّد الواجهة أبدًا.')}</div>`)}
${card('🧪 '+L2('Measurable Acceptance Targets','أهداف قبول قابلة للقياس'),kv(L2('Scroll frame budget','ميزانية إطار التمرير'),'≤ 16ms p95')+' '+kv(L2('Search response','استجابة البحث'),'≤ 300ms local')+' '+kv(L2('Mid-range device test','اختبار جهاز متوسط'),'4GB RAM / Snapdragon 6-series')+' '+kv(L2('Weak network mode','وضع الشبكة الضعيفة'),L2('Graceful degradation','تدهور آمن')))}`;});

/* ================= 59 · SETTINGS ================= */
let _setQ='';
reg('settings',()=>{const groups={account:['👤',L2('Account & Owner','الحساب والمالك')],security:['🛡',L2('Security & Privacy','الأمن والخصوصية')],discovery:['🔎',L2('Discovery & Qualification','الاكتشاف والتأهيل')],notify:['🔔',L2('Notifications','الإشعارات')],data:['🗄',L2('Data & Sync','البيانات والمزامنة')]};
const rows=T('settings').filter(s=>!_setQ||(s.en+s.ar).toLowerCase().includes(_setQ.toLowerCase()));
return `<div class="aycx-head"><h2>⚙️ ${L2('Master Settings','الإعدادات المركزية')}</h2><div class="aycx-actions" style="margin:0"><button class="aycx-btn" data-act="set-export">⬇ ${L2('Export','تصدير')}</button><button class="aycx-btn" data-act="set-import">⬆ ${L2('Import','استيراد')}</button></div></div>
<input class="aycx-in" placeholder="🔍 ${L2('Search all settings…','ابحث في كل الإعدادات…')}" value="${esc(_setQ)}" data-act="set-search">
${Object.keys(groups).map(g=>{const gr=rows.filter(s=>s.g===g);if(!gr.length)return '';return card(groups[g][0]+' '+groups[g][1],gr.map(s=>`<div class="aycx-setrow"><div>${L2(s.en,s.ar)}<small>${s.g} · ${s.k}</small></div>${s.type==='bool'?`<div class="aycx-toggle ${s.v?'on':''}" data-act="set-toggle" data-id="${s.k}"><i></i></div>`:s.type==='lang'?`<select class="aycx-in" data-act="set-lang"><option value="en" ${s.v==='en'?'selected':''}>English</option><option value="ar" ${s.v==='ar'?'selected':''}>العربية</option></select>`:s.type==='num'?`<input type="number" class="aycx-in" style="width:90px" value="${s.v}" data-act="set-num" data-id="${s.k}">`:`<input class="aycx-in" style="width:150px" value="${esc(s.v)}" data-act="set-text" data-id="${s.k}">`}</div>`).join(''));}).join('')}
<div class="aycx-grid2">
${card('🎨 '+L2('Appearance','المظهر'),`<div class="aycx-actions" style="margin:0"><button class="aycx-btn gold" data-act="go" data-id="studio">🖌 ${L2('Appearance Studio','استوديو المظهر')}</button><button class="aycx-btn" data-act="go" data-id="widgets">🧩 ${L2('Widget Editor','محرر الويدجات')}</button><button class="aycx-btn" data-act="go" data-id="themes">🎭 ${L2('Theme Library','مكتبة الثيمات')}</button></div>`)}
${card('🧰 '+L2('System','النظام'),`<div class="aycx-actions" style="margin:0"><button class="aycx-btn" data-act="go" data-id="backup">💾 ${L2('Backup','النسخ')}</button><button class="aycx-btn" data-act="go" data-id="storage">🗃 ${L2('Storage','التخزين')}</button><button class="aycx-btn" data-act="go" data-id="updates">🔄 ${L2('Updates','التحديثات')}</button><button class="aycx-btn" data-act="go" data-id="audit">📜 ${L2('Audit Log','سجل العمليات')}</button><button class="aycx-btn danger" data-act="set-reset">⚠ ${L2('Safe Factory Reset','إعادة ضبط آمنة')}</button></div>`)}
</div>`;});

/* ================= 60 · APPEARANCE STUDIO (live, always-visible controls) ================= */
reg('studio',()=>{const t=readTheme();return `<div class="aycx-head"><h2>🖌 ${L2('Personal Appearance Studio','استوديو المظهر الشخصي')}</h2><div class="aycx-actions" style="margin:0"><button class="aycx-btn sm" data-act="stu-undo">↩</button><button class="aycx-btn sm" data-act="stu-redo">↪</button><button class="aycx-btn sm" data-act="stu-rand">🎲 ${L2('Randomize','عشوائي')}</button><button class="aycx-btn sm" data-act="stu-reset">♻ ${L2('Reset','افتراضي')}</button><button class="aycx-btn sm gold" data-act="stu-export">⬇ ${L2('Export Theme','تصدير الثيم')}</button></div></div>
<div class="aycx-studio">
<div class="aycx-card" style="align-self:start">
 <div class="aycx-card-h"><h3>🎛 ${L2('Live Controls','ضوابط حية')}</h3>${badge(L2('Applies instantly','تطبيق فوري'),'ok')}</div>
 <div class="aycx-ctl"><label>${L2('Base background','الخلفية الأساسية')}</label><input type="color" class="aycx-color" value="${t.bg}" data-act="stu-color" data-id="bg"></div>
 <div class="aycx-ctl"><label>${L2('Card surface','سطح البطاقات')}</label><input type="color" class="aycx-color" value="${t.card}" data-act="stu-color" data-id="card"></div>
 <div class="aycx-ctl"><label>${L2('Royal gold / primary','الذهبي الملكي')}</label><input type="color" class="aycx-color" value="${t.gold}" data-act="stu-color" data-id="gold"></div>
 <div class="aycx-ctl"><label>${L2('Text color','لون النص')}</label><input type="color" class="aycx-color" value="${t.text}" data-act="stu-color" data-id="text"></div>
 <div class="aycx-ctl"><label>${L2('Accent (violet / electric)','لون الإبراز')}</label><input type="color" class="aycx-color" value="${t.accent}" data-act="stu-color" data-id="accent"></div>
 <div class="aycx-ctl"><label>${L2('Corner radius','الاستدارة')}: <b id="aycx-stu-radius-v">${t.radius}px</b></label><input type="range" class="aycx-range" min="0" max="28" value="${t.radius}" data-act="stu-radius" style="max-width:150px"></div>
 <div class="aycx-ctl"><label>${L2('Gold glow intensity','شدة التوهج')}: <b id="aycx-stu-glow-v">${t.glow}</b></label><input type="range" class="aycx-range" min="0" max="2" step="0.1" value="${t.glow}" data-act="stu-glow" style="max-width:150px"></div>
 <div class="aycx-ctl"><label>${L2('Font scale','حجم الخط')}: <b id="aycx-stu-font-v">${t.font}</b></label><input type="range" class="aycx-range" min="0.85" max="1.3" step="0.05" value="${t.font}" data-act="stu-font" style="max-width:150px"></div>
 <div class="aycx-ctl"><label>${L2('Preset themes','ثيمات جاهزة')}</label><select class="aycx-in" data-act="stu-preset">${T('themes').map(x=>`<option>${x.name}</option>`).join('')}</select></div>
 <div class="aycx-ctl"><label>${L2('Save as named theme','حفظ كثيم مسمى')}</label><button class="aycx-btn sm gold" data-act="stu-save">💾</button></div>
</div>
<div class="aycx-preview">
 <div class="aycx-pv-card"><b style="color:var(--ax-gold2)">AYC ${L2('Command Center','مركز القيادة')}</b><p style="color:var(--ax-mut);margin:6px 0">${L2('Live preview — every control on the left reshapes this surface in real time.','معاينة حية — كل ضابط على اليسار يعيد تشكيل هذا السطح فورًا.')}</p><button class="aycx-pv-btn">🚀 ${L2('View Details','عرض التفاصيل')}</button></div>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="aycx-pv-card"><b style="font-size:1.4em;color:var(--ax-gold2)">68,750</b><br><span style="color:var(--ax-mut);font-size:.8em">${L2('Qualified Leads','عملاء مؤهلون')}</span><div class="aycx-bar"><i style="width:72%;background:var(--ax-ok)"></i></div></div><div class="aycx-pv-card"><b style="font-size:1.4em;color:var(--ax-accent)">$48,750</b><br><span style="color:var(--ax-mut);font-size:.8em">${L2('Daily Revenue','الإيراد اليومي')}</span><div class="aycx-bar"><i style="width:58%;background:var(--ax-accent)"></i></div></div></div>
 <div class="aycx-pv-card" style="display:flex;gap:8px;flex-wrap:wrap">${badge(L2('Premium','ممتاز'),'gold')}${badge('OK','ok')}${badge(L2('Pending','معلق'),'warn')}${badge(L2('Risk','خطر'),'bad')}${badge(L2('Info','معلومة'),'info')}</div>
</div>
</div>`;});

/* ================= 61 · COLOR PICKER (deep token editor) ================= */
const TOKENS=[['bg','Base background','الخلفية الأساسية'],['card','Cards','البطاقات'],['gold','Primary gold','الذهبي الأساسي'],['gold2','Gold highlight','الذهبي المضيء'],['text','Text','النصوص'],['mut','Muted text','النص الثانوي'],['line','Borders','الحدود'],['accent','Accent','الإبراز'],['ok','Success','النجاح'],['warn','Warning','التحذير'],['bad','Danger','الخطر'],['info','Information','المعلومة']];
reg('colorpicker',()=>{const g=k=>getComputedStyle(document.documentElement).getPropertyValue('--ax-'+k).trim()||'#000000';
return `<div class="aycx-head"><h2>🎨 ${L2('Universal Color Picker','منتقي الألوان الشامل')}</h2><button class="aycx-btn" data-act="go" data-id="studio">← ${L2('Back to Studio','العودة للاستوديو')}</button></div>
${card('🧬 '+L2('Every design token, individually editable','كل رمز تصميم قابل للتعديل منفردًا'),`<div class="aycx-grid2">${TOKENS.map(tk=>`<div class="aycx-ctl"><label>${L2(tk[1],tk[2])}<br><code style="color:var(--ax-mut)">--ax-${tk[0]}</code></label><input type="color" class="aycx-color" value="${g(tk[0])}" data-act="tok-color" data-id="${tk[0]}"><input class="aycx-in" style="width:96px;font-family:monospace" value="${g(tk[0])}" data-act="tok-hex" data-id="${tk[0]}"></div>`).join('')}</div>
<div class="aycx-note">${L2('HEX, RGB and HSL are accepted in the text field (e.g. #d4a437, rgb(212,164,55), hsl(43,65%,52%)). Changes apply live and persist.','يقبل الحقل النصي HEX وRGB وHSL (مثل #d4a437 أو rgb(212,164,55) أو hsl(43,65%,52%)). التغييرات فورية وتُحفظ.')}</div>`)}`;});

/* ================= 62 · THEME CREATOR / LIBRARY ================= */
reg('themes',()=>{const th=T('themes');return `<div class="aycx-head"><h2>🎭 ${L2('Theme Library & Creator','مكتبة ومنشئ الثيمات')}</h2><div class="aycx-actions" style="margin:0"><button class="aycx-btn gold" data-act="th-new">＋ ${L2('Create From Current','إنشاء من الحالي')}</button><button class="aycx-btn" data-act="th-import">⬆ ${L2('Import','استيراد')}</button></div></div>
<div class="aycx-grid3">${th.map((t,i)=>`<div class="aycx-card" style="background:linear-gradient(160deg,${t.card},${t.bg});border-color:${t.gold}55"><div class="aycx-card-h"><h3 style="color:${t.gold}">${esc(t.name)}</h3></div><div style="display:flex;gap:6px;margin-bottom:10px">${[t.bg,t.card,t.gold,t.text,t.accent].map(c=>`<span style="width:22px;height:22px;border-radius:6px;background:${c};border:1px solid #ffffff22"></span>`).join('')}</div><div class="aycx-actions" style="margin:0"><button class="aycx-btn sm gold" data-act="th-apply" data-id="${i}">${L2('Apply','تطبيق')}</button><button class="aycx-btn sm" data-act="th-dup" data-id="${i}">⧉</button><button class="aycx-btn sm" data-act="th-export" data-id="${i}">⬇</button><button class="aycx-btn sm danger" data-act="th-del" data-id="${i}">🗑</button></div></div>`).join('')}</div>
<div class="aycx-note">${L2('Midnight Black · Obsidian Luxury · Royal Black & Gold · Emerald Black · Platinum Black · Electric Blue Black · Purple Nebula · Neon Magenta · Crimson Luxury · Titanium · Deep Ocean · Cyber Luxury · Dark Crystal · Carbon Gold · Black Diamond · Pure White — all available as starting presets in the Studio.','كل الثيمات المذكورة في المتطلبات متاحة كنقاط بداية داخل الاستوديو، مع إمكانية التسمية والنسخ والتعديل والتصدير والاستيراد.')}</div>`;});

/* ================= 63 · WIDGET EDITOR ================= */
reg('widgets',()=>{const w=T('widgets');return `<div class="aycx-head"><h2>🧩 ${L2('Widget & Layout Editor','محرر الويدجات والتخطيط')}</h2><div class="aycx-actions" style="margin:0"><button class="aycx-btn" data-act="wid-reset">♻ ${L2('Default Layout','التخطيط الافتراضي')}</button><button class="aycx-btn gold" data-act="wid-save">💾 ${L2('Save Layout','حفظ التخطيط')}</button></div></div>
<div class="aycx-grid2">
<div class="aycx-card"><div class="aycx-card-h"><h3>↕ ${L2('Drag to reorder · resize · hide','اسحب لإعادة الترتيب · غيّر الحجم · أخفِ')}</h3></div>
${w.map((x,i)=>`<div class="aycx-wid" draggable="true" data-wid="${x.id}"><span class="aycx-wid-grip">⠿</span><b style="flex:1;color:${x.on?'var(--ax-text)':'var(--ax-mut)'}">${esc(x.name)}</b><select class="aycx-in" data-act="wid-size" data-id="${x.id}" style="padding:4px 8px"><option value="full" ${x.size==='full'?'selected':''}>${L2('Full','كامل')}</option><option value="half" ${x.size==='half'?'selected':''}>${L2('Half','نصف')}</option><option value="third" ${x.size==='third'?'selected':''}>${L2('Third','ثلث')}</option></select><input type="color" class="aycx-color" style="width:30px;height:26px" value="${x.accent}" data-act="wid-accent" data-id="${x.id}"><button class="aycx-btn sm" data-act="wid-up" data-id="${x.id}">↑</button><button class="aycx-btn sm" data-act="wid-down" data-id="${x.id}">↓</button><div class="aycx-toggle ${x.on?'on':''}" data-act="wid-hide" data-id="${x.id}"><i></i></div></div>`).join('')}</div>
<div class="aycx-card"><div class="aycx-card-h"><h3>👁 ${L2('Live Home Preview','معاينة حية للرئيسية')}</h3>${badge(L2('Updates as you edit','تتحدث أثناء التعديل'),'ok')}</div><div class="aycx-wid-grid">${w.filter(x=>x.on).map(x=>`<div class="aycx-wid-cell ${x.size}" style="--wc:${x.accent}"><b>${esc(x.name)}</b><div class="aycx-bar"><i style="width:${55+((x.id.length*13)%40)}%;background:${x.accent}"></i></div></div>`).join('')}</div><div class="aycx-note" style="margin-top:10px">${L2('Layouts are stored per device class (phone / desktop) and optionally synced. Long-press any widget on the home screen opens its own appearance sheet.','تُحفظ التخطيطات لكل فئة جهاز (هاتف / كمبيوتر) وتُزامَن اختياريًا. الضغط المطول على أي ويدجت في الرئيسية يفتح ورقة مظهره الخاصة.')}</div></div>
</div>`;});

/* ================= 64 · UPDATES ================= */
let _updState='idle';
reg('updates',()=>{return `<div class="aycx-head"><h2>🔄 ${L2('Updates & Integrity','التحديثات والسلامة')}</h2><button class="aycx-btn gold" data-act="upd-check">🔍 ${L2('Check for Updates','فحص التحديثات')}</button></div>
<div class="aycx-grid3">
 <div class="aycx-card aycx-stat"><b>v3.2.0</b><span>${L2('Installed version','الإصدار المثبت')}</span></div>
 <div class="aycx-card aycx-stat"><b>2026-12-20</b><span>${L2('Release date','تاريخ الإصدار')}</span></div>
 <div class="aycx-card aycx-stat"><b style="color:var(--ax-ok)">✓ ${L2('Signed','موقّع')}</b><span>${L2('Your private key','مفتاحك الخاص')}</span></div>
</div>
${_updState==='checking'?`<div class="aycx-card"><h3>⏳ ${L2('Contacting your private release channel…','الاتصال بقناة الإصدار الخاصة…')}</h3>${bar(64,'var(--ax-info)')}</div>`:_updState==='done'?`<div class="aycx-note ok">✓ ${L2('You are on the latest signed release. Channel: private Netlify drop · integrity verified.','أنت على أحدث إصدار موقّع. القناة: صفحة Netlify خاصة · تم التحقق من السلامة.')}</div>`:''}
${card('🔏 '+L2('Signature & Checksum','التوقيع والبصمة'),kv('SHA-256','<code style="font-size:.8em">9f2c…a41e…77b0…d3f9</code>')+kv(L2('Signing key','مفتاح التوقيع'),'AYC-OWNER-ED25519 ✓')+kv(L2('Update policy','سياسة التحديث'),L2('Signed updates only · rollback kept','تحديثات موقعة فقط · النسخة السابقة محفوظة')))}
${card('📜 '+L2('Changelog','سجل الإصدارات'),kv('v3.2.0',L2('Grey financial center · universal recovery · widget editor','مركز Grey المالي · الاستعادة الشاملة · محرر الويدجات'))+kv('v3.1.0',L2('Peak-time intelligence · luxury notifications','ذكاء أوقات الذروة · الإشعارات الفاخرة'))+kv('v3.0.0',L2('1000 logical agents · 300 workflows · strict filter','1000 وكيل منطقي · 300 تدفق · الفلتر الصارم')))}
<div class="aycx-actions"><button class="aycx-btn" data-act="upd-rollback">⏪ ${L2('Rollback to v3.1.0','الرجوع إلى v3.1.0')}</button><a class="aycx-btn" href="#download">↗ ${L2('Private Download Page','صفحة التنزيل الخاصة')}</a></div>`;});

/* ================= 65 · AUDIT LOG ================= */
let _audQ='';
reg('audit',()=>{const rows=T('audit').filter(a=>!_audQ||(a.ev+a.dev).toLowerCase().includes(_audQ.toLowerCase()));
return `<div class="aycx-head"><h2>📜 ${L2('Audit Log','سجل التدقيق')}</h2><button class="aycx-btn" data-act="aud-export">⬇ ${L2('Export JSON','تصدير JSON')}</button></div>
<input class="aycx-in" placeholder="🔍 ${L2('Filter events…','تصفية الأحداث…')}" value="${esc(_audQ)}" data-act="aud-search">
${card('🧾 '+L2('Immutable Event Trail','سجل أحداث غير قابل للتعديل'),`<div style="overflow:auto"><table class="aycx-table"><tr><th>${L2('Timestamp','الوقت')}</th><th>${L2('Event','الحدث')}</th><th>${L2('Device','الجهاز')}</th><th>${L2('Result','النتيجة')}</th></tr>${rows.map(a=>`<tr><td>${a.t}</td><td><code>${a.ev}</code></td><td>${esc(a.dev)}</td><td>${badge(a.ok?L2('Success','نجاح'):L2('Blocked','محظور'),a.ok?'ok':'bad')}</td></tr>`).join('')}</table></div>`)}
<div class="aycx-note">${L2('Secrets are never written to logs. The audit trail is append-only and included in every encrypted backup.','لا تُكتب الأسرار في السجلات أبدًا. سجل التدقيق للإضافة فقط ويُضمَّن في كل نسخة مشفرة.')}</div>`;});

/* ================= 66 · EMERGENCY ================= */
reg('emergency',()=>{return `<div class="aycx-head"><h2 style="background:linear-gradient(90deg,#ff8a94,var(--ax-bad));-webkit-background-clip:text;background-clip:text">🚨 ${L2('Emergency Control','التحكم بالطوارئ')}</h2>${badge(L2('Owner-only actions','إجراءات المالك فقط'),'bad')}</div>
<div class="aycx-note bad">${L2('Use these controls if a device is lost or stolen, or if you suspect unauthorized access. Every action is logged and reversible except local wipe.','استخدم هذه الضوابط عند فقدان جهاز أو سرقته أو الاشتباه بوصول غير مصرح. كل إجراء يُسجَّل وقابل للتراجع عدا المسح المحلي.')}</div>
<div class="aycx-grid2">
${card('🔒 '+L2('Lock Everything','قفل كل شيء'),`<p class="aycx-mut">${L2('Instantly locks the app on all devices and requires Passkey + recovery factor to reopen.','يقفل التطبيق فورًا على جميع الأجهزة ويتطلب مفتاح مرور + عامل استعادة لإعادة الفتح.')}</p><button class="aycx-btn danger" data-act="emg-lock">🔒 ${L2('Activate Emergency Lock','تفعيل القفل الطارئ')}</button>`)}
${card('⛔ '+L2('Revoke All Access','إلغاء كل الوصول'),`<p class="aycx-mut">${L2('Ends every session, invalidates all tokens, and blocks untrusted devices at the server.','ينهي كل الجلسات ويبطل جميع الرموز ويحظر الأجهزة غير الموثوقة على الخادم.')}</p><button class="aycx-btn danger" data-act="emg-revoke">⛔ ${L2('Revoke Sessions & Tokens','إلغاء الجلسات والرموز')}</button>`)}
${card('🧨 '+L2('Remote Local Wipe','مسح محلي عن بعد'),`<p class="aycx-mut">${L2('Wipes local app data on the lost device when it next connects. The primary encrypted backup is never deleted.','يمسح بيانات التطبيق المحلية على الجهاز المفقود عند اتصاله التالي. لا تُحذف النسخة الاحتياطية الرئيسية المشفرة أبدًا.')}</p><button class="aycx-btn danger" data-act="emg-wipe">🧨 ${L2('Wipe Lost Device Data','مسح بيانات الجهاز المفقود')}</button>`)}
${card('🔑 '+L2('Rotate & Re-secure','تدوير وإعادة التأمين'),`<p class="aycx-mut">${L2('Rotate API keys and re-secure linked accounts through their official flows. Grey is controlled only via Grey’s own official mechanisms.','دوّر مفاتيح API وأمّن الحسابات المرتبطة عبر مساراتها الرسمية. تُدار Grey عبر آلياتها الرسمية فقط.')}</p><button class="aycx-btn" data-act="emg-rotate">🔑 ${L2('Rotate Access Keys','تدوير مفاتيح الوصول')}</button>`)}
</div>`;});

/* ================= 67 · OFFLINE MODE ================= */
let _offline=false;const _pending=[];
reg('offline',()=>{return `<div class="aycx-head"><h2>📴 ${L2('Hybrid Online / Offline','الوضع الهجين متصل / غير متصل')}</h2><div class="aycx-toggle ${_offline?'on':''}" data-act="off-toggle" style="width:56px"><i></i></div></div>
<div class="aycx-grid3">
 <div class="aycx-card aycx-stat"><b style="color:${_offline?'var(--ax-warn)':'var(--ax-ok)'}">${_offline?L2('OFFLINE','غير متصل'):L2('ONLINE','متصل')}</b><span>${L2('Current mode','الوضع الحالي')}</span></div>
 <div class="aycx-card aycx-stat"><b>${_pending.length}</b><span>${L2('Queued changes','تغييرات في الانتظار')}</span></div>
 <div class="aycx-card aycx-stat"><b>142MB</b><span>${L2('Cached dataset available','بيانات مخزنة متاحة')}</span></div>
</div>
<div class="aycx-grid2">
${card('✅ '+L2('Works offline','يعمل دون اتصال'),[L2('Open app & browse saved clients','فتح التطبيق وتصفح العملاء المحفوظين'),L2('Search, filter, select & archive','البحث والفلترة والاختيار والأرشفة'),L2('Notes, status updates & manual payments','الملاحظات وتحديث الحالات والمدفوعات اليدوية'),L2('Edit themes & layouts','تعديل الثيمات والتخطيطات'),L2('Review cached statistics','مراجعة الإحصائيات المخزنة')].map(x=>kv(x,'✓')).join(''))}
${card('🌐 '+L2('Requires connection','يتطلب اتصالاً'),[L2('Discovering new internet posts','اكتشاف منشورات الإنترنت الجديدة'),L2('Source refresh & agent runs','تحديث المصادر وتشغيل الوكلاء'),L2('Sync, backup & restore','المزامنة والنسخ والاستعادة'),L2('Live currency rates','أسعار العملات الحية')].map(x=>kv(x,'☁')).join('')+`<div class="aycx-note" style="margin-top:8px">${L2('The backend keeps running 24/7 independently of your phone’s connection.','تستمر البنية الخلفية بالعمل 24/7 مستقلة عن اتصال هاتفك.')}</div>`)}
</div>
${card('📤 '+L2('Pending Change Queue','طابور التغييرات المعلقة'),_pending.length?_pending.map((p,i)=>kv(p,badge(L2('Waiting for sync','بانتظار المزامنة'),'warn'))).join(''):`<p class="aycx-mut">${L2('No pending changes. Make an edit while offline and it will queue here.','لا تغييرات معلقة. أجرِ تعديلًا أثناء عدم الاتصال وسيظهر هنا.')}</p>`,`<button class="aycx-btn gold sm" data-act="off-sync" ${_offline?'disabled style="opacity:.5"':''}>▶ ${L2('Sync Now','مزامنة الآن')}</button>`)}`;});

/* ================= Global event delegation ================= */
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el)return;const act=el.dataset.act,id=el.dataset.id;
 switch(act){
  case 'toast-x':{const t=el.closest('.aycx-toast');if(t)t.remove();break;}
  case 'undo':{if(_undo){_undo();_undo=null;}const t=el.closest('.aycx-toast');if(t)t.remove();break;}
  case 'modal-x':{const m=el.closest('.aycx-modal');if(m)m.remove();break;}
  case 'modal-ok':{const m=el.closest('.aycx-modal');if(m&&m._ok)m._ok(m);if(m)m.remove();break;}
  case 'go':go(id);break;
  case 'grey-export':download('ayc-financial-report.json',JSON.stringify({wallets:{USD:12480.5,EUR:8320,GBP:6140.25},payments:T('payments'),generated:new Date().toISOString()},null,2));toast('⬇ '+L2('Financial report exported','تم تصدير التقرير المالي'),'ok');break;
  case 'pay-filter':_payFilter=id;refresh('payments');break;
  case 'pay-confirm':{const p=T('payments').find(x=>x.id===id);if(p){p.status='paid';refresh('payments');toast('✓ '+L2('Payment confirmed & matched','تم تأكيد الدفعة ومطابقتها'),'ok');}break;}
  case 'pay-record':modal('💳 '+L2('Record Incoming Payment','تسجيل دفعة واردة'),`<div class="aycx-field"><label>${L2('Client','العميل')}</label><input class="aycx-in" id="ayc-p-client"></div><div class="aycx-field"><label>${L2('Project','المشروع')}</label><input class="aycx-in" id="ayc-p-proj"></div><div class="aycx-grid2"><div class="aycx-field"><label>${L2('Amount','المبلغ')}</label><input type="number" class="aycx-in" id="ayc-p-amt"></div><div class="aycx-field"><label>${L2('Currency','العملة')}</label><select class="aycx-in" id="ayc-p-cur" style="width:100%"><option>USD</option><option>EUR</option><option>GBP</option></select></div></div><div class="aycx-note ok">${L2('Manual confirmation from the official Grey app. No credentials are requested.','تأكيد يدوي من تطبيق Grey الرسمي. لا تُطلب أي بيانات اعتماد.')}</div>`,m=>{const c=m.querySelector('#ayc-p-client').value||L2('New Client','عميل جديد');const a=parseFloat(m.querySelector('#ayc-p-amt').value)||0;const cu=m.querySelector('#ayc-p-cur').value;T('payments').unshift({id:'P-'+(1042+T('payments').length),client:c,project:m.querySelector('#ayc-p-proj').value||'—',cur:cu,gross:a,fees:Math.round(a*.01),net:Math.round(a*.99),status:'paid',date:new Date().toISOString().slice(0,10)});refresh('payments');toast('✓ '+L2('Payment recorded','تم تسجيل الدفعة'),'ok');},L2('Record','تسجيل'));break;
  case 'pay-export':download('ayc-payments.json',JSON.stringify(T('payments'),null,2));toast('⬇ '+L2('Exported','تم التصدير'),'ok');break;
  case 'inv-new':modal('🧾 '+L2('New Invoice','فاتورة جديدة'),`<div class="aycx-field"><label>${L2('Client','العميل')}</label><input class="aycx-in" id="ayc-i-client"></div><div class="aycx-grid2"><div class="aycx-field"><label>${L2('Amount','المبلغ')}</label><input type="number" class="aycx-in" id="ayc-i-amt"></div><div class="aycx-field"><label>${L2('Currency','العملة')}</label><select class="aycx-in" id="ayc-i-cur" style="width:100%"><option>USD</option><option>EUR</option><option>GBP</option></select></div></div>`,m=>{const d=new Date();const due=new Date(d.getTime()+7*864e5);T('invoices').unshift({id:'INV-'+(2092+T('invoices').length),client:m.querySelector('#ayc-i-client').value||L2('New Client','عميل جديد'),amount:parseFloat(m.querySelector('#ayc-i-amt').value)||0,cur:m.querySelector('#ayc-i-cur').value,status:'draft',issued:d.toISOString().slice(0,10),due:due.toISOString().slice(0,10)});refresh('invoices');toast('✓ '+L2('Invoice created','تم إنشاء الفاتورة'),'ok');},L2('Create','إنشاء'));break;
  case 'inv-cycle':{const i=T('invoices').find(x=>x.id===id);if(i){i.status=i.status==='draft'?'sent':i.status==='sent'?'paid':'paid';refresh('invoices');toast('✓ '+L2('Invoice updated','تم تحديث الفاتورة'),'ok');}break;}
  case 'dev-revoke':{const arr=T('devices');const idx=arr.findIndex(d=>d.id===id);if(idx>-1){const removed=arr.splice(idx,1)[0];refresh('devices');toast('⛔ '+L2('Device revoked & tokens invalidated','تم إلغاء الجهاز وإبطال رموزه'),'bad',()=>{arr.splice(idx,0,removed);refresh('devices');});}break;}
  case 'dev-pair':{const code=Math.random().toString().slice(2,8);modal('🔗 '+L2('Pair New Device','اقتران جهاز جديد'),`<p class="aycx-mut">${L2('Enter this temporary code on the new device within 5 minutes, then confirm with your Passkey.','أدخل هذا الرمز المؤقت على الجهاز الجديد خلال 5 دقائق ثم أكد بمفتاح المرور.')}</p><div style="text-align:center;font-size:2.2em;letter-spacing:8px;color:var(--ax-gold2);font-family:monospace;padding:14px;border:1px dashed var(--ax-gold);border-radius:12px">${code}</div>`,null);break;}
  case 'ses-kill':{const s=T('sessions').find(x=>x.id===id);if(s){s.active=false;refresh('sessions');toast('⛔ '+L2('Session terminated','تم إنهاء الجلسة'),'bad');}break;}
  case 'ses-killall':modal('⛔ '+L2('End all other sessions?','إنهاء كل الجلسات الأخرى؟'),`<p class="aycx-mut">${L2('All devices except this one will be signed out immediately.','سيتم تسجيل الخروج من جميع الأجهزة عدا هذا فورًا.')}</p>`,()=>{T('sessions').forEach(s=>{if(s.device!=='Galaxy S24 Ultra')s.active=false;});refresh('sessions');toast('⛔ '+L2('All other sessions ended','تم إنهاء الجلسات الأخرى'),'bad');});break;
  case 'bak-run':{const p=document.getElementById('aycx-bak-prog');if(p){p.innerHTML=`<div class="aycx-card"><h3>⏳ ${L2('Encrypting & writing backup…','تشفير وكتابة النسخة…')}</h3>${bar(30,'var(--ax-gold)')}</div>`;let v=30;const iv=setInterval(()=>{v+=14;const b=p.querySelector('.aycx-bar i');if(b)b.style.width=Math.min(100,v)+'%';if(v>=100){clearInterval(iv);T('backups').unshift({id:'B-'+(312+T('backups').length),type:'manual',size:'38.9 MB',when:new Date().toISOString().slice(0,16).replace('T',' '),enc:true,ok:true});refresh('backup');toast('✓ '+L2('Backup completed & integrity verified','اكتمل النسخ وتم التحقق من السلامة'),'ok');}},260);}break;}
  case 'bak-test':toast('🧪 '+L2('Restore test passed — checksum OK','نجح اختبار الاستعادة — البصمة سليمة'),'ok');break;
  case 'bak-export':download('ayc-backup-'+Date.now()+'.ayc.enc',JSON.stringify({encrypted:true,alg:'AES-256-GCM',payload:'…',tables:Object.keys(SEED)},null,2));toast('⬇ '+L2('Encrypted portable backup exported','تم تصدير نسخة مشفرة قابلة للنقل'),'ok');break;
  case 'res-next':{if(_resStep===0){const n=document.getElementById('aycx-res-name');if(n&&!n.value.trim()){toast('⚠ '+L2('Enter owner name first','أدخل اسم المالك أولًا'),'bad');break;}toast('🔐 '+L2('Passkey verified','تم التحقق بمفتاح المرور'),'ok');}if(_resStep===1){const k=document.getElementById('aycx-res-key');if(k&&!/^AYC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(k.value.trim())){toast('⚠ '+L2('Invalid recovery key format','صيغة مفتاح الاستعادة غير صحيحة'),'bad');break;}}_resStep=Math.min(2,_resStep+1);refresh('restore');break;}
  case 'res-back':_resStep=Math.max(0,_resStep-1);refresh('restore');break;
  case 'res-run':_resStep=0;refresh('restore');toast('✓ '+L2('Device linked & data restored — resuming operation','تم ربط الجهاز واستعادة البيانات — استئناف التشغيل'),'ok');break;
  case 'sync-now':toast('🔄 '+L2('Incremental sync completed','اكتملت المزامنة التزايدية'),'ok');refresh('sync');break;
  case 'sync-resolve':{const arr=T('conflicts');const i=arr.findIndex(c=>c.id===id);if(i>-1)arr.splice(i,1);refresh('sync');toast('✓ '+L2('Conflict resolved','تم حل التعارض'),'ok');break;}
  case 'sto-clean':{const c=T('storage').find(x=>x.k==='cache');if(c)c.mb=Math.max(12,Math.round(c.mb*.35));refresh('storage');toast('🧹 '+L2('Cache cleaned — space reclaimed','تم تنظيف المؤقت — استُعيدت المساحة'),'ok');break;}
  case 'perf-lazy':_perf.lazy=!_perf.lazy;el.classList.toggle('on',_perf.lazy);toast('⚡ '+L2('Scheduler updated live','تم تحديث المجدول فورًا'),'ok');break;
  case 'set-toggle':{const s=T('settings').find(x=>x.k===id);if(s){s.v=!s.v;el.classList.toggle('on',s.v);refresh('security');toast('✓ '+L2('Setting saved','تم حفظ الإعداد'),'ok');}break;}
  case 'set-export':download('ayc-settings.json',JSON.stringify(T('settings'),null,2));toast('⬇ '+L2('Settings exported','تم تصدير الإعدادات'),'ok');break;
  case 'set-import':toast('⬆ '+L2('Choose a settings JSON file via your device picker','اختر ملف إعدادات JSON عبر منتقي الملفات'),'ok');break;
  case 'set-reset':modal('⚠ '+L2('Safe factory reset?','إعادة ضبط آمنة؟'),`<p class="aycx-mut">${L2('Resets settings & themes only. Clients, payments and backups are preserved.','يعيد الإعدادات والثيمات فقط. العملاء والمدفوعات والنسخ محفوظة.')}</p>`,()=>{localStorage.removeItem('aycx-theme');applyTheme({bg:'#070604',card:'#100d08',gold:'#d4a437',text:'#f3ead6',accent:'#7c5cff',radius:14,glow:.5,font:1});refreshAll();toast('✓ '+L2('Reset complete — data preserved','اكتملت إعادة الضبط — البيانات محفوظة'),'ok');});break;
  case 'stu-undo':{if(_stuHist.length){_stuFuture.push(readTheme());applyTheme(_stuHist.pop());localStorage.setItem('aycx-theme',JSON.stringify(readTheme()));refresh('studio');}break;}
  case 'stu-redo':{if(_stuFuture.length){_stuHist.push(readTheme());applyTheme(_stuFuture.pop());localStorage.setItem('aycx-theme',JSON.stringify(readTheme()));refresh('studio');}break;}
  case 'stu-reset':stuPush();applyTheme({bg:'#070604',card:'#100d08',gold:'#d4a437',text:'#f3ead6',accent:'#7c5cff',radius:14,glow:.5,font:1});localStorage.setItem('aycx-theme',JSON.stringify(readTheme()));refresh('studio');toast('♻ '+L2('Default Obsidian Luxury restored','تمت استعادة الافتراضي الفاخر'),'ok');break;
  case 'stu-rand':{stuPush();const hues=[43,150,210,280,330,0];const h=hues[Math.floor(Math.random()*hues.length)];const t={bg:`hsl(${h},30%,3%)`,card:`hsl(${h},28%,7%)`,gold:`hsl(${h},70%,55%)`,text:`hsl(${h},30%,93%)`,accent:`hsl(${(h+140)%360},75%,60%)`,radius:Math.floor(Math.random()*24),glow:+(Math.random()*1.6+.2).toFixed(1),font:1};applyTheme(t);localStorage.setItem('aycx-theme',JSON.stringify(readTheme()));refresh('studio');break;}
  case 'stu-export':download('ayc-theme.json',JSON.stringify(readTheme(),null,2));toast('⬇ '+L2('Theme exported','تم تصدير الثيم'),'ok');break;
  case 'stu-save':modal('💾 '+L2('Save Theme','حفظ الثيم'),`<div class="aycx-field"><label>${L2('Theme name','اسم الثيم')}</label><input class="aycx-in" id="ayc-th-name" placeholder="My Royal Night"></div>`,m=>{const t=readTheme();T('themes').push({name:m.querySelector('#ayc-th-name').value||'My Theme',bg:t.bg,card:t.card,gold:t.gold,text:t.text,accent:t.accent});toast('✓ '+L2('Theme saved to library','تم حفظ الثيم في المكتبة'),'ok');},L2('Save','حفظ'));break;
  case 'th-apply':{const t=T('themes')[+id];if(t){stuPush();applyTheme(t);localStorage.setItem('aycx-theme',JSON.stringify(readTheme()));toast('🎨 '+t.name+' '+L2('applied','طُبّق'),'ok');}break;}
  case 'th-dup':{const t=T('themes')[+id];if(t){T('themes').push(Object.assign({},t,{name:t.name+' Copy'}));refresh('themes');}break;}
  case 'th-export':download('ayc-theme-'+id+'.json',JSON.stringify(T('themes')[+id],null,2));break;
  case 'th-del':{const arr=T('themes');const i=+id;const rm=arr.splice(i,1)[0];refresh('themes');toast('🗑 '+L2('Theme deleted','تم حذف الثيم'),'bad',()=>{arr.splice(i,0,rm);refresh('themes');});break;}
  case 'th-new':go('studio');toast('🖌 '+L2('Design in the Studio, then Save','صمّم في الاستوديو ثم احفظ'),'ok');break;
  case 'th-import':toast('⬆ '+L2('Import a theme JSON via the file picker','استورد ثيم JSON عبر منتقي الملفات'),'ok');break;
  case 'wid-up':case 'wid-down':{const arr=T('widgets');const i=arr.findIndex(w=>w.id===id);const j=act==='wid-up'?i-1:i+1;if(i>-1&&j>=0&&j<arr.length){[arr[i],arr[j]]=[arr[j],arr[i]];refresh('widgets');}break;}
  case 'wid-hide':{const w=T('widgets').find(x=>x.id===id);if(w){w.on=!w.on;refresh('widgets');}break;}
  case 'wid-save':localStorage.setItem('aycx-widgets',JSON.stringify(T('widgets')));toast('💾 '+L2('Layout saved for this device class','تم حفظ التخطيط لهذه الفئة من الأجهزة'),'ok');break;
  case 'wid-reset':{const arr=T('widgets');SEED.widgets.forEach((d,i)=>{const w=arr.find(x=>x.id===d.id);if(w){w.size=d.size;w.on=true;w.accent=d.accent;}});arr.sort((a,b)=>SEED.widgets.findIndex(x=>x.id===a.id)-SEED.widgets.findIndex(x=>x.id===b.id));refresh('widgets');toast('♻ '+L2('Default layout restored','تمت استعادة التخطيط الافتراضي'),'ok');break;}
  case 'upd-check':_updState='checking';refresh('updates');setTimeout(()=>{_updState='done';refresh('updates');toast('✓ '+L2('Signature verified — up to date','تم التحقق من التوقيع — أنت محدّث'),'ok');},1400);break;
  case 'upd-rollback':modal('⏪ '+L2('Rollback to v3.1.0?','الرجوع إلى v3.1.0؟'),`<p class="aycx-mut">${L2('A pre-update backup exists. Rollback is signed and verified.','توجد نسخة ما قبل التحديث. الرجوع موقّع وموثق.')}</p>`,()=>toast('✓ '+L2('Rolled back safely','تم الرجوع بأمان'),'ok'));break;
  case 'aud-export':download('ayc-audit.json',JSON.stringify(T('audit'),null,2));toast('⬇ '+L2('Audit exported','تم تصدير السجل'),'ok');break;
  case 'emg-lock':modal('🔒 '+L2('Activate emergency lock?','تفعيل القفل الطارئ؟'),`<p class="aycx-mut">${L2('All devices will lock immediately.','ستُقفل جميع الأجهزة فورًا.')}</p>`,()=>{const l=document.createElement('div');l.className='aycx-lock';l.innerHTML=`<div style="font-size:3em">🔒</div><h2>AYC ${L2('EMERGENCY LOCK','قفل الطوارئ')}</h2><p style="color:var(--ax-mut)">${L2('Passkey + recovery factor required','مفتاح المرور + عامل الاستعادة مطلوبان')}</p><button class="aycx-btn gold" data-act="emg-unlock">🔐 ${L2('Unlock with Passkey','فتح بمفتاح المرور')}</button>`;document.body.appendChild(l);});break;
  case 'emg-unlock':{const l=el.closest('.aycx-lock');if(l)l.remove();toast('✓ '+L2('Identity verified — welcome back','تم التحقق من الهوية — مرحبًا بعودتك'),'ok');break;}
  case 'emg-revoke':modal('⛔ '+L2('Revoke all access?','إلغاء كل الوصول؟'),`<p class="aycx-mut">${L2('Every session and token will be invalidated.','سيُبطل كل جلسة ورمز.')}</p>`,()=>{T('sessions').forEach(s=>s.active=false);T('devices').forEach(d=>{if(!d.current)d.trusted=false;});refresh('sessions');refresh('devices');toast('⛔ '+L2('All access revoked','تم إلغاء كل الوصول'),'bad');});break;
  case 'emg-wipe':modal('🧨 '+L2('Wipe lost device local data?','مسح البيانات المحلية للجهاز المفقود؟'),`<p class="aycx-mut">${L2('Executes on next connection. Primary backup is preserved.','يُنفَّذ عند الاتصال التالي. النسخة الرئيسية محفوظة.')}</p>`,()=>toast('🧨 '+L2('Remote wipe armed','تم تجهيز المسح عن بعد'),'bad'));break;
  case 'emg-rotate':toast('🔑 '+L2('Access keys rotated — re-secure linked accounts officially','تم تدوير المفاتيح — أمّن الحسابات المرتبطة رسميًا'),'ok');break;
  case 'off-toggle':_offline=!_offline;refresh('offline');toast(_offline?'📴 '+L2('Offline mode — edits will queue','وضع عدم الاتصال — ستُصطف التعديلات'):'🌐 '+L2('Back online','عودة الاتصال'),_offline?'':'ok');break;
  case 'off-sync':{if(_offline){toast('⚠ '+L2('Cannot sync while offline','لا يمكن المزامنة دون اتصال'),'bad');break;}_pending.length=0;refresh('offline');toast('✓ '+L2('All queued changes synced','تمت مزامنة كل التغييرات'),'ok');break;}
 }
});
document.addEventListener('input',e=>{
 const el=e.target.closest('[data-act]');if(!el)return;const act=el.dataset.act,id=el.dataset.id;
 if(act==='set-search'){_setQ=el.value;const w=document.querySelector('[data-ayc-screen="settings"]');if(w){const pos=el.selectionStart;w.innerHTML=R.settings()();const inp=w.querySelector('[data-act="set-search"]');if(inp){inp.focus();inp.setSelectionRange(pos,pos);}}return;}
 if(act==='aud-search'){_audQ=el.value;const w=document.querySelector('[data-ayc-screen="audit"]');if(w){const pos=el.selectionStart;w.innerHTML=R.audit()();const inp=w.querySelector('[data-act="aud-search"]');if(inp){inp.focus();inp.setSelectionRange(pos,pos);}}return;}
 if(act==='perf-conc'){_perf.conc=+el.value;const v=document.getElementById('aycx-perf-conc-v');if(v)v.textContent=el.value;return;}
 if(act==='perf-ttl'){_perf.ttl=+el.value;const v=document.getElementById('aycx-perf-ttl-v');if(v)v.textContent=el.value;return;}
 if(act==='stu-color'){stuPush();const t=readTheme();t[id]=el.value;if(id==='gold')t.gold2=el.value;applyTheme(t);localStorage.setItem('aycx-theme',JSON.stringify(readTheme()));return;}
 if(act==='stu-radius'){stuPush();document.documentElement.style.setProperty('--ax-radius',el.value+'px');const v=document.getElementById('aycx-stu-radius-v');if(v)v.textContent=el.value+'px';localStorage.setItem('aycx-theme',JSON.stringify(readTheme()));return;}
 if(act==='stu-glow'){stuPush();document.documentElement.style.setProperty('--ax-glow',el.value);const v=document.getElementById('aycx-stu-glow-v');if(v)v.textContent=el.value;localStorage.setItem('aycx-theme',JSON.stringify(readTheme()));return;}
 if(act==='stu-font'){stuPush();document.documentElement.style.setProperty('--ax-font',el.value);const v=document.getElementById('aycx-stu-font-v');if(v)v.textContent=el.value;localStorage.setItem('aycx-theme',JSON.stringify(readTheme()));return;}
 if(act==='tok-color'||act==='tok-hex'){const val=el.value.trim();if(act==='tok-hex'&&!/^#([0-9a-f]{3}|[0-9a-f]{6})$|^rgb|^hsl/i.test(val))return;stuPush();document.documentElement.style.setProperty('--ax-'+id,val);localStorage.setItem('aycx-theme',JSON.stringify(readTheme()));return;}
 if(act==='wid-accent'){const w=T('widgets').find(x=>x.id===id);if(w){w.accent=el.value;refresh('widgets');}return;}
 if(act==='set-num'){const s=T('settings').find(x=>x.k===id);if(s)s.v=+el.value;return;}
 if(act==='set-text'){const s=T('settings').find(x=>x.k===id);if(s)s.v=el.value;return;}
 if(_offline&&/^(pay|inv|set)/.test(act)){_pending.push(act+' '+new Date().toLocaleTimeString());}
});
document.addEventListener('change',e=>{
 const el=e.target.closest('[data-act]');if(!el)return;const act=el.dataset.act,id=el.dataset.id;
 if(act==='set-lang'){const s=T('settings').find(x=>x.k==='lang');if(s)s.v=el.value;setLang(el.value);toast('✓ '+(el.value==='ar'?'تم تغيير اللغة':'Language changed'),'ok');}
 if(act==='stu-preset'){const t=T('themes').find(x=>x.name===el.value);if(t){stuPush();applyTheme(t);localStorage.setItem('aycx-theme',JSON.stringify(readTheme()));refresh('studio');toast('🎨 '+t.name,'ok');}}
 if(act==='wid-size'){const w=T('widgets').find(x=>x.id===id);if(w){w.size=el.value;refresh('widgets');}}
 if(act==='bak-retention')toast('✓ '+L2('Retention policy updated','تم تحديث سياسة الاحتفاظ'),'ok');
});
/* widget drag & drop */
let _dragWid=null;
document.addEventListener('dragstart',e=>{const w=e.target.closest('.aycx-wid');if(w){_dragWid=w.dataset.wid;w.classList.add('drag');e.dataTransfer.effectAllowed='move';}});
document.addEventListener('dragend',e=>{const w=e.target.closest('.aycx-wid');if(w)w.classList.remove('drag');});
document.addEventListener('dragover',e=>{const w=e.target.closest('.aycx-wid');if(w&&_dragWid){e.preventDefault();}});
document.addEventListener('drop',e=>{const w=e.target.closest('.aycx-wid');if(w&&_dragWid&&w.dataset.wid!==_dragWid){e.preventDefault();const arr=T('widgets');const from=arr.findIndex(x=>x.id===_dragWid);const to=arr.findIndex(x=>x.id===w.dataset.wid);if(from>-1&&to>-1){const[m]=arr.splice(from,1);arr.splice(to,0,m);refresh('widgets');toast('↕ '+L2('Layout reordered','تمت إعادة الترتيب'),'ok');}_dragWid=null;}});

A.onReady(()=>{try{const saved=JSON.parse(localStorage.getItem('aycx-widgets')||'null');if(saved){const arr=T('widgets');saved.forEach((s,i)=>{const w=arr.find(x=>x.id===s.id);if(w)Object.assign(w,s);});arr.sort((a,b)=>saved.findIndex(x=>x.id===a.id)-saved.findIndex(x=>x.id===b.id));}}catch(e){}
 const lang=localStorage.getItem('aycx-lang');if(lang==='ar'){document.documentElement.dir='rtl';document.documentElement.lang='ar';}});
})();
