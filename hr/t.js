// ===== t.js : لوحة المعلم (حصص التربية والاستمارة + بطاقات الحصص) =====
// تتصل بالدالة hr فقط. الدخول بنفس كود المعلم في موقعك (دالة api/login)، والرمز يبقى في تبويب المتصفح فقط.
const API = self.SG_CONFIG.API, HR = API.replace(/\/api\/?$/, "/hr");
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
// جلسة المعلم نفسها من الموقع (localStorage.sg_token) فلا يُطلب الكود مرة ثانية؛ وإلا نستعمل رمز هذا التبويب
const siteTok = () => { try { return localStorage.getItem("sg_token") || ""; } catch (e) { return ""; } };
let TOKEN = sessionStorage.getItem("hr_tok") || siteTok();
let cur = null, editId = null, pollTimer = null;

// استدعاء الدالة hr بترويسة رمز المعلم
async function call(method, path, body) {
  const r = await fetch(HR + path, { method, headers: { "Content-Type": "application/json", "x-sg-token": TOKEN },
    body: body === undefined ? undefined : JSON.stringify(body) });
  if (r.status === 401) { sessionStorage.removeItem("hr_tok"); location.reload(); throw new Error("auth"); }
  return r.json();
}

// ---------- الدخول ----------
function msg(t) { const m = $("#loginMsg"); m.textContent = t; m.classList.remove("hidden"); }
async function login() {
  const r = await fetch(API + "/login", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ c: $("#code").value.trim() }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.role !== "teacher") return msg(j.message || "الكود غير صحيح.");
  TOKEN = j.token; sessionStorage.setItem("hr_tok", TOKEN); enter();
}
function logout() { sessionStorage.removeItem("hr_tok"); TOKEN = ""; location.href = "../"; }   // الخروج يعيدك للموقع (جلسة الموقع لا تُمسّ)
$("#btnLogin").onclick = login;
$("#code").addEventListener("keydown", e => { if (e.key === "Enter") login(); });
$("#btnOut").onclick = logout;

async function boot() {
  if (!TOKEN) return $("#loginBox").classList.remove("hidden");
  try { const r = await fetch(API + "/me", { headers: { "x-sg-token": TOKEN } });
    const j = await r.json(); if (j.role === "teacher") return enter(); } catch (e) {}
  sessionStorage.removeItem("hr_tok"); TOKEN = ""; $("#loginBox").classList.remove("hidden");   // رمز غير صالح → نطلب الكود
}
async function enter() {
  $("#loginBox").classList.add("hidden"); $("#panel").classList.remove("hidden");
  buildStages(); await loadSessions(); await loadCards();
  pollTimer = setInterval(refreshResults, 3000); setInterval(tick, 1000);
}

// ---------- التبويبان ----------
$("#tabSess").onclick = () => { $("#sessView").classList.remove("hidden"); $("#cardsView").classList.add("hidden"); $("#tabSess").className = "btn"; $("#tabCards").className = "btn alt"; };
$("#tabCards").onclick = () => { $("#cardsView").classList.remove("hidden"); $("#sessView").classList.add("hidden"); $("#tabCards").className = "btn"; $("#tabSess").className = "btn alt"; };

// ================= لوحة الحصة =================
const STAGES = [
  { n: 0, t: "0 انتظار", min: 0 }, { n: 1, t: "1 افتتاح (كلمة)", min: 10 },
  { n: 2, t: "2 الاستمارة", min: 25 }, { n: 3, t: "3 عرض النتائج", min: 15 },
  { n: 4, t: "4 التصويت", min: 12 }, { n: 5, t: "5 الالتزام", min: 8 },
  { n: 6, t: "6 ختام", min: 0 }];
const AVG = { s4: "الحضور والالتزام بالمواعيد", s5: "الدراسة والواجبات", s6: "احترام الزملاء والمعلمين", s7: "المشاركة في الحصص", s8: "الاستعداد للبجروت" };
let sessions = [];

