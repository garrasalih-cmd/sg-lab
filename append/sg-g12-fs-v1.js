/* sg-g12-fs-v1 — «ملء الشاشة» لعارضة كتاب المشروع: تملأ الشاشة كلها (واجهة المتصفح تختفي حيث يدعمها الجهاز)،
   تختفي التبويبات، والصورة تتمدد، وأزرار السابق/التالي والخروج تطفو فوقها. يُلحق بعد sg-g12-decks-v1. للتراجع: احذف الكتلة. */
(function () {
  'use strict';
  var P = '#grade12 [data-subpanel="g12-book"]';
  var CSS = [
    '.gb-view.gb-full.gx-deckmode{padding:0;background:#000}',
    '.gb-view.gb-full.gx-deckmode .gx-bar{display:none}',
    '.gb-view.gb-full.gx-deckmode .gb-top{position:absolute;top:8px;inset-inline:8px;z-index:5;display:flex;justify-content:space-between;opacity:.92}',
    '.gb-view.gb-full.gx-deckmode .gx-panel{position:relative;flex:1;min-height:0;overflow:hidden}',
    '.gb-view.gb-full.gx-deckmode .gx-deck{position:absolute;inset:0;display:block}',
    '.gb-view.gb-full.gx-deckmode .gx-frame{position:absolute;inset:0;border:0;border-radius:0;background:#000;min-height:0}',
    '.gb-view.gb-full.gx-deckmode .gx-frame img{width:100%;height:100%;max-width:none;max-height:none;object-fit:contain}',
    '.gb-view.gb-full.gx-deckmode .gx-nav{position:absolute;left:10px;right:10px;bottom:10px;margin:0;z-index:5;pointer-events:none}',
    '.gb-view.gb-full.gx-deckmode .gx-nav>*{pointer-events:auto;opacity:.9}',
    '.gb-view.gb-full.gx-deckmode .gx-count{background:rgba(0,0,0,.55);padding:4px 12px;border-radius:999px}'
  ].join('\n');
  function view() { return document.querySelector(P + ' .gb-view'); }
  function mark() {
    var v = view(); if (!v) return;
    var p = v.querySelector('.gx-panel'), on = !!(p && !p.classList.contains('gx-off') && p.querySelector('.gx-deck'));
    v.classList.toggle('gx-deckmode', on);
  }
  function enter(v) {
    var f = v.requestFullscreen || v.webkitRequestFullscreen;
    try { if (f && !document.fullscreenElement && !document.webkitFullscreenElement) { var r = f.call(v); if (r && r.catch) r.catch(function () {}); } } catch (e) {}
  }
  function leave() {
    var f = document.exitFullscreen || document.webkitExitFullscreen;
    try { if (f && (document.fullscreenElement || document.webkitFullscreenElement)) { var r = f.call(document); if (r && r.catch) r.catch(function () {}); } } catch (e) {}
  }
  function init() {
    if (!document.getElementById('gx-fs-css')) { var s = document.createElement('style'); s.id = 'gx-fs-css'; s.textContent = CSS; document.head.appendChild(s); }
    /* الزر الأصلي يبدّل gb-full أولاً (مستمع الجذر)، ثم نُدخل/نُخرج وضع الشاشة الكاملة الحقيقي */
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest(P + ' [data-gb="full"], ' + P + ' [data-gb="back"]'); if (!b) return;
      var v = view(); if (!v) return;
      if (v.classList.contains('gb-full')) enter(v); else leave();
    });
    function onFs() {
      var v = view(); if (!v) return;
      if (!document.fullscreenElement && !document.webkitFullscreenElement && v.classList.contains('gb-full') && v.__gxFs) {
        var b = v.querySelector('[data-gb="full"]'); if (b) b.click();   /* خرج المستخدم بزر Esc/إيماءة النظام */
      }
      v.__gxFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    }
    document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);
    new MutationObserver(mark).observe(document.querySelector('#grade12') || document.body, { attributes: true, childList: true, subtree: true, attributeFilter: ['class'] });
    mark();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
