/* =====================================================================
   حصص التربية والفعاليات — تبويب مستقل في الموقع
   • بطاقة «حصص التربية والفعاليات» أول بطاقة عند اختيار الصف + رابط في القائمة العلوية.
   • صفحة معلومات فقط: بطاقات (نوع، عنوان، وصف، تاريخ، صف، حالة) مع فلتر الكل/حصص/فعاليات.
   • لا يعرض أي رابط استمارة ولا بيانات طلاب. للمعلم فقط (بعد الدخول): زر لوحة الحصة وإدارة البطاقات.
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
    '.hrx-empty{padding:16px;border:1px dashed var(--border-strong,var(--border));border-radius:var(--radius);color:var(--muted)}',
    '.hrx-tbar{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 16px}',
    '.hrx-btn{font:inherit;font-size:14px;padding:9px 16px;border-radius:999px;border:1px solid var(--border-strong,var(--border));background:none;color:var(--text);cursor:pointer;text-decoration:none}',
    '.hrx-btn:hover{border-color:var(--cyan);color:var(--cyan)}'
  ].join('\n');
  var st = mk('style'); st.id = 'hrx-css'; st.textContent = css; document.head.appendChild(st);

  /* ---------------- عنوان الدالة hr (من config.js) ---------------- */
  var hrBase = null;
  function getBase() {
    if (hrBase) return Promise.resolve(hrBase);
    var c = window.SG_CONFIG && window.SG_CONFIG.API;
    var p = c ? Promise.resolve(c) : fetch('config.js').then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/API:\s*['"]([^'"]+)['"]/); return m ? m[1] : null;
    });
    return p.then(function (api) { hrBase = api ? api.replace(/\/api\/?$/, '/hr') : null; return hrBase; });
  }

  /* ---------------- بناء الصفحة ---------------- */
  var sec = mk('section', 'section wrap pg-hide'); sec.id = ID;
  sec.appendChild(mk('h3', '', 'حصص التربية والفعاليات'));
  sec.appendChild(mk('p', 'hrx-sub', 'معلومات عن حصص التربية والفعاليات في الصف: العنوان والموعد والحالة.'));
  var tbar = mk('div', 'hrx-tbar'); tbar.hidden = true; sec.appendChild(tbar);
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
    if (cards === null) { grid.appendChild(mk('div', 'hrx-empty', 'جارٍ التحميل…')); return; }
    var list = cards.filter(function (c) { return kind === 'all' || c.kind === kind; });
    if (!list.length) { grid.appendChild(mk('div', 'hrx-empty', 'لا توجد بطاقات بعد.')); return; }
    list.forEach(function (c) {
      var d = mk('div', 'hrx-card');
      d.appendChild(mk('span', 'hrx-tag', c.kind === 'event' ? 'فعالية' : 'حصة تربية'));
      d.appendChild(mk('span', 'hrx-tag' + (c.status === 'done' ? '' : ' up'), c.status === 'done' ? 'منتهية' : 'قادمة'));
      d.appendChild(mk('h4', '', c.title));
      if (c.descr) d.appendChild(mk('p', '', c.descr));
      var meta = [c.event_date, c.grade && ('الصف ' + c.grade), c.duration_min && (c.duration_min + ' دقيقة')].filter(Boolean).join(' · ');
      if (meta) d.appendChild(mk('div', 'hrx-meta', meta));
      grid.appendChild(d);
    });
  }
  function load() {
    getBase().then(function (b) {
      if (!b) throw 0;
      return fetch(b + '/cards', { cache: 'no-store' }).then(function (r) { return r.json(); });
    }).then(function (j) { cards = j.cards || []; draw(); })
      .catch(function () { cards = []; draw(); });
  }

  /* أدوات المعلم: تظهر فقط عند الدخول كمعلم (window.SG_ROLE من 20-auth-ui.js) */
  function teacherBar() {
    tbar.textContent = '';
    if (window.SG_ROLE !== 'teacher') { tbar.hidden = true; return; }
    tbar.hidden = false;
    var a = mk('a', 'hrx-btn', '⚙️ لوحة الحصة وإدارة البطاقات'); a.href = 'hr/t.html'; a.target = '_blank'; a.rel = 'noopener'; tbar.appendChild(a);
  }

  /* ---------------- فتح/إغلاق الصفحة ---------------- */
  function open() {
    // نخفي بقية الأقسام كما يفعل نظام الصفحات (الصنف pg-hide موجود في style.css)
    $$('section[id],header[id]').forEach(function (e) { if (e !== sec) e.classList.add('pg-hide'); });
    sec.classList.remove('pg-hide');
    document.body.dataset.pg = ID;
    $$('#navLinks a').forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + ID); });
    teacherBar(); if (cards === null) load(); else draw();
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
      var w = mk('span'), b = mk('b', '', 'حصص التربية والفعاليات'), s = mk('span', 's', 'حصص التربية والفعاليات في الصف');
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