async function loadSessions(selectId) {
  sessions = (await call("GET", "/t/sessions")).sessions || [];
  const sel = $("#sessSel"); sel.textContent = "";
  sessions.forEach(s => { const o = el("option", "", `${s.title} — ${new Date(s.created_at).toLocaleDateString("ar")}`); o.value = s.session_id; sel.appendChild(o); });
  if (!sessions.length) { cur = null; return; }
  sel.value = selectId || sessions[0].session_id; pickSession();
}
function pickSession() {
  cur = sessions.find(s => s.session_id === $("#sessSel").value);
  $("#classSize").value = cur.class_size; $("#title").value = cur.title;
  $("#btnQr").href = "q.html?s=" + cur.session_id; $("#btnContract").href = "contract.html?s=" + cur.session_id;
  markStage(); refreshResults();
}
$("#sessSel").onchange = pickSession;
$("#btnNew").onclick = async () => { const j = await call("POST", "/t/sessions", { title: "حصة تربية" }); loadSessions(j.session.session_id); };
const studentLink = () => new URL("s.html?s=" + cur.session_id, location.href).href;
$("#btnCopy").onclick = async () => { await navigator.clipboard.writeText(studentLink()); alert("تم نسخ الرابط"); };
$("#classSize").onchange = $("#title").onchange = async () => {
  if (!cur) return;
  const j = await call("PATCH", "/t/sessions/" + cur.session_id, { class_size: +$("#classSize").value || 0, title: $("#title").value.trim() });
  if (j.session) { Object.assign(cur, j.session); }
};
function buildStages() {
  STAGES.forEach(s => {
    const b = el("button", "btn alt", s.t); b.dataset.n = s.n; b.disabled = !!s.off;
    b.onclick = async () => { const j = await call("PATCH", "/t/sessions/" + cur.session_id, { stage: s.n }); Object.assign(cur, j.session); markStage(); };
    $("#stages").appendChild(b);
  });
}
const markStage = () => $$("#stages .btn").forEach(b => b.classList.toggle("cur", cur && +b.dataset.n === cur.stage));
function tick() {
  if (!cur) return; const s = STAGES[cur.stage];
  if (!s || !s.min) { $("#timer").textContent = "--:--"; return; }
  const left = s.min * 60 - Math.floor((Date.now() - new Date(cur.stage_started_at)) / 1000), a = Math.abs(left);
  $("#timer").textContent = (left < 0 ? "-" : "") + String(Math.floor(a / 60)).padStart(2, "0") + ":" + String(a % 60).padStart(2, "0");
}
async function refreshResults() {
  if (!cur) return;
  const sid = cur.session_id;
  // نجلب كل شيء معًا ثم نرسم (إن تغيّرت الحصة أثناء الجلب نتجاهل النتيجة)
  const [R, W, O, C] = await Promise.all([call("GET", "/t/results?s=" + sid), call("GET", "/t/words?s=" + sid),
    call("GET", "/t/options?s=" + sid), call("GET", "/t/commitments?s=" + sid)]);
  if (!cur || cur.session_id !== sid) return;
  drawWords(W.words || []); drawVotes(O); drawCommit(C);
  const rows = R.responses || [];
  $("#count").textContent = rows.length + (cur.class_size ? " من " + cur.class_size : "");
  const pct = cur.class_size ? Math.min(100, Math.round(rows.length / cur.class_size * 100)) : 0;
  $("#countBar").style.width = pct + "%"; $("#countPct").textContent = cur.class_size ? pct + "%" : "";
  const av = $("#avgs"); av.textContent = "";
  Object.keys(AVG).forEach(k => {
    const v = rows.map(r => r[k]).filter(x => x != null), m = v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
    av.appendChild(el("div", "", AVG[k]));
    const bar = el("div", "bar"), i = el("i"); i.style.width = (m / 5 * 100) + "%"; bar.append(i, el("b", "", v.length ? m.toFixed(1) : "—")); av.appendChild(bar);
  });
  const cnt = {}; rows.forEach(r => (r.q3 || []).forEach(x => cnt[x] = (cnt[x] || 0) + 1));
  const top = $("#top"); top.textContent = "";
  Object.entries(cnt).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => { const row = el("div", "list-item"); row.append(el("span", "", k), el("span", "tag", String(n))); top.appendChild(row); });
  const shown = $("#shown"), list = $("#q2list"); shown.textContent = ""; list.textContent = "";
  rows.filter(r => r.q2).forEach(r => {
    if (r.q2_visible) shown.appendChild(el("div", "list-item", "• " + r.q2));
    const row = el("div", "list-item"); row.appendChild(el("span", "", r.q2));
    const b = el("button", "btn alt", r.q2_visible ? "إخفاء" : "عرض");
    b.onclick = async () => { await call("PATCH", "/t/responses/" + r.id, { q2_visible: !r.q2_visible }); refreshResults(); };
    row.appendChild(b); list.appendChild(row);
  });
  const q1 = $("#q1list"); q1.textContent = ""; rows.filter(r => r.q1).forEach(r => q1.appendChild(el("div", "list-item", r.q1)));
  const q3 = $("#q3list"); q3.textContent = ""; rows.filter(r => r.q3_other).forEach(r => q3.appendChild(el("div", "list-item", r.q3_other)));
  const sens = $("#sens"); sens.textContent = "";
  sens.appendChild(el("div", "", "عدد من شعورهم منخفض (1-2): " + rows.filter(r => r.q13 && r.q13 <= 2).length));
  rows.filter(r => r.q14 === "yes" || r.q14 === "maybe").forEach(r => sens.appendChild(el("div", "list-item", (r.q14 === "yes" ? "يريد حديثًا: " : "ربما: ") + (r.q14_name || "(بلا اسم)"))));
}
// ---------- المرحلة 1: سحابة الكلمات ----------
// نجمع الكلمات المتشابهة (بعد إزالة التشكيل وتوحيد الألف) ونكبّر الأكثر تكرارًا. الكلمات المخفية لا تظهر في السحابة.
const normW = s => s.replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim().toLowerCase();
function drawWords(words) {
  const vis = words.filter(w => !w.hidden), groups = {};
  vis.forEach(w => { const k = normW(w.word); (groups[k] = groups[k] || { text: w.word, n: 0 }).n++; });
  const list = Object.values(groups), max = Math.max(1, ...list.map(g => g.n));
  const cloud = $("#cloud"); cloud.textContent = "";
  list.sort((a, b) => b.n - a.n).forEach(g => { const s = el("span", "", g.text); s.style.fontSize = (1.1 + 2.4 * g.n / max) + "rem"; cloud.appendChild(s); });
  if (!list.length) cloud.appendChild(el("span", "muted", "لا توجد كلمات بعد"));
  $("#wordCount").textContent = "(" + vis.length + (words.length > vis.length ? " ظاهرة من " + words.length : "") + ")";
  const box = $("#wordList"); box.textContent = "";
  words.forEach(w => {
    const row = el("div", "list-item"); row.appendChild(el("span", "", w.word + (w.hidden ? "  — مخفية" : "")));
    const b = el("button", "btn alt", w.hidden ? "إظهار" : "إخفاء");
    b.onclick = async () => { await call("PATCH", "/t/words/" + w.id, { hidden: !w.hidden }); refreshResults(); };
    row.appendChild(b); box.appendChild(row);
  });
}

