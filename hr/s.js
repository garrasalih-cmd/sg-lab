// ===== s.js : صفحة الطالب (داخل الموقع) =====
// تتصل بالدالة hr فقط. لا تسجيل دخول، ولا مفاتيح، ولا تتبّع.
const HR = (self.SG_CONFIG.API || "").replace(/\/api\/?$/, "/hr");
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const getParam = n => new URLSearchParams(location.search).get(n);
const isUuid = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s || "");
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
window.configOk = !!HR;
// الطالب بلا حساب. الصفحة تسأل الدالة hr عن مرحلة الحصة كل 3 ثوانٍ وتتبدّل تلقائيًا.

const sessionId = getParam("s");           // رقم الحصة من رابط QR
const KEY_DRAFT = "f_draft_" + sessionId;  // مفتاح حفظ المسودة في الهاتف
const KEY_TOKEN = "f_token_" + sessionId;  // رمز عشوائي لمنع الإرسال المزدوج
const KEY_DONE  = "f_done_"  + sessionId;  // علامة: أُرسلت الإجابة
const KEY_WORD  = "f_word_"  + sessionId;  // علامة: أُرسلت الكلمة (المرحلة 1)
const KEY_VOTE  = "f_vote_"  + sessionId;  // علامة: تم التصويت (المرحلة 4)
const KEY_COMMIT= "f_commit_"+ sessionId;  // علامة: وافق على العقد (المرحلة 5)

let stage = 0;          // المرحلة الحالية
let options = [];       // بنود التصويت (المرحلة 4)
let contract = [];      // بنود العقد النهائية (المرحلة 5)
// رمز عشوائي يبقى في هذا المتصفح: يمنع التكرار (ليس حماية مطلقة: من يمسح بيانات المتصفح يستطيع الإرسال ثانية)
function getToken() {
  let tk = localStorage.getItem(KEY_TOKEN);
  if (!tk) { tk = crypto.randomUUID(); localStorage.setItem(KEY_TOKEN, tk); }
  return tk;
}
const flag = k => localStorage.getItem(k) === "1";
let page = 1;           // صفحة الاستمارة الحالية (1-4)
let wantForm = false;   // طالب لم يُنهِ استمارته ويريد العودة في المرحلة 3

const views = ["error","wait","soon","look","end","done","word","wordok","vote","voteok","commit","commitok"].map(n => "v-" + n);
function show(id) {  // إظهار شاشة واحدة وإخفاء الباقي
  [...views, "v-form"].forEach(v => $("#" + v).classList.toggle("hidden", v !== id));
}
function fail(t) { $("#errText").textContent = t; show("v-error"); }

// ---------- عرض الشاشة المناسبة حسب المرحلة ----------
function render() {
  const done = localStorage.getItem(KEY_DONE) === "1";
  if (stage === 0) return show("v-wait");
  if (stage === 1) return show(flag(KEY_WORD) ? "v-wordok" : "v-word");
  if (stage === 4) { buildVoteList(); return show(flag(KEY_VOTE) ? "v-voteok" : "v-vote"); }
  if (stage === 5) { buildContract(); return show(flag(KEY_COMMIT) ? "v-commitok" : "v-commit"); }
  if (stage === 6) return show("v-end");
  if (stage === 2) return done ? show("v-done") : show("v-form");
  if (stage === 3) {
    if (!done && wantForm) return show("v-form");
    $("#btnBack").classList.toggle("hidden", done); // زر العودة لمن لم يرسل
    return show("v-look");
  }
  show("v-soon");
}

// ---------- قراءة حالة الحصة بالاستطلاع ----------
async function loadState() {
  try {
    const r = await fetch(HR + "/state?s=" + sessionId, { cache: "no-store" });
    if (r.status === 404 || r.status === 400) return fail("الرابط غير صحيح أو انتهت الحصة.");
    const data = await r.json();
    const sig = JSON.stringify([data.stage, data.options || null, data.contract || null]);
    if (sig !== lastSig || !loaded) {   // نعيد الرسم فقط عند تغيّر المرحلة أو البنود
      lastSig = sig; stage = data.stage; options = data.options || []; contract = data.contract || []; loaded = true; render();
    }
  } catch (e) { /* انقطاع مؤقت: نحاول بعد 3 ثوانٍ */ }
}
let loaded = false, lastSig = "";
function listen() { setInterval(loadState, 3000); }

// ---------- بناء أزرار المقياس 1-5 ----------
const FACES = ["😞","🙁","😐","🙂","😄"];
$$(".rating").forEach(box => {
  for (let i = 1; i <= 5; i++) {
    const b = el("button", "", box.dataset.faces ? FACES[i-1] : String(i));
    b.type = "button"; b.dataset.v = i; b.setAttribute("aria-label", i);
    b.onclick = () => {                       // الضغط مرة ثانية يلغي الاختيار
      const was = b.classList.contains("on");
      $$("button", box).forEach(x => x.classList.remove("on"));
      if (!was) b.classList.add("on");
      saveDraft();
    };
    box.appendChild(b);
  }
});

