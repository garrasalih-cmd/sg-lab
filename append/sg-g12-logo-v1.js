/* sg-g12-logo-v1 — شعار المدرسة الحقيقي على كل شريحة في عارضات كتاب المشروع (أسفل اليمين، فوق علامة المنصّة).
   CSS فقط. النص المرسوم «School Logo» داخل صور الشرائح لا يُزال من هنا (يحتاج إعادة توليد الشرائح). للتراجع: احذف الكتلة. */
(function () {
  'use strict';
  if (document.getElementById('gx-logo-css')) return;
  var s = document.createElement('style'); s.id = 'gx-logo-css';
  s.textContent = '.gx-frame{position:relative}' +
    '.gx-frame::after{content:"";position:absolute;right:1.6%;bottom:2.4%;width:14%;max-width:150px;aspect-ratio:920/272;background:#fff url(g12book/logo/school-logo.png) center/84% no-repeat;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.4);pointer-events:none;z-index:2}' +
    '.gb-view.gb-full.gx-deckmode .gx-frame::after{right:10px;bottom:62px;width:min(16vw,170px)}';
  document.head.appendChild(s);
})();