// ---------- المرحلة 4: بنود العقد والتصويت ----------
$("#btnOpt").onclick = async () => {
  const label = $("#optIn").value.trim(); if (!label || !cur) return;
  const r = await call("POST", "/t/options", { s: cur.session_id, label });
  const m = $("#optMsg"); m.classList.toggle("hidden", !r.error); if (r.error) m.textContent = r.error === "max8" ? "الحد الأقصى 8 بنود." : "تعذّرت الإضافة.";
  if (!r.error) { $("#optIn").value = ""; refreshResults(); }
};
$("#optIn").addEventListener("keydown", e => { if (e.key === "Enter") $("#btnOpt").click(); });
function drawVotes(o) {
  const opts = o.options || [], max = Math.max(1, ...opts.map(x => x.votes)), box = $("#votes"); box.textContent = "";
  $("#voterCount").textContent = "(" + (o.voters || 0) + " صوّتوا" + (cur.class_size ? " من " + cur.class_size : "") + ")";
  opts.forEach((x, i) => {
    const row = el("div", "vote-row"); row.appendChild(el("span", "lbl", (i + 1) + ". " + x.label));
    const bar = el("div", "bar"), f = el("i"); f.style.width = (x.votes / max * 100) + "%"; bar.append(f, el("b", "", String(x.votes))); row.appendChild(bar);
    const del = el("button", "btn danger private", "حذف"); del.onclick = async () => { if (confirm("حذف هذا البند؟")) { await call("DELETE", "/t/options/" + x.id); refreshResults(); } };
    row.appendChild(del); box.appendChild(row);
  });
  if (!opts.length) box.appendChild(el("span", "muted", "أضف 6 إلى 8 بنود قبل بدء التصويت."));
}

