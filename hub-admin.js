import { init, F, db, A, auth, esc, safeUrl } from "./fb.js";
const $ = s => document.querySelector(s);
const C = { authors: "hub_authors", months: "hub_months", pays: "hub_payments", courses: "hub_courses", notices: "hub_notices", apps: "hub_applications", subs: "hub_submissions" };
const data = { authors: [], months: [], pays: [], courses: [], notices: [], apps: [], subs: [] };
let S = { share: 50, min: 500, bonus: 0, bonusViews: 1000, bonusPosts: 5 }, stops = [], curTab = "subs";
const say = t => $("#msg").textContent = t;
const run = async (fn, ok) => { try { await fn(); say(ok); } catch (e) { console.error(e); say("কাজটি হয়নি। ইন্টারনেট ও Firebase Rules দেখুন।"); } };
const tk = n => "৳" + Math.round(n).toLocaleString("bn-BD");
const del = (c, id) => `<button class="btn ghost small" data-del="${c}" data-id="${esc(id)}">মুছুন</button>`;
const link = u => /^https?:\/\//i.test(u || "") ? esc(u) : "";
const stl = { new: "নতুন", pending: "অপেক্ষায়", approved: "অনুমোদিত", rejected: "বাতিল" };
const empty = '<p class="center">এখনো কিছু নেই।</p>';

// সব লেখকের মোট আয়, বোনাস ও পরিশোধিত হিসাব
function calc() {
  const r = {}, views = {}, posts = {};
  for (const a of data.authors) r[a.id] = { earn: 0, bonus: 0, paid: 0, views: 0, posts: 0 };
  for (const m of data.months) {
    const rows = m.rows || {}, tot = Object.values(rows).reduce((s, x) => s + (+x.views || 0), 0), pool = (+m.income || 0) * (+(m.share ?? S.share)) / 100;
    for (const [id, x] of Object.entries(rows)) {
      views[id] = (views[id] || 0) + (+x.views || 0); posts[id] = (posts[id] || 0) + (+x.posts || 0);
      if (r[id] && tot) r[id].earn += pool * (+x.views || 0) / tot;
    }
  }
  for (const a of data.authors) { r[a.id].views = views[a.id] || 0; r[a.id].posts = posts[a.id] || 0; }
  if (S.bonus > 0) for (const a of data.authors) {
    const ref = a.refBy && data.authors.find(x => x.code === a.refBy && x.id !== a.id);
    if (ref && r[a.id].views >= S.bonusViews && r[a.id].posts >= S.bonusPosts) r[ref.id].bonus += S.bonus;
  }
  for (const p of data.pays) if (r[p.authorId]) r[p.authorId].paid += +p.amount || 0;
  for (const id in r) r[id].bal = r[id].earn + r[id].bonus - r[id].paid;
  return r;
}