// ---------- جمع الإجابات من الصفحة ----------
const val = n => { const e = $(`[name="${n}"]`); return e ? e.value.trim() : ""; };
const checked = n => $$(`[name="${n}"]:checked`).map(x => x.value);
const rate = n => { const b = $(`.rating[data-name="${n}"] .on`); return b ? +b.dataset.v : null; };
const skipped = n => !!$(`[name="${n}"]`).closest(".block").classList.contains("skipped");

function collect() {
  return {
    q1: skipped("q1") ? "" : val("q1"), q2: skipped("q2") ? "" : val("q2"),
    q3: checked("q3"), q3_other: val("q3_other"),
    s4: rate("s4"), s5: rate("s5"), s6: rate("s6"), s7: rate("s7"), s8: rate("s8"),
    q9: val("q9"), q10: checked("q10"), q11: val("q11"),
    q12: checked("q12")[0] || null,
    q13: rate("q13"), q14: checked("q14")[0] || null,
    q14_name: val("q14_name")
  };
}

// ---------- حفظ المسودة تلقائيًا في الهاتف (localStorage) ----------
function saveDraft() {
  try { localStorage.setItem(KEY_DRAFT, JSON.stringify({ d: collect(), page,
        sk: $$(".block.skipped textarea").map(t => t.name) })); } catch (e) {}
}
function restoreDraft() {
  let s; try { s = JSON.parse(localStorage.getItem(KEY_DRAFT) || "null"); } catch (e) {}
  if (!s) return;
  const d = s.d;
  ["q1","q2","q3_other","q9","q11","q14_name"].forEach(n => { $(`[name="${n}"]`).value = d[n] || ""; });
  $$('[name="q3"],[name="q10"]').forEach(c => c.checked = (d[c.name] || []).includes(c.value));
  $$('[name="q12"],[name="q14"]').forEach(c => c.checked = d[c.name] === c.value);
  ["s4","s5","s6","s7","s8","q13"].forEach(n => {
    $$(`.rating[data-name="${n}"] button`).forEach(b => b.classList.toggle("on", +b.dataset.v === d[n]));
  });
  (s.sk || []).forEach(n => $(`[name="${n}"]`).closest(".block").classList.add("skipped"));
  $("#nameBox").classList.toggle("hidden", d.q14 !== "yes");
  page = s.page || 1;
}
$("#v-form").addEventListener("input", saveDraft);
$("#v-form").addEventListener("change", () => {
  // حقل الاسم يظهر فقط عند اختيار "نعم"
  $("#nameBox").classList.toggle("hidden", checked("q14")[0] !== "yes");
  saveDraft();
});

// زر "تخطّي هذا السؤال" للسؤالين المطلوبين (يناسب طلاب الدعم الخاص)
$$(".skip").forEach(b => b.onclick = () => {
  const blk = b.closest(".block"); blk.classList.toggle("skipped");
  b.textContent = blk.classList.contains("skipped") ? "إلغاء التخطّي" : "تخطّي هذا السؤال";
  saveDraft();
});

// ---------- التنقّل بين صفحات الاستمارة ----------
function showPage() {
  $$(".page").forEach(p => p.classList.toggle("hidden", +p.dataset.page !== page));
  $("#pgNum").textContent = page;
  $("#pgBar").style.width = (page * 25) + "%";
  $("#btnPrev").classList.toggle("hidden", page === 1);
  $("#btnNext").classList.toggle("hidden", page === 4);
  $("#btnSend").classList.toggle("hidden", page !== 4);
  $("#formMsg").classList.add("hidden");
  window.scrollTo(0, 0);
}
function pageOk() {  // في الصفحة 1 السؤالان 1 و2 مطلوبان ما لم يُتخطَّيا
  if (page !== 1) return true;
  for (const n of ["q1","q2"]) {
    if (!skipped(n) && !val(n)) return false;
  }
  return true;
}
function warn(t) { const m = $("#formMsg"); m.textContent = t; m.classList.remove("hidden"); }
$("#btnNext").onclick = () => {
  if (!pageOk()) return warn("أجب عن السؤالين أو اضغط «تخطّي هذا السؤال».");
  page++; saveDraft(); showPage();
};
$("#btnPrev").onclick = () => { page--; saveDraft(); showPage(); };
$("#btnBack").onclick = () => { wantForm = true; render(); };