// ---------- المرحلة 5: الالتزامات ----------
function drawCommit(c) {
  $("#agreed").textContent = c.agreed + (cur.class_size ? " من " + cur.class_size : "");
  const pct = cur.class_size ? Math.min(100, Math.round(c.agreed / cur.class_size * 100)) : 0;
  $("#agreedBar").style.width = pct + "%"; $("#agreedPct").textContent = cur.class_size ? pct + "%" : "";
  const box = $("#pledges"); box.textContent = ""; (c.pledges || []).forEach(p => box.appendChild(el("div", "list-item", "• " + p)));
}

$("#btnProj").onclick = () => {
  const on = document.body.classList.toggle("projector");
  $("#btnProj").textContent = on ? "↩️ العودة للوضع العادي" : "🖥️ وضع البروجيكتور (يخفي كل ما هو خاص)";
};
$("#btnDel").onclick = async () => {
  if (!cur || !confirm("سيُحذف كل ما يخص هذه الحصة نهائيًا. متأكد؟")) return;
  if (!confirm("تأكيد أخير: لا يمكن التراجع. حذف؟")) return;
  await call("DELETE", "/t/sessions/" + cur.session_id); loadSessions();
};

// ================= البطاقات (الجزء 1) =================
async function loadCards() {
  const cards = (await call("GET", "/t/cards")).cards || [], box = $("#cardList"); box.textContent = "";
  cards.forEach(c => {
    const d = el("div", "card");
    d.appendChild(el("span", "tag", c.kind === "event" ? "فعالية" : "حصة تربية"));
    d.appendChild(el("span", "tag", c.status === "done" ? "منتهية" : "قادمة"));
    d.appendChild(el("h2", "", c.title)); if (c.descr) d.appendChild(el("p", "", c.descr));
    d.appendChild(el("div", "muted", [c.event_date, c.grade && ("الصف " + c.grade), c.duration_min && (c.duration_min + " دقيقة")].filter(Boolean).join(" · ")));
    if (c.form_url) {   // رابط الاستمارة: يظهر هنا فقط بعد الدخول
      const u = el("div", "row"); u.style.marginTop = "10px";
      const cp = el("button", "btn alt", "نسخ الرابط"); cp.onclick = async () => { await navigator.clipboard.writeText(c.form_url); alert("تم النسخ"); };
      const wa = el("button", "btn alt", "إرسال عبر واتساب");
      wa.onclick = () => { const t = prompt("نص الرسالة (يمكنك تعديله):", c.title + "\n" + c.form_url); if (t) window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener"); };
      u.append(cp, wa); d.appendChild(u);
    }
    const act = el("div", "row"); act.style.marginTop = "10px";
    const ed = el("button", "btn alt", "تعديل"); ed.onclick = () => editCard(c);
    const dl = el("button", "btn danger", "حذف"); dl.onclick = async () => { if (confirm("حذف هذه البطاقة؟")) { await call("DELETE", "/t/cards/" + c.id); loadCards(); } };
    act.append(ed, dl); d.appendChild(act); box.appendChild(d);
  });
}
function editCard(c) {
  editId = c.id; $("#formTitle").textContent = "تعديل بطاقة";
  $("#cKind").value = c.kind; $("#cStatus").value = c.status; $("#cTitle").value = c.title; $("#cDescr").value = c.descr || "";
  $("#cDate").value = c.event_date || ""; $("#cGrade").value = c.grade || ""; $("#cDur").value = c.duration_min || ""; $("#cUrl").value = c.form_url || "";
  $("#btnCancelCard").classList.remove("hidden"); window.scrollTo(0, 0);
}
function resetCardForm() {
  editId = null; $("#formTitle").textContent = "إضافة بطاقة"; ["cTitle", "cDescr", "cDate", "cGrade", "cDur", "cUrl"].forEach(i => $("#" + i).value = "");
  $("#btnCancelCard").classList.add("hidden");
}
$("#btnCancelCard").onclick = resetCardForm;
$("#btnSaveCard").onclick = async () => {
  const b = { kind: $("#cKind").value, status: $("#cStatus").value, title: $("#cTitle").value, descr: $("#cDescr").value,
    event_date: $("#cDate").value, grade: $("#cGrade").value, duration_min: $("#cDur").value, form_url: $("#cUrl").value };
  if (!b.title.trim()) return alert("اكتب العنوان");
  await call(editId ? "PATCH" : "POST", editId ? "/t/cards/" + editId : "/t/cards", b);
  resetCardForm(); loadCards();
};
boot();