function draw() {
  const R = calc(), act = data.authors.filter(a => a.status !== "off");
  const due = Object.values(R).reduce((s, x) => s + Math.max(0, x.bal), 0);
  const pa = data.apps.filter(x => x.status === "new").length, ps = data.subs.filter(x => x.status === "pending").length;
  document.title = (pa + ps ? `(${pa + ps}) ` : "") + "ক্রিয়েটর হাব অ্যাডমিন";
  $("#stats").innerHTML = [["নতুন আবেদন", pa], ["অপেক্ষায় পোস্ট", ps], ["সক্রিয় লেখক", act.length], ["পোস্ট (মোট)", Object.values(R).reduce((s, x) => s + x.posts, 0)], ["মোট ভিউ", Object.values(R).reduce((s, x) => s + x.views, 0).toLocaleString("bn-BD")], ["বাকি পেমেন্ট", tk(due)]].map(([n, v]) => `<div class="card center"><div class="price">${v}</div><p>${n}</p></div>`).join("");
  $("#authList").innerHTML = data.authors.map(a => `<article class="card"><h3>${esc(a.name)} <small>${a.status === "off" ? "· বন্ধ" : ""}</small></h3><p>কোড: <b>${esc(a.code)}</b> · ${esc(a.method)} ${esc(a.phone)}${a.refBy ? " · রেফার: " + esc(a.refBy) : ""}</p><p>ভিউ ${R[a.id]?.views.toLocaleString("bn-BD")} · পোস্ট ${R[a.id]?.posts} · অনুমোদিত জমা ${data.subs.filter(s => s.code === a.code && s.status === "approved").length}</p><div class="row"><button class="btn small" data-edit="${esc(a.id)}">বদলান</button>${del(C.authors, a.id)}</div></article>`).join("") || empty;
  const who = c => data.authors.find(a => a.code === c)?.name;
  $("#appList").innerHTML = data.apps.map(x => `<article class="card"><h3>${esc(x.name)} <small>· ${stl[x.status] || ""}</small></h3><p>${esc(x.method)} ${esc(x.phone)}${link(x.fb) ? ` · <a href="${link(x.fb)}" target="_blank" rel="noopener">Facebook</a>` : ""}${x.refBy ? " · রেফার কোড: " + esc(x.refBy) : ""}</p><p class="pre">${esc(x.about)}</p><div class="row">${x.status === "new" ? `<button class="btn small" data-aok="${esc(x.id)}">অনুমোদন</button><button class="btn ghost small" data-ano="${esc(x.id)}">বাতিল</button>` : ""}${del(C.apps, x.id)}</div></article>`).join("") || empty;
  $("#subList").innerHTML = [...data.subs].sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1)).map(x => `<article class="card"><h3>${esc(x.title)} <small>· ${stl[x.status] || ""}</small></h3><p>${who(x.code) ? "লেখক: <b>" + esc(who(x.code)) + "</b>" : '<span class="warn">⚠ কোড মেলেনি: ' + esc(x.code) + "</span>"} · ${esc(x.category)}</p>${link(x.link) ? `<p><a href="${link(x.link)}" target="_blank" rel="noopener">লেখার লিংক দেখুন</a></p>` : ""}${x.text ? `<p class="pre">${esc(x.text)}</p>` : ""}${x.published ? `<p>প্রকাশিত: <a href="${link(x.published)}" target="_blank" rel="noopener">${esc(x.published)}</a></p>` : ""}${x.reason ? `<p>কারণ: ${esc(x.reason)}</p>` : ""}<div class="row">${x.status === "pending" ? `<button class="btn small" data-sok="${esc(x.id)}">অনুমোদন</button><button class="btn ghost small" data-sno="${esc(x.id)}">বাতিল</button>` : ""}${del(C.subs, x.id)}</div></article>`).join("") || empty;
  $("#pTable").innerHTML = "<tr><th>লেখক</th><th>নম্বর</th><th>আয়</th><th>বোনাস</th><th>পরিশোধ</th><th>বাকি</th><th></th></tr>" + data.authors.map(a => { const x = R[a.id], ok = x.bal >= S.min && x.bal > 0; return `<tr><td>${esc(a.name)}</td><td>${esc(a.method)} ${esc(a.phone)}</td><td>${tk(x.earn)}</td><td>${tk(x.bonus)}</td><td>${tk(x.paid)}</td><td class="${ok ? "ok" : "warn"}">${tk(x.bal)}</td><td>${ok ? `<button class="btn small" data-pay="${esc(a.id)}">পরিশোধ</button>` : `<small>ন্যূনতম ${tk(S.min)}</small>`}</td></tr>`; }).join("");
  $("#pHist").innerHTML = data.pays.map(p => `<div class="card row"><b>${esc(p.name)}</b><span>${tk(p.amount)}</span><small>${p.createdAt?.seconds ? new Date(p.createdAt.seconds * 1000).toLocaleDateString("bn-BD") : ""}</small>${del(C.pays, p.id)}</div>`).join("") || empty;
  $("#courseList").innerHTML = data.courses.map(x => `<div class="card row"><img src="${safeUrl(x.image)}" alt="" width="90"><b>${esc(x.title)}</b><span>${x.type === "free" ? "ফ্রি" : "পেইড"}</span>${del(C.courses, x.id)}</div>`).join("") || empty;
  $("#noticeList").innerHTML = data.notices.map(x => `<div class="card row"><b>${esc(x.text)}</b>${del(C.notices, x.id)}</div>`).join("") || empty;
}

// মাসিক টেবিল আলাদা আঁকা হয়, যাতে টাইপ করার সময় মুছে না যায়
function drawMonth() {
  const id = $("#mSel").value, m = data.months.find(x => x.id === id) || {}, rows = m.rows || {};
  $("#mInc").value = m.income ?? "";
  $("#mTable").innerHTML = "<tr><th>লেখক</th><th>ভিউ</th><th>পোস্ট</th></tr>" + data.authors.filter(a => a.status !== "off").map(a => `<tr><td>${esc(a.name)}</td><td><input type="number" min="0" data-v="${esc(a.id)}" value="${rows[a.id]?.views ?? ""}"></td><td><input type="number" min="0" data-p="${esc(a.id)}" placeholder="${data.subs.filter(s => s.code === a.code && s.status === "approved").length}" value="${rows[a.id]?.posts ?? ""}"></td></tr>`).join("");
}
function collectMonth() {
  const rows = {};
  document.querySelectorAll("[data-v]").forEach(i => { rows[i.dataset.v] = { views: +i.value || 0, posts: +document.querySelector(`[data-p="${i.dataset.v}"]`).value || 0 }; });
  return rows;
}

