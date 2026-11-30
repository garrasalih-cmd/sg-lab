/* =====================================================================
   حصص التربية والفعاليات — تبويب مستقل في الموقع
   • بطاقة «حصص التربية والفعاليات» أول بطاقة عند اختيار الصف + رابط في القائمة العلوية.
   • بطاقات الحصص (عنوان/حالة/وصف/صف/مدة) تظهر للجميع؛ التاريخ ورابط الاستمارة والفتح للمعلم فقط.
   • الزائر عند الضغط على بطاقة يرى: «فتح هذه الحصة للمعلم فقط».
   • البطاقات: نوع، عنوان، وصف، تاريخ، صف، حالة مع فلتر الكل/حصص/فعاليات + زر لوحة الحصة.
   • البيانات من الدالة hr في Supabase (جداول hr_*).
   • لإلغائه كلّه: احذف سطر <script src="js/60-hr.js"> من app.html.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__hrLessons) return;            // منع التحميل المزدوج
  window.__hrLessons = true;

  var ID = 'hrlessons';                      // معرّف الصفحة والرابط #hrlessons
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  /* ---------------- CSS (بمتغيرات الموقع نفسها) ---------------- */
  var css = [
    '#hrlessons{min-height:60vh;display:block}',
    '#hrlessons:not(.pg-hide){display:block!important;opacity:1!important;visibility:visible!important}',
    '.hrx-sub{color:var(--muted);margin:0 0 16px}',
    '.hrx-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}',
    '.hrx-chip{font:inherit;font-size:14px;padding:8px 16px;border-radius:999px;border:1px solid var(--border);background:var(--surface);color:var(--muted);cursor:pointer}',
    '.hrx-chip.on{color:var(--cyan);border-color:var(--cyan);background:rgba(58,214,255,.08)}',
    '.hrx-grid{display:grid;gap:12px;grid-template-columns:1fr}',
    '@media (min-width:700px){.hrx-grid{grid-template-columns:1fr 1fr}}',
    '.hrx-card{border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);padding:16px 18px}',
    '.hrx-tag{display:inline-block;font-size:12px;padding:2px 10px;border-radius:999px;border:1px solid var(--border-strong,var(--border));margin-inline-end:6px;color:var(--muted)}',
    '.hrx-tag.up{color:#39e6a0;border-color:#39e6a0}',
    '.hrx-card h4{font-size:18px;margin:10px 0 6px}',
    '.hrx-card p{margin:0 0 8px;line-height:1.8}',
    '.hrx-meta{font-size:13px;color:var(--muted)}',
    '.hrx-lock{margin-top:10px;padding:8px 12px;border-radius:10px;border:1px solid #ffb347;color:#ffb347;font-size:14px}',
    'a.hrx-card{display:block;color:inherit;text-decoration:none}',
    'a.hrx-card:hover{border-color:var(--cyan)}',
    '.hrx-empty{padding:16px;border:1px dashed var(--border-strong,var(--border));border-radius:var(--radius);color:var(--muted)}',
    '.hrx-tbar{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 16px}',
    '.hrx-btn{font:inherit;font-size:14px;padding:9px 16px;border-radius:999px;border:1px solid var(--border-strong,var(--border));background:none;color:var(--text);cursor:pointer;text-decoration:none}',
    '.hrx-btn:hover{border-color:var(--cyan);color:var(--cyan)}'
  ].join('\n');
  var st = mk('style'); st.id = 'hrx-css'; st.textContent = css; document.head.appendChild(st);

  /* ---------------- عنوان الدالة hr ---------------- */
  var FALLBACK = 'https://zlfceiglvqnoqlgwtgnq.supabase.co/functions/v1/hr';   // عنوان عام (ليس سرًّا)
  function getBase() {
    var c = window.SG_CONFIG && window.SG_CONFIG.API;
    return Promise.resolve(c && /^https?:/.test(c) ? c.replace(/\/api\/?$/, '/hr') : FALLBACK);
  }

  /* ---------------- بناء الصفحة ---------------- */
  var sec = mk('section', 'section wrap pg-hide'); sec.id = ID;
  sec.appendChild(mk('h3', '', 'حصص التربية والفعاليات'));
  sec.appendChild(mk('p', 'hrx-sub', 'حصص التربية والفعاليات الخاصة بالصف: البطاقات ظاهرة للجميع، أما فتح الحصة والتفاصيل فللمعلم فقط.'));
  var tbar = mk('div', 'hrx-tbar'); tbar.style.display = 'none'; sec.appendChild(tbar);
  var chips = mk('div', 'hrx-chips');
  var kind = 'all';
  [['all', 'الكل'], ['lesson', 'حصص'], ['event', 'فعاليات']].forEach(function (k) {
    var b = mk('button', 'hrx-chip' + (k[0] === 'all' ? ' on' : ''), k[1]); b.type = 'button';
    b.onclick = function () { kind = k[0]; $$('.hrx-chip', chips).forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); };
    chips.appendChild(b);
  });
  sec.appendChild(chips);
  var grid = mk('div', 'hrx-grid'); sec.appendChild(grid);
  var anchor = $('#grades-section');
  if (anchor) anchor.insertAdjacentElement('beforebegin', sec); else document.body.appendChild(sec);

  var cards = null;
  function draw() {
    grid.textContent = '';
    if (window.SG_ROLE !== 'teacher') {          // غير المعلم: عناوين فقط، والضغط يعرض رسالة القفل
      chips.style.display = '';
      if (titles === null) { grid.appendChild(mk('div', 'hrx-empty', 'جارٍ التحميل…')); return; }
      if (!titles.length) { grid.appendChild(mk('div', 'hrx-empty', 'لا توجد حصص أو فعاليات بعد.')); return; }
      titles.forEach(function (c) {
        if (kind !== 'all' && c.kind !== kind) return;
        var d = mk('button', 'hrx-card'); d.type = 'button'; d.style.cssText = 'text-align:inherit;font:inherit;color:inherit;cursor:pointer;width:100%';
        d.appendChild(mk('span', 'hrx-tag', c.kind === 'event' ? 'فعالية' : 'حصة تربية'));
        d.appendChild(mk('span', 'hrx-tag' + (c.status === 'done' ? '' : ' up'), c.status === 'done' ? 'منتهية' : 'قادمة'));
        d.appendChild(mk('h4', '', c.title));
        if (c.descr) d.appendChild(mk('p', '', c.descr));
        var meta = [c.grade && ('الصف ' + c.grade), c.duration_min && (c.duration_min + ' دقيقة')].filter(Boolean).join(' · ');
        if (meta) d.appendChild(mk('div', 'hrx-meta', meta));
        var lk = mk('div', 'hrx-lock', '🔒 هذه الحصة يراها المعلم فقط.'); lk.style.display = 'none'; lk.setAttribute('role', 'status'); d.appendChild(lk);
        d.onclick = function () { lk.style.display = ''; };
        grid.appendChild(d);
      });
      return;
    }
    chips.style.display = '';
    if (cards === null) { grid.appendChild(mk('div', 'hrx-empty', 'جارٍ التحميل…')); return; }
    var list = cards.filter(function (c) { return kind === 'all' || c.kind === kind; });
    if (errMsg) {
      var er = mk('div', 'hrx-empty', 'تعذّر تحميل البطاقات (' + errMsg + '). ');
      var rb = mk('button', 'hrx-btn', 'إعادة المحاولة'); rb.type = 'button'; rb.onclick = load; er.appendChild(rb);
      grid.appendChild(er); return;
    }
    if (!list.length) { grid.appendChild(mk('div', 'hrx-empty', 'لا توجد بطاقات بعد.')); return; }
    list.forEach(function (c) {
      var d = mk(c.kind === 'event' ? 'div' : 'a', 'hrx-card');
      if (c.kind !== 'event') { d.href = 'hr/t.html'; d.target = '_blank'; d.rel = 'noopener'; }
      d.appendChild(mk('span', 'hrx-tag', c.kind === 'event' ? 'فعالية' : 'حصة تربية'));
      d.appendChild(mk('span', 'hrx-tag' + (c.status === 'done' ? '' : ' up'), c.status === 'done' ? 'منتهية' : 'قادمة'));
      d.appendChild(mk('h4', '', c.title));
      if (c.descr) d.appendChild(mk('p', '', c.descr));
      var meta = [c.event_date, c.grade && ('الصف ' + c.grade), c.duration_min && (c.duration_min + ' دقيقة')].filter(Boolean).join(' · ');
      if (meta) d.appendChild(mk('div', 'hrx-meta', meta));
      if (c.kind !== 'event') d.appendChild(mk('div', 'hrx-meta', 'اضغط لفتح لوحة الحصة ←'));
      grid.appendChild(d);
    });
  }
  var errMsg = '';
  var titles = null;                              // عناوين عامة (للزائر)
  function loadTitles() {
    titles = null; draw();
    getBase().then(function (b) { return fetch(b + '/titles', { cache: 'no-store' }); })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { titles = j.titles || []; draw(); })
      .catch(function () { titles = []; draw(); });
  }
  function token() { try { return localStorage.getItem('sg_token') || ''; } catch (e) { return ''; } }
  function load() {
    cards = null; errMsg = ''; draw();
    getBase().then(function (b) {
      // الخادم نفسه يرفض غير المعلم (401)، فالقفل ليس شكليًا فقط
      return fetch(b + '/t/cards', { cache: 'no-store', headers: { 'x-sg-token': token() } }).then(function (r) {
        if (r.status === 401) throw new Error('انتهت الجلسة، سجّل الدخول من جديد');
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
    }).then(function (j) { cards = j.cards || []; draw(); })
      .catch(function (e) { cards = []; errMsg = String(e && e.message || e); draw(); });
  }

  /* أدوات المعلم: تظهر فقط عند الدخول كمعلم (window.SG_ROLE من 20-auth-ui.js) */
  function teacherBar() {
    tbar.textContent = '';
    if (window.SG_ROLE !== 'teacher') { tbar.style.display = 'none'; return; }
    tbar.style.display = 'flex';
    var a = mk('a', 'hrx-btn', '⚙️ لوحة الحصة وإدارة البطاقات'); a.href = 'hr/t.html'; a.target = '_blank'; a.rel = 'noopener'; tbar.appendChild(a);
  }

  /* ---------------- فتح/إغلاق الصفحة ---------------- */
  function open() {
    // نخفي بقية الأقسام كما يفعل نظام الصفحات (الصنف pg-hide موجود في style.css)
    $$('section[id],header[id]').forEach(function (e) { if (e !== sec) e.classList.add('pg-hide'); });
    sec.classList.remove('pg-hide');
    document.body.dataset.pg = ID;
    $$('#navLinks a').forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + ID); });
    teacherBar();
    if (window.SG_ROLE !== 'teacher') loadTitles(); else if (cards === null) load(); else draw();
    window.scrollTo(0, 0);
    try { history.replaceState(null, '', '#' + ID); } catch (e) {}
  }
  // أي صفحة أخرى تُعرض → تتغيّر body[data-pg] → نُخفي صفحتنا
  new MutationObserver(function () {
    if (document.body.dataset.pg !== ID) sec.classList.add('pg-hide');
  }).observe(document.body, { attributes: true, attributeFilter: ['data-pg'] });

  // النقر على أي رابط #hrlessons
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#' + ID + '"]');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();
    var hb = $('#hamburger'), nl = $('#navLinks');            // إغلاق قائمة الجوال
    hb && hb.classList.remove('open'); nl && nl.classList.remove('open'); document.body.classList.remove('menu-open');
    open();
  }, true);

  /* ---------------- البطاقة الأولى عند اختيار الصف + رابط القائمة ---------------- */
  function ensureLinks() {
    var g = $('.calm-grades');
    if (g && !$('[data-hr-card]', g)) {
      var c = mk('a', 'calm-gcard'); c.href = '#' + ID; c.setAttribute('data-hr-card', '1');
      var n = mk('span', 'calm-gnum', '🎓');
      var w = mk('span'), b = mk('b', '', 'حصص التربية والفعاليات'), s = mk('span', 's', window.SG_ROLE === 'teacher' ? 'حصص التربية والفعاليات في الصف' : '🔒 خاص بالمعلم · حصص التربية والفعاليات');
      w.append(b, s); c.append(n, w); g.insertBefore(c, g.firstChild);
    }
    var nl = $('#navLinks');
    if (nl && !$('[data-hr-nav]', nl)) {
      var li = mk('li'); li.setAttribute('data-hr-nav', '1');
      var a = mk('a', '', 'حصص التربية'); a.href = '#' + ID; li.appendChild(a);
      var first = nl.firstElementChild; first && first.nextSibling ? nl.insertBefore(li, first.nextSibling) : nl.appendChild(li);
    }
  }
  ensureLinks();
  // نظام الموقع قد يُعيد بناء الصفحة الرئيسية/القائمة؛ نُعيد إضافتهما إن اختفتا
  var obs = new MutationObserver(function () { ensureLinks(); });
  var h = $('#home'), nv = $('#navLinks');
  h && obs.observe(h, { childList: true, subtree: true });
  nv && obs.observe(nv, { childList: true });

  if (location.hash === '#' + ID) open();
})();
