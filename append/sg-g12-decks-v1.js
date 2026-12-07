/* sg-g12-decks-v1 — «كتاب المشروع»: داخل كل قسم أربعة تبويبات
   🖥️ العارضة (صور الشرائح) · 📖 صفحة الكتاب · 📋 الشرح والفحص (المحتوى القديم كما هو) · 📝 مخطط الدرس (للمعلم فقط).
   يُلحق بعد sg-g12-book-v1 دون تعديل أي سطر منه؛ يراقب عرض القسم الذي يبنيه ذلك الكود ويضيف التبويبات فوقه.
   الملفات (bucket site):
     base/g12book/NN/01.jpg … 09.jpg   العارضة (الجميع)
     base/g12book/NN/page.html        صفحة الكتاب (الجميع)
     base/teacher/g12book/NN/plan.html مخطط الدرس (المعلم فقط — الحجب في api/pub)
   للتراجع: احذف هذه الكتلة فقط. */
(function () {
  'use strict';
  var P = '#grade12 [data-subpanel="g12-book"]';
  var BASE = 'g12book/', TBASE = 'teacher/g12book/';
  /* عدد شرائح كل عارضة. القسم 07 بلا عارضة بعد: أضِف '07': 9 بعد رفع الصور */
  var DECK = { '01': 9, '02': 9, '03': 9, '04': 9, '05': 9, '06': 9, '08': 9, '09': 9, '10': 9, '11': 9, '12': 9, '13': 9, '14': 9, '15': 9, '16': 9 };
  /* شرائح مخفية لأن محتواها خاطئ؛ احذف الرقم من هنا بعد تصحيحها */
  var SKIP = { '16': [8] };
  var cur = null, attached = false, st = null, cache = {};

  function role() { var r = ''; try { r = window.SG_ROLE || localStorage.getItem('sg_role') || ''; } catch (e) {} return r || 'visitor'; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  var CSS = [
    '.gx-bar{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}',
    '.gx-tab{flex:1 1 auto;border-radius:999px;border:1px solid var(--k);background:#111827;color:#F1F5F9;padding:9px 14px;font:inherit;font-weight:700;cursor:pointer}',
    '.gx-tab[aria-selected=true]{background:var(--k);color:#0B1120}',
    '.gx-off{display:none!important}',
    '.gx-msg{padding:28px 12px;text-align:center;border:1px dashed #64748B;border-radius:14px;color:#CBD5E1}',
    '.gx-frame{border-radius:14px;border:2px solid var(--k);border-top-width:6px;overflow:hidden;background:#0B1120;min-height:180px;display:flex;align-items:center;justify-content:center;touch-action:pan-y}',
    '.gx-frame img{width:100%;height:auto;display:block}',
    '.gx-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 0}',
    '.gx-btn{border-radius:999px;border:1px solid var(--k);background:#111827;color:#F1F5F9;padding:9px 16px;font:inherit;font-weight:700;cursor:pointer}',
    '.gx-btn.main{background:var(--k);color:#0B1120}.gx-btn:disabled{opacity:.35;cursor:default}',
    '.gx-count{font-weight:700;color:var(--k)}',
    '.gb-view.gb-full .gx-panel{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column}',
    '.gb-view.gb-full .gx-deck{flex:1;min-height:0;display:flex;flex-direction:column}',
    '.gb-view.gb-full .gx-frame{flex:1;min-height:0}',
    '.gb-view.gb-full .gx-frame img{max-height:100%;width:auto;max-width:100%;object-fit:contain}',
    /* صفحة الكتاب (ورقة A4 بيضاء) */
    '.gx-copy{margin:0 0 10px}',
    '.gb-pgwrap{display:flex;justify-content:center}',
    '.gb-pg{position:relative;width:100%;max-width:720px;box-sizing:border-box;background:#fff;color:#111;border-radius:6px;box-shadow:0 6px 22px rgba(0,0,0,.45);padding:28px 30px;font-family:"David","Arial",sans-serif;font-size:16px;line-height:1.95;text-align:right;overflow:hidden}',
    '.gb-pg h2{margin:6px 0 12px;font-size:1.35em;color:#0B1F3A}.gb-pg h3{margin:14px 0 6px;font-size:1.05em;color:#0B1F3A}',
    '.gb-pg p{margin:6px 0}.gb-pg .c{text-align:center}.gb-pg .r{text-align:right}.gb-pg .big{font-size:1.7em}',
    '.gb-pg .ln{display:inline-block;border-bottom:1px solid #111;height:1.1em;vertical-align:baseline;margin:0 4px}',
    '.gb-pg .gap{height:26px}.gb-pg .gap0{margin:8px 0}',
    '.gb-pg .mute{color:#64748B;font-size:.86em}',
    '.gb-pg .logo{margin:0 0 8px;text-align:center}.gb-pg .logo img{height:54px;width:auto;max-width:60%}',
    '.gb-pg .ribbon{position:absolute;top:14px;inset-inline-start:-34px;transform:rotate(-35deg);background:#FBBF24;color:#111;font-weight:700;font-size:.72em;padding:3px 40px;box-shadow:0 2px 5px rgba(0,0,0,.25)}',
    '.gb-pg table{width:100%;border-collapse:collapse;margin:8px 0;font-size:.9em;line-height:1.5}',
    '.gb-pg th,.gb-pg td{border:1px solid #475569;padding:6px 8px;text-align:right;vertical-align:top}.gb-pg th{background:#E2E8F0}',
    '.gb-pg td{min-height:1.8em}',
    '.gb-pg .ph{border:2px dashed #94A3B8;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#64748B;padding:10px;margin:8px 0;font-size:.9em}',
    '.gb-pg .warn{background:#FEF3C7;border:1px solid #F59E0B;border-radius:8px;padding:6px 10px;font-size:.88em}',
    '.gb-pg .quote{border-inline-start:4px solid #0EA5E9;background:#F1F5F9;padding:8px 12px;margin:8px 0}',
    '.gb-pg .toc{margin:8px 0}.gb-pg .toc-r{display:flex;align-items:baseline;gap:6px}.gb-pg .toc-r i{flex:1;border-bottom:1px dotted #64748B;height:.7em}',
    '.gb-pg .code{direction:ltr;text-align:left;background:#0F172A;color:#E2E8F0;border-radius:8px;padding:10px;overflow-x:auto;font:12px/1.55 monospace;white-space:pre}',
    '.gb-pg .refs{direction:ltr;text-align:left;padding-inline-start:18px}',
    '.gb-pg .q{font-weight:700;margin:12px 0 0}.gb-pg .ans{border-bottom:1px solid #94A3B8;height:1.9em}',
    '.gb-pg .eq{font-weight:700}',
    '.gb-pg .gb-pgtip{margin:16px 0 0;padding-top:8px;border-top:1px dashed #CBD5E1;color:#475569;font-size:.82em;line-height:1.6}',
    /* مخطط الدرس */
    '.gb-pl{color:#E5E7EB;line-height:1.8}.gb-pl h4{color:var(--k);margin:16px 0 6px}.gb-pl ul{margin:4px 0;padding-inline-start:22px}',
    '.gb-pl-head{display:flex;flex-direction:column;gap:2px;padding:12px;border-radius:14px;background:linear-gradient(135deg,#0EA5E9,#6366F1 60%,#A855F7);color:#fff}.gb-pl-head span{font-weight:700}',
    '.gb-pl-meta{margin:8px 0;color:#CBD5E1}',
    '.gb-pl-top{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:10px 14px;border-radius:14px;background:linear-gradient(135deg,#0EA5E9,#6366F1 60%,#A855F7);color:#fff}',
    '.gb-pl-top img{height:46px;width:auto;background:#fff;border-radius:10px;padding:5px 10px}.gb-pl-top div{display:flex;flex-direction:column}.gb-pl-top span{font-size:.9em;opacity:.95}',
    '.gb-pl-chips{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.gb-pl-chips i{font-style:normal;background:rgba(148,163,184,.18);border-radius:999px;padding:2px 12px;font-size:.88em}',
    '.gb-pl .tbl-scroll{overflow-x:auto}',
    '.gx-logo{display:flex;flex-direction:column;align-items:center;gap:14px;padding:18px}.gx-logo img{max-width:100%;width:360px;background:#fff;border-radius:14px;padding:16px}',
    '.gx-logo a{display:inline-block;padding:10px 18px;border-radius:12px;background:#0EA5E9;color:#fff;font-weight:700;text-decoration:none}',
    '.gb-pl code{background:#0B1120;padding:1px 6px;border-radius:6px}'
  ].join('\n');

  function css() {
    if (document.getElementById('gx-css')) return;
    var s = el('style'); s.id = 'gx-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  /* ---------- جلب HTML (صفحة / مخطط) ---------- */
  function load(path, box, after) {
    if (cache[path]) { box.innerHTML = cache[path]; if (after) after(box); return; }
    box.innerHTML = '<p class="gx-msg">⏳ جارٍ التحميل…</p>';
    fetch(path).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
      cache[path] = t; box.innerHTML = t; if (after) after(box);
    }).catch(function () {
      box.innerHTML = '<p class="gx-msg">تعذّر تحميل المحتوى. تأكد أن الملف مرفوع وأن الاتصال يعمل.</p>';
    });
  }

  /* ---------- العارضة ---------- */
  function deck(panel, id) {
    st = null;
    var n = DECK[id];
    if (!n) { panel.innerHTML = '<p class="gx-msg">لا توجد عارضة لهذا القسم بعد. الشرح النصي في تبويب «📋 الشرح والفحص».</p>'; return; }
    var list = [], i;
    for (i = 1; i <= n; i++) if ((SKIP[id] || []).indexOf(i) < 0) list.push(i);
    panel.innerHTML = '<div class="gx-deck"><div class="gx-frame"><img alt="" decoding="async"></div>' +
      '<div class="gx-nav"><button type="button" class="gx-btn" data-gx="prev">→ السابق</button><span class="gx-count" dir="ltr"></span>' +
      '<button type="button" class="gx-btn main" data-gx="next">التالي ←</button></div></div>';
    var img = panel.querySelector('img'), count = panel.querySelector('.gx-count');
    var s = { id: id, list: list, k: 0, panel: panel };
    function src(k) { return BASE + id + '/' + pad(list[k]) + '.jpg'; }
    s.show = function () {
      img.onerror = function () { img.removeAttribute('src'); img.parentNode.innerHTML = '<p class="gx-msg">صور هذه العارضة غير مرفوعة بعد.</p>'; };
      img.src = src(s.k);
      count.textContent = (s.k + 1) + ' / ' + list.length;
      panel.querySelector('[data-gx="prev"]').disabled = s.k === 0;
      panel.querySelector('[data-gx="next"]').disabled = s.k >= list.length - 1;
      if (s.k + 1 < list.length) { var pre = new Image(); pre.src = src(s.k + 1); }
    };
    s.go = function (d) { var m = s.k + d; if (m >= 0 && m < list.length) { s.k = m; s.show(); } };
    var x0 = null, y0 = null, fr = panel.querySelector('.gx-frame');
    fr.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
    fr.addEventListener('touchend', function (e) {
      if (x0 === null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) s.go(dx < 0 ? 1 : -1);   /* سحب لليسار = التالي */
    }, { passive: true });
    st = s; s.show();
  }

  /* ---------- صفحة الكتاب ---------- */
  function page(panel, id) {
    st = null;
    panel.innerHTML = '<p class="gx-copy"><button type="button" class="gx-btn" data-gx="copy">📋 نسخ نص الصفحة</button></p><div class="gx-body"></div>';
    load(BASE + id + '/page.html', panel.querySelector('.gx-body'));
  }
  function copyText(panel) {
    var pg = panel.querySelector('.gb-pg'); if (!pg) return;
    var tips = pg.querySelectorAll('.gb-pgtip'), i;                      /* التلميح ليس من نص الصفحة */
    for (i = 0; i < tips.length; i++) tips[i].style.display = 'none';
    var txt = pg.innerText, b = panel.querySelector('[data-gx="copy"]');
    for (i = 0; i < tips.length; i++) tips[i].style.display = '';
    function done() { if (b) { b.textContent = '✓ نُسخ'; setTimeout(function () { b.textContent = '📋 نسخ نص الصفحة'; }, 1600); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { fallback(txt); done(); });
    else { fallback(txt); done(); }
  }
  function fallback(t) { var a = el('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }

  /* ---------- مخطط الدرس (المعلم فقط) ---------- */
  function plan(panel, id) {
    st = null;
    if (role() !== 'teacher') { panel.innerHTML = '<p class="gx-msg">هذا التبويب للمعلم فقط.</p>'; return; }
    panel.innerHTML = '<div class="gx-body"></div>';
    load(TBASE + id + '/plan.html', panel.querySelector('.gx-body'));
  }

  /* ---------- شعار المدرسة (تنزيل للطلاب) ---------- */
  function logoTab(panel) {
    st = null;
    panel.innerHTML = '<div class="gx-logo"><img src="' + BASE + 'logo/school-logo.png" alt="شعار المدرسة"><p>شعار المدرسة · סמל בית הספר (PNG بخلفية شفافة)</p>' +
      '<a href="' + BASE + 'logo/school-logo.png" download="school-logo.png">⬇️ تنزيل الشعار</a>' +
      '<p class="gx-msg">ضعه في أعلى الغلاف وصفحات الكتاب بدل نص «School Logo».</p></div>';
  }

  /* ---------- بناء التبويبات فوق عرض القسم ---------- */
  function teardown(view) {
    var a = view.querySelector('.gx-bar'), b = view.querySelector('.gx-panel');
    if (a) a.remove(); if (b) b.remove();
    var stage = view.querySelector('.gb-stage'), nav = view.querySelector('.gb-nav');
    if (stage) stage.classList.remove('gx-off'); if (nav) nav.classList.remove('gx-off');
    st = null;
  }
  function build(view, id) {
    teardown(view);
    var stage = view.querySelector('.gb-stage'), nav = view.querySelector('.gb-nav');
    var tabs = [['deck', '🖥️ العارضة'], ['page', '📖 صفحة الكتاب'], ['text', '📋 الشرح والفحص'], ['logo', '🏫 الشعار']];
    if (role() === 'teacher') tabs.push(['plan', '📝 مخطط الدرس']);
    var bar = el('div', 'gx-bar'), panel = el('div', 'gx-panel');
    tabs.forEach(function (t) {
      var b = el('button', 'gx-tab', t[1]); b.type = 'button'; b.setAttribute('data-gx-tab', t[0]); b.setAttribute('aria-selected', 'false'); bar.appendChild(b);
    });
    view.insertBefore(bar, stage); view.insertBefore(panel, stage);
    function select(t) {
      [].forEach.call(bar.children, function (b) { b.setAttribute('aria-selected', b.getAttribute('data-gx-tab') === t ? 'true' : 'false'); });
      var text = t === 'text';
      stage.classList.toggle('gx-off', !text); if (nav) nav.classList.toggle('gx-off', !text); panel.classList.toggle('gx-off', text);
      if (t === 'deck') deck(panel, id); else if (t === 'page') page(panel, id); else if (t === 'plan') plan(panel, id); else if (t === 'logo') logoTab(panel); else st = null;
    }
    bar.addEventListener('click', function (e) { var b = e.target.closest('[data-gx-tab]'); if (b) select(b.getAttribute('data-gx-tab')); });
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gx]'); if (!b) return; var a = b.getAttribute('data-gx');
      if (a === 'next' && st) st.go(1); else if (a === 'prev' && st) st.go(-1); else if (a === 'copy') copyText(panel);
    });
    select(DECK[id] ? 'deck' : 'text');
  }

  /* ---------- مراقبة عرض القسم الذي يبنيه الكود الأصلي ---------- */
  function sync() {
    var root = document.querySelector(P + ' .gb-root'); if (!root) return;
    var view = root.querySelector('.gb-view'), stage = view && view.querySelector('.gb-stage');
    if (!view || !stage) return;
    if (view.classList.contains('gb-hide')) { cur = null; teardown(view); return; }
    var first = stage.firstElementChild;
    if (!first) return;
    if (first.tagName !== 'H4') { cur = null; teardown(view); return; }   /* «الدليل العام» */
    var m = /(\d+)\s*\./.exec(first.textContent); if (!m) return;
    var id = pad(+m[1]);
    if (cur === id && view.querySelector('.gx-bar')) return;
    cur = id; build(view, id);
  }
  function attach() {
    if (attached) return;
    var root = document.querySelector(P + ' .gb-root'); if (!root) return;
    var view = root.querySelector('.gb-view'), stage = view && view.querySelector('.gb-stage'); if (!view || !stage) return;
    attached = true; css();
    var mo = new MutationObserver(sync);
    mo.observe(view, { attributes: true, attributeFilter: ['class'] });
    mo.observe(stage, { childList: true });
    document.addEventListener('keydown', function (e) {
      if (!st || !st.panel.offsetParent || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'ArrowLeft') st.go(1); else if (e.key === 'ArrowRight') st.go(-1);
    });
    sync();
  }
  function init() { attach(); if (!attached) new MutationObserver(function () { attach(); }).observe(document.querySelector('#grade12') || document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