async function shrink(file) {
  const img = await createImageBitmap(file);
  for (const [size, q] of [[1200, .82], [1000, .72], [800, .65], [600, .55]]) {
    const k = Math.min(1, size / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = img.width * k; c.height = img.height * k;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const url = c.toDataURL("image/jpeg", q);
    if (url.length < 700000) return url;
  }
  throw new Error("image too large");
}
const newCode = name => { const L = "ABCDEFGHJKLMNPQRSTUVWXYZ", N = "23456789", b = crypto.getRandomValues(new Uint8Array(5)); const base = (name.match(/[A-Za-z]/g) || []).join("").toUpperCase().slice(0, 4); return "DD-" + (base || "USR") + [...b].map((x, i) => (i < 2 ? L[x % L.length] : N[x % N.length])).join("").slice(0, 3); };

document.querySelectorAll(".filters button").forEach(b => b.onclick = () => {
  $(".filters .on").classList.remove("on"); b.classList.add("on"); curTab = b.dataset.t;
  document.querySelectorAll(".tab").forEach(t => t.hidden = t.id !== curTab);
  if (curTab === "month") { if (!$("#mSel").value) $("#mSel").value = new Date().toISOString().slice(0, 7); drawMonth(); }
});
$("#mSel").onchange = drawMonth;
if ($("#pubBal")) $("#pubBal").onclick = () => run(async () => {
  const R = calc();
  for (const a of data.authors) {
    const x = R[a.id], mine = data.subs.filter(s => s.code === a.code), n = st => mine.filter(s => s.status === st).length;
    await F.setDoc(F.doc(db, "hub_balances", a.code), { name: a.name, views: x.views, posts: x.posts, earn: Math.round(x.earn), bonus: Math.round(x.bonus), paid: Math.round(x.paid), bal: Math.round(x.bal), min: S.min, pending: n("pending"), approved: n("approved"), rejected: n("rejected"), subs: mine.slice(0, 15).map(s => `${s.title} — ${stl[s.status]}${s.reason ? " (" + s.reason + ")" : ""}`), updatedAt: F.serverTimestamp() });
  }
}, "সব লেখকের হিসাব প্রকাশ হয়েছে ✅");
$("#mSave").onclick = () => { const id = $("#mSel").value; if (!id) return say("আগে মাস বাছুন"); run(() => F.setDoc(F.doc(db, C.months, id), { income: +$("#mInc").value || 0, rows: collectMonth() }), "মাসের হিসাব সেভ হয়েছে ✅"); };
$("#mLead").onclick = () => {
  const id = $("#mSel").value, rows = collectMonth(); if (!id) return say("আগে মাস বাছুন");
  const top = data.authors.map(a => ({ name: a.name, views: rows[a.id]?.views || 0 })).filter(x => x.views > 0).sort((a, b) => b.views - a.views).slice(0, 10);
  run(() => F.setDoc(F.doc(db, "hub_leaders", id), { month: id, top, updatedAt: F.serverTimestamp() }), "লিডারবোর্ড প্রকাশ হয়েছে ✅ (আগে হিসাব সেভ করে নিন)");
};
$("#panel").addEventListener("click", e => {
  const { del: c, id, edit, pay, aok, ano, sok, sno } = e.target.dataset;
  if (c && confirm("সত্যিই মুছবেন?")) run(() => F.deleteDoc(F.doc(db, c, id)), "মুছে ফেলা হয়েছে");
  if (edit) { const a = data.authors.find(x => x.id === edit), f = $("#authForm"); for (const k of ["id", "name", "fb", "method", "phone", "refBy", "status"]) f.elements[k].value = a[k] ?? ""; f.scrollIntoView(); }
  const mark = (col, id2, patch, ok) => run(() => F.setDoc(F.doc(db, col, id2), patch, { merge: true }), ok);
  if (ano) mark(C.apps, ano, { status: "rejected" }, "আবেদন বাতিল হয়েছে");
  if (aok) { const x = data.apps.find(v => v.id === aok); run(async () => { const refBy = data.authors.some(a => a.code === x.refBy) ? x.refBy : ""; await F.addDoc(F.collection(db, C.authors), { name: x.name, fb: x.fb || "", method: x.method, phone: x.phone, refBy, status: "active", code: newCode(x.name), createdAt: F.serverTimestamp() }); await F.setDoc(F.doc(db, C.apps, aok), { status: "approved" }, { merge: true }); }, "লেখক হিসেবে যোগ হয়েছে ✅ (লেখক ট্যাবে কোড দেখুন)"); }
  if (sok) { const p = prompt("ব্লগে প্রকাশিত পোস্টের লিংক (এখনো না থাকলে ফাঁকা রেখে OK চাপুন)"); if (p !== null) mark(C.subs, sok, { status: "approved", published: p.trim() }, "পোস্ট অনুমোদিত ✅"); }
  if (sno) { const p = prompt("বাতিলের কারণ (লেখককে জানানোর জন্য)"); if (p !== null) mark(C.subs, sno, { status: "rejected", reason: p.trim() }, "পোস্ট বাতিল হয়েছে"); }
  if (pay) { const a = data.authors.find(x => x.id === pay), x = calc()[pay], amt = Math.round(x.bal); if (confirm(`${a.name}-কে ${tk(amt)} ${a.method} ${a.phone} নম্বরে পাঠিয়েছেন? পাঠানোর পরেই "ঠিক আছে" চাপুন।`)) run(() => F.addDoc(F.collection(db, C.pays), { authorId: pay, name: a.name, amount: amt, createdAt: F.serverTimestamp() }), "পেমেন্ট লেখা হয়েছে ✅"); }
});
$("#authForm").onsubmit = e => {
  e.preventDefault(); const f = e.target, { id, ...a } = Object.fromEntries(new FormData(f));
  a.refBy = a.refBy.trim().toUpperCase();
  if (a.refBy && !data.authors.some(x => x.code === a.refBy)) return say("এই রেফারেল কোডের কোনো লেখক নেই");
  run(async () => { if (id) await F.setDoc(F.doc(db, C.authors, id), a, { merge: true }); else await F.addDoc(F.collection(db, C.authors), { ...a, code: newCode(a.name), createdAt: F.serverTimestamp() }); f.reset(); f.elements.id.value = ""; }, "লেখক সেভ হয়েছে ✅");
};
$("#courseForm").onsubmit = e => {
  e.preventDefault(); const f = e.target, { file, ...c } = Object.fromEntries(new FormData(f)); say("আপলোড হচ্ছে…");
  if (c.type === "paid") c.link = ""; // পেইড কোর্সের লিংক প্রকাশ্য ডেটাবেসে রাখা হয় না
  run(async () => { const image = await shrink(file); await F.addDoc(F.collection(db, C.courses), { ...c, image, createdAt: F.serverTimestamp() }); f.reset(); }, "কোর্স যোগ হয়েছে ✅");
};
$("#noticeForm").onsubmit = e => { e.preventDefault(); const f = e.target; run(async () => { await F.addDoc(F.collection(db, C.notices), { ...Object.fromEntries(new FormData(f)), createdAt: F.serverTimestamp() }); f.reset(); }, "ঘোষণা দেওয়া হয়েছে ✅"); };
$("#setForm").onsubmit = e => { e.preventDefault(); const v = Object.fromEntries([...new FormData(e.target)].map(([k, x]) => [k, +x])); run(async () => { await F.setDoc(F.doc(db, "hub_settings", "main"), v); S = { ...S, ...v }; draw(); }, "নিয়ম সেভ হয়েছে ✅");
};

if (!(await init(true))) {
  $("#loginNote").textContent = "আগে config.js-এ Firebase-এর তথ্য বসান।"; $("#loginForm").hidden = true;
} else {
  $("#loginForm").onsubmit = async e => { e.preventDefault(); try { await A.signInWithEmailAndPassword(auth, e.target.email.value, e.target.password.value); } catch { $("#loginNote").textContent = "ইমেইল বা পাসওয়ার্ড ভুল।"; } };
  $("#out").onclick = () => A.signOut(auth);
  A.onAuthStateChanged(auth, user => {
    stops.forEach(s => s()); stops = [];
    $("#login").hidden = !!user; $("#panel").hidden = !user; $("#out").hidden = !user;
    if (!user) return;
    for (const k of Object.keys(C)) stops.push(F.onSnapshot(F.collection(db, C[k]), snap => {
      data[k] = snap.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => k === "months" ? a.id.localeCompare(b.id) : ((b.createdAt?.seconds || (b.at || 0) / 1000) - (a.createdAt?.seconds || (a.at || 0) / 1000)));
      draw();
    }, () => say("অনুমতি নেই। Firebase Rules-এ নতুন নিয়ম বসেছে কিনা দেখুন।")));
    F.getDoc(F.doc(db, "hub_settings", "main")).then(s => { if (s.exists()) S = { ...S, ...s.data() }; for (const k in S) if ($("#setForm").elements[k]) $("#setForm").elements[k].value = S[k]; draw(); });
  });
}