// ---------- الإرسال ----------
$("#v-form").addEventListener("submit", async e => {
  e.preventDefault();
  if (!pageOk()) return warn("ارجع للصفحة 1 وأجب عن السؤالين أو تخطَّهما.");
  const btn = $("#btnSend"); btn.disabled = true; btn.textContent = "جارٍ الإرسال...";

  // رمز عشوائي يبقى في هذا المتصفح: إن ضغط الطالب مرتين لا يُقبل إلا مرة (قيد unique في القاعدة)
  const token = getToken();

  const d = collect();
  // لا نرسل الاسم إلا إذا اختار "نعم"
  if (d.q14 !== "yes") d.q14_name = null; else d.q14_name = d.q14_name || null;
  
  // الإرسال إلى الدالة hr (تتحقق من المرحلة وتنظّف الحقول، وتتجاهل التكرار بنفس الرمز)
  let ok = false;
  try {
    const r = await fetch(HR + "/respond", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ s: sessionId, token, d }) });
    ok = r.ok;
    if (r.status === 409) { btn.disabled = false; btn.textContent = "إرسال"; return warn("الاستمارة مغلقة الآن."); }
  } catch (e) {}
  if (!ok) {
    btn.disabled = false; btn.textContent = "إرسال";
    return warn("لم يصل الإرسال. تأكد من الإنترنت وأعد المحاولة (إجابتك محفوظة).");
  }
  localStorage.setItem(KEY_DONE, "1");
  localStorage.removeItem(KEY_DRAFT);
  // رسالة لطيفة لمن اختار 1 أو 2 في سؤال 13 أو "نعم" في 14
  if ((d.q13 && d.q13 <= 2) || d.q14 === "yes") {
    const c = $("#careMsg");
    c.textContent = "يسعدنا أن تتحدث مع المربي أو المستشارة (יועצת) متى شئت. أنت لست وحدك 💚";
    c.classList.remove("hidden");
  }
  wantForm = false; show("v-done");
});

// ---------- المرحلة 1: كلمة واحدة ----------
async function post(path, body) {   // إرسال عام: يرجع "ok" أو "closed" أو "fail"
  try {
    const r = await fetch(HR + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (r.status === 409) return "closed";
    return r.ok ? "ok" : "fail";
  } catch (e) { return "fail"; }
}
function say(id, t) { const m = $(id); m.textContent = t; m.classList.remove("hidden"); }
$("#btnWord").onclick = async () => {
  const w = $("#wordIn").value.replace(/\s+/g, " ").trim();
  if (!w) return say("#wordMsg", "اكتب كلمة واحدة.");
  const b = $("#btnWord"); b.disabled = true;
  const r = await post("/word", { s: sessionId, token: getToken(), word: w });
  b.disabled = false;
  if (r === "closed") return say("#wordMsg", "انتهى وقت هذه الخطوة.");
  if (r !== "ok") return say("#wordMsg", "لم يصل الإرسال، أعد المحاولة.");
  localStorage.setItem(KEY_WORD, "1"); render();
};
$("#wordIn").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("#btnWord").click(); } });

// ---------- المرحلة 4: التصويت (حتى 3 بنود) ----------
function buildVoteList() {
  const box = $("#voteList"); if (box.dataset.sig === JSON.stringify(options)) return;   // لا نعيد البناء إن لم تتغير البنود
  box.dataset.sig = JSON.stringify(options); box.textContent = "";
  options.forEach(o => {
    const lab = el("label"), cb = document.createElement("input");
    cb.type = "checkbox"; cb.value = o.id; lab.append(cb, document.createTextNode(o.label)); box.appendChild(lab);
  });
}
$("#voteList").addEventListener("change", e => {
  const on = $$("#voteList input:checked");
  if (on.length > 3) { e.target.checked = false; say("#voteMsg", "الحد الأقصى 3 بنود."); }
  else $("#voteMsg").classList.add("hidden");
  $("#btnVote").disabled = $$("#voteList input:checked").length === 0;
});
$("#btnVote").onclick = async () => {
  const ids = $$("#voteList input:checked").map(c => +c.value);
  if (!ids.length) return;
  const b = $("#btnVote"); b.disabled = true;
  const r = await post("/vote", { s: sessionId, token: getToken(), options: ids });
  if (r === "closed") { b.disabled = false; return say("#voteMsg", "انتهى وقت التصويت."); }
  if (r !== "ok") { b.disabled = false; return say("#voteMsg", "لم يصل الإرسال، أعد المحاولة."); }
  localStorage.setItem(KEY_VOTE, "1"); render();
};

// ---------- المرحلة 5: الالتزام والموافقة على العقد ----------
function buildContract() {
  const ol = $("#contractList"); ol.textContent = "";
  contract.forEach(t => ol.appendChild(el("li", "", t)));
}
$("#btnCommit").onclick = async () => {
  const b = $("#btnCommit"); b.disabled = true;
  const r = await post("/commit", { s: sessionId, token: getToken(), pledge: $("#pledgeIn").value.trim(), agreed: true });
  if (r === "closed") { b.disabled = false; return say("#commitMsg", "انتهى وقت هذه الخطوة."); }
  if (r !== "ok") { b.disabled = false; return say("#commitMsg", "لم يصل الإرسال، أعد المحاولة."); }
  localStorage.setItem(KEY_COMMIT, "1"); render();
};

// ---------- التشغيل ----------
(async function init() {
  if (!window.configOk) return fail("لم تُضبط إعدادات الاتصال (config.js).");
  if (!isUuid(sessionId)) return fail("افتح الصفحة من رمز QR الذي يعرضه المعلم.");
  restoreDraft(); showPage();
  await loadState(); listen();
})();
