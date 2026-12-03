/* بوصلة — ترتيب شكلي: يضع زر اللغة بجانب زر الدخول في صف واحد (لا يغيّر وظيفة أي زر) */
(function () {
  'use strict';
  try {
    var n = 0;
    var t = setInterval(function () {
      var box = document.querySelector('.sg-user'), lang = document.getElementById('lang-switch');
      if (box && lang && lang.parentNode !== box) { box.appendChild(lang); clearInterval(t); }
      if (++n > 40) clearInterval(t);
    }, 250);
  } catch (e) { /* شكلي فقط */ }
})();
