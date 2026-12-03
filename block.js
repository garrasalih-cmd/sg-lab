/*sg-ui-v3*/
(function () {
  'use strict';
  try {
    if (document.getElementById('sg-ui3')) return;
    var T = [
      ['intro', '#3b82f6', '🧠'], ['bread', '#f97316', '🔌'], ['led', '#eab308', '💡'],
      ['buttons', '#a855f7', '🔘'], ['vars', '#ec4899', '📦'], ['analog', '#22c55e', '🌡️'],
      ['piezo', '#ef4444', '🔔'], ['pwm', '#14b8a6', '⚙️'], ['summary', '#f59e0b', '🏁']
    ];
    var P = ['#f59e0b', '#3b82f6', '#22c55e', '#a855f7', '#ef4444', '#14b8a6', '#ec4899', '#eab308'];
    var tint = function (a, b) { return 'color-mix(in srgb,' + a + ' ' + b + '%,transparent)'; };
    var css = [
      '.ardt-bar{display:grid!important;grid-template-columns:1fr;gap:12px;margin:14px 0 18px}',
      '@media(min-width:700px){.ardt-bar{grid-template-columns:1fr 1fr 1fr}}',
      '.ardt-btn{--c:#3b82f6;display:flex!important;align-items:center;gap:14px;width:100%;min-height:84px;padding:16px 18px;box-sizing:border-box;',
      'border:1px solid var(--border,rgba(128,128,128,.35));border-inline-start:5px solid var(--c);border-radius:var(--radius,16px);',
      'background:linear-gradient(to left,' + tint('var(--c)', 14) + ',transparent 70%),var(--surface,transparent);',
      'color:var(--text,inherit);font-size:16px;font-weight:700;text-align:right;cursor:pointer;transition:border-color .2s,transform .15s}',
      '.ardt-btn::before{content:var(--ic,"📘");flex:none;width:48px;height:48px;display:grid;place-items:center;border-radius:14px;font-size:28px;line-height:1;background:' + tint('var(--c)', 22) + '}',
      '.ardt-btn>span:first-child{flex:1}',
      '.ardt-btn:hover,.ardt-btn:focus-visible{border-color:var(--c);transform:translateY(-1px)}',
      '.ardt-btn.active{background:linear-gradient(to left,' + tint('var(--c)', 26) + ',transparent 80%),var(--surface,transparent);border-color:var(--c)}',
      '.ach-bar{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:10px;margin:14px 0}',
      '.ach-btn{--c:#3b82f6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:66px;padding:8px 10px;box-sizing:border-box;',
      'text-align:center;font-size:13px;font-weight:700;border-radius:14px;border:1px solid ' + tint('var(--c)', 55) + ';background:' + tint('var(--c)', 10) + '}',
      '.ach-btn::before{content:attr(data-ic);font-size:22px;line-height:1}',
      '.ach-btn.active{background:' + tint('var(--c)', 28) + ';border-color:var(--c);box-shadow:0 0 0 2px ' + tint('var(--c)', 40) + '}',
      '.calm-subj{--c:#38bdf8;min-height:84px;box-sizing:border-box;border-inline-start:5px solid var(--c)!important;',
      'background:linear-gradient(to left,' + tint('var(--c)', 14) + ',transparent 70%),var(--surface,transparent)!important}',
      '.calm-subjects .calm-subj .e{width:48px;height:48px;display:grid;place-items:center;border-radius:14px;font-size:28px;background:' + tint('var(--c)', 22) + '}',
      '.calm-subj:hover,.calm-subj:focus-visible{border-color:var(--c)!important}'
    ];
    T.forEach(function (t) { css.push('.ardt-btn[data-ardt="' + t[0] + '"]{--c:' + t[1] + ';--ic:"' + t[2] + '"}'); });
    P.forEach(function (c, i) { css.push('.calm-subjects>.calm-subj:nth-child(8n+' + (i + 1) + '){--c:' + c + '}'); });
    var st = document.createElement('style'); st.id = 'sg-ui3'; st.textContent = css.join('\n'); document.head.appendChild(st);

    var M = {
      'عارضة الفصل': ['🖥️', '#3b82f6'], 'صفحات الكتاب': ['📖', '#f59e0b'], 'دليل المعلم': ['🧑‍🏫', '#a855f7'],
      'مخطط درس': ['📝', '#10b981'], 'تمارين': ['✏️', '#ef4444']
    };
    function deco() {
      var bs = document.querySelectorAll('.ach-btn:not([data-ic])');
      for (var i = 0; i < bs.length; i++) {
        var m = M[(bs[i].textContent || '').trim()] || ['📌', '#64748b'];
        bs[i].setAttribute('data-ic', m[0]); bs[i].style.setProperty('--c', m[1]);
      }
    }
    var tm = 0;
    function later() { clearTimeout(tm); tm = setTimeout(deco, 60); }
    if (window.MutationObserver) new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true });
    deco(); setTimeout(deco, 500); setTimeout(deco, 1500);
  } catch (e) { /* واجهة تجميلية فقط: لا نكسر الموقع */ }
})();
