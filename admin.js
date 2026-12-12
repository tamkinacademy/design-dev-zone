import { PACKAGES, SETTINGS } from "./config.js";
import { init, F, db, A, auth, esc, safeUrl, STATUS } from "./fb.js";
const $ = s => document.querySelector(s);
const data = { orders: [], messages: [], works: [], packages: [], courses: [] };
let stops = [];

const say = t => $("#msg").textContent = t;
const run = async (fn, ok) => { try { await fn(); say(ok); } catch (e) { console.error(e); say("কাজটি হয়নি। ইন্টারনেট ও Firebase Rules দেখুন।"); } };
const when = t => t?.seconds ? new Date(t.seconds * 1000).toLocaleString("bn-BD") : "";
const wa = p => { let n = String(p).replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/\D/g, ""); if (n.startsWith("01")) n = "88" + n; return n.length > 9 ? `<a class="btn small" target="_blank" href="https://wa.me/${n}">WhatsApp</a>` : ""; };
const del = (c, id) => `<button class="btn ghost small" data-del="${c}" data-id="${esc(id)}">মুছুন</button>`;
const empty = '<p class="center">এখনো কিছু নেই।</p>';

function draw() {
  const o = data.orders, count = s => o.filter(x => x.status === s).length;
  $("#stats").innerHTML = [["মোট অর্ডার", o.length], ["নতুন", count("new")], ["চলছে", count("working")], ["সম্পন্ন", count("done")], ["মেসেজ", data.messages.length]].map(([n, v]) => `<div class="card center"><div class="price">${v}</div><p>${n}</p></div>`).join("");
  document.title = (count("new") ? `(${count("new")}) ` : "") + "অ্যাডমিন | Design & Dev Zone";
  // নোট লেখার সময় তালিকা নতুন করে আঁকা হবে না
  if (!document.activeElement?.matches("[data-note]")) $("#orders").innerHTML = o.map(x => `<article class="card"><h3>${esc(x.name)} · ${esc(x.service)}</h3><p>${esc(x.package)} ${x.budget ? "· বাজেট: " + esc(x.budget) : ""} ${x.deadline ? "· সময়: " + esc(x.deadline) : ""}</p><p class="pre">${esc(x.details)}</p><p>📞 ${esc(x.phone)} · কোড: ${esc(x.id)} · ${when(x.createdAt)}</p><div class="row"><select data-status="${esc(x.id)}">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === x.status ? "selected" : ""}>${v}</option>`).join("")}</select>${wa(x.phone)}${del("orders", x.id)}</div><div class="row"><input data-note="${esc(x.id)}" placeholder="কাস্টমারকে আপডেট লিখে বাইরে চাপ দিন" value="${esc(x.note)}" maxlength="300"></div></article>`).join("") || empty;
  $("#messages").innerHTML = data.messages.map(x => `<article class="card"><h3>${esc(x.name)}</h3><p class="pre">${esc(x.text)}</p><p>${esc(x.phone)} · ${when(x.createdAt)}</p><div class="row">${wa(x.phone)}${del("messages", x.id)}</div></article>`).join("") || empty;
  $("#workList").innerHTML = data.works.map(x => `<div class="card row"><img src="${safeUrl(x.image)}" alt="" width="70"><b>${esc(x.title)}</b>${del("works", x.id)}</div>`).join("");
  $("#courseAdmin").innerHTML = data.courses.map(x => `<div class="card row"><img src="${safeUrl(x.image)}" alt="" width="90"><b>${esc(x.title)}</b><span>${x.type === "free" ? "ফ্রি" : "পেইড"}</span>${del("courses", x.id)}</div>`).join("");
  $("#packList").innerHTML = [...data.packages].sort((a, b) => a.order - b.order).map(x => `<div class="card row"><b>${esc(x.name)}</b><span>${esc(x.price)}</span><button class="btn small" data-edit="${esc(x.id)}">বদলান</button>${del("packages", x.id)}</div>`).join("");
  $("#seed").hidden = data.packages.length > 0;
}

// ছবি ছোট করে সরাসরি ডেটাবেসে রাখা হয়, তাই আলাদা স্টোরেজ লাগে না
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

document.querySelectorAll(".filters button").forEach(b => b.onclick = () => {
  $(".filters .on").classList.remove("on"); b.classList.add("on");
  document.querySelectorAll(".tab").forEach(t => t.hidden = t.id !== b.dataset.t);
});
$("#panel").addEventListener("change", e => {
  const { status, note } = e.target.dataset, id = status || note;
  if (!id) return;
  const patch = status ? { status: e.target.value } : { note: e.target.value };
  run(async () => { const b = F.writeBatch(db); b.update(F.doc(db, "orders", id), patch); b.set(F.doc(db, "track", id), patch, { merge: true }); await b.commit(); }, "আপডেট হয়েছে ✅");
});
$("#panel").addEventListener("click", e => {
  const { del: c, id, edit } = e.target.dataset;
  if (c && confirm("সত্যিই মুছবেন?")) run(async () => { await F.deleteDoc(F.doc(db, c, id)); if (c === "orders") await F.deleteDoc(F.doc(db, "track", id)); }, "মুছে ফেলা হয়েছে");
  if (edit) { const p = data.packages.find(x => x.id === edit), f = $("#packForm"); for (const k of ["id", "type", "name", "price", "features", "order"]) f.elements[k].value = p[k] ?? ""; f.scrollIntoView(); }
});
$("#workForm").onsubmit = e => {
  e.preventDefault(); const f = e.target; say("আপলোড হচ্ছে…");
  run(async () => { const image = await shrink(f.elements.file.files[0]); await F.addDoc(F.collection(db, "works"), { title: f.elements.title.value, type: f.elements.type.value, link: f.elements.link.value, image, createdAt: F.serverTimestamp() }); f.reset(); }, "কাজ যোগ হয়েছে ✅");
};
$("#courseForm").onsubmit = e => {
  e.preventDefault(); const f = e.target, { file, ...c } = Object.fromEntries(new FormData(f)); say("আপলোড হচ্ছে…");
  if (c.type === "paid") c.link = ""; // পেইড কোর্সের লিংক প্রকাশ্য ডেটাবেসে রাখা হয় না
  run(async () => { const image = await shrink(file); await F.addDoc(F.collection(db, "courses"), { ...c, image, createdAt: F.serverTimestamp() }); f.reset(); }, "কোর্স যোগ হয়েছে ✅");
};
$("#packForm").onsubmit = e => {
  e.preventDefault(); const f = e.target, { id, ...p } = Object.fromEntries(new FormData(f));
  p.order = Number(p.order) || 0;
  run(async () => { await (id ? F.setDoc(F.doc(db, "packages", id), p) : F.addDoc(F.collection(db, "packages"), p)); f.reset(); f.elements.id.value = ""; }, "প্যাকেজ সেভ হয়েছে ✅");
};
$("#seed").onclick = () => run(async () => { for (const p of PACKAGES) await F.addDoc(F.collection(db, "packages"), p); }, "প্যাকেজ আনা হয়েছে। এবার দাম বসান।");
$("#setForm").onsubmit = e => { e.preventDefault(); run(() => F.setDoc(F.doc(db, "settings", "main"), Object.fromEntries(new FormData(e.target))), "সেটিংস সেভ হয়েছে ✅"); };

if (!(await init(true))) {
  $("#loginNote").textContent = "আগে config.js-এ Firebase-এর তথ্য বসান (SETUP.txt দেখুন)।";
  $("#loginForm").hidden = true;
} else {
  $("#loginForm").onsubmit = async e => {
    e.preventDefault();
    try { await A.signInWithEmailAndPassword(auth, e.target.email.value, e.target.password.value); }
    catch { $("#loginNote").textContent = "ইমেইল বা পাসওয়ার্ড ভুল।"; }
  };
  $("#out").onclick = () => A.signOut(auth);
  A.onAuthStateChanged(auth, user => {
    stops.forEach(s => s()); stops = [];
    $("#login").hidden = !!user; $("#panel").hidden = !user; $("#out").hidden = !user;
    if (!user) return;
    for (const name of Object.keys(data)) stops.push(F.onSnapshot(F.collection(db, name), snap => {
      data[name] = snap.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      draw();
    }, () => say("অনুমতি নেই। Firebase Rules-এ আপনার UID ঠিকমতো বসেছে কিনা দেখুন।")));
    F.getDoc(F.doc(db, "settings", "main")).then(s => { const v = { ...SETTINGS, ...(s.exists() ? s.data() : {}) }; for (const k in v) if ($("#setForm").elements[k]) $("#setForm").elements[k].value = v[k]; });
  });
}
