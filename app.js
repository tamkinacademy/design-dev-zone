import { SETTINGS, WORKS, PACKAGES } from "./config.js";
import { init, F, db, esc, safeUrl, STATUS } from "./fb.js";
const $ = s => document.querySelector(s);
let courses = [], cfilter = "all", works = WORKS, packs = PACKAGES, settings = { ...SETTINGS }, filter = "all", online = false;

function drawWorks() {
  const list = works.filter(w => filter === "all" || w.type === filter);
  $("#gallery").innerHTML = list.map(w => `<figure><img src="${safeUrl(w.image)}" alt="${esc(w.title)}" loading="lazy"><figcaption><span>${esc(w.title)}</span>${/^https?:\/\//.test(w.link || "") ? `<a class="btn small" href="${esc(w.link)}" target="_blank" rel="noopener">ভিজিট</a>` : ""}</figcaption></figure>`).join("") || '<p class="center">শিগগিরই নতুন কাজ যোগ হবে।</p>';
}
function drawCourses() {
  const list = courses.filter(c => cfilter === "all" || c.type === cfilter);
  $("#courseList").innerHTML = list.map(c => `<article class="card course">${c.image ? `<img class="banner" src="${safeUrl(c.image)}" alt="${esc(c.title)}">` : ""}<p>${c.type === "free" ? "ফ্রি কোর্স" : "পেইড কোর্স"}</p><h3>${esc(c.title)}</h3><p class="pre">${esc(c.desc)}</p><div class="price">${c.type === "free" ? "ফ্রি" : esc(c.price) || "আলোচনা সাপেক্ষে"}</div>${c.type === "paid" ? `<button class="btn" data-course="${esc(c.title)}">ভর্তি হোন</button>` : /^https?:\/\//.test(c.link || "") ? `<a class="btn" href="${esc(c.link)}" target="_blank" rel="noopener">কোর্স শুরু করুন</a>` : "<p>শিগগিরই শুরু হবে</p>"}</article>`).join("") || '<p class="center">শিগগিরই কোর্স আসছে।</p>';
}
function drawPacks() {
  $("#packages").innerHTML = packs.map(p => `<article class="card"><p>${p.type === "web" ? "ওয়েবসাইট" : "ডিজাইন"}</p><h3>${esc(p.name)}</h3><div class="price">${p.price ? esc(p.price) : "আলোচনা সাপেক্ষে"}</div><ul>${String(p.features || "").split("\n").filter(Boolean).map(f => `<li>${esc(f)}</li>`).join("")}</ul><button class="btn" data-name="${esc(p.name)}" data-type="${esc(p.type)}">অর্ডার করুন</button></article>`).join("");
  $("[name=package]").innerHTML = '<option value="">প্যাকেজ (ঐচ্ছিক)</option>' + packs.map(p => `<option>${esc(p.name)}</option>`).join("");
}
function drawLinks() {
  const wa = String(settings.whatsapp || "").replace(/\D/g, "");
  $("#wa").hidden = !wa; if (wa) $("#wa").href = "https://wa.me/" + wa;
  $("#links").innerHTML = [/^https?:\/\//.test(settings.facebook) && `<a href="${esc(settings.facebook)}" target="_blank">Facebook</a>`, settings.email && `<a href="mailto:${esc(settings.email)}">Email</a>`].filter(Boolean).join("");
}

$("#cfilters").onclick = e => {
  if (!e.target.dataset.c) return;
  $("#cfilters .on").classList.remove("on"); e.target.classList.add("on"); cfilter = e.target.dataset.c; drawCourses();
};
$("#courseList").onclick = e => {
  if (e.target.classList.contains("banner")) { $("#zoom img").src = e.target.src; $("#zoom").showModal(); return; }
  const name = e.target.dataset.course; if (!name) return;
  const sel = $("[name=package]");
  sel.add(new Option(name, name)); sel.value = name;
  $("[name=service]").value = "কোর্স";
  $("#order").scrollIntoView();
};
document.querySelectorAll("#works .filters button").forEach(b => b.onclick = () => {
  $("#works .filters .on").classList.remove("on"); b.classList.add("on"); filter = b.dataset.f; drawWorks();
});
$("#gallery").onclick = e => { if (e.target.tagName === "IMG") { $("#zoom img").src = e.target.src; $("#zoom").showModal(); } };
$("#zoom").onclick = () => $("#zoom").close();
$("#packages").onclick = e => {
  const d = e.target.dataset; if (!d.name) return;
  $("[name=package]").value = d.name;
  $("[name=service]").value = d.type === "web" ? "ওয়েবসাইট" : "গ্রাফিক্স ডিজাইন";
  $("#order").scrollIntoView();
};

function handle(form, send) {
  const note = form.querySelector(".note"), btn = form.querySelector("button");
  form.onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    if (d.website) return; // স্প্যাম বট
    delete d.website;
    if (!online) { note.textContent = "ফর্মটি এখনো চালু হয়নি। অনুগ্রহ করে আমাদের ফেসবুক পেজে ইনবক্স করুন।"; return; }
    btn.disabled = true; note.textContent = "পাঠানো হচ্ছে…";
    try { note.textContent = await send(d); form.reset(); }
    catch (err) { console.error(err); note.textContent = "পাঠানো যায়নি। আবার চেষ্টা করুন।"; }
    btn.disabled = false;
  };
}
handle($("#orderForm"), async d => {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const code = Array.from(crypto.getRandomValues(new Uint8Array(10)), n => abc[n % 32]).join("");
  const batch = F.writeBatch(db);
  batch.set(F.doc(db, "orders", code), { ...d, status: "new", createdAt: F.serverTimestamp() });
  batch.set(F.doc(db, "track", code), { status: "new", note: "" });
  await batch.commit();
  return `অর্ডার পাঠানো হয়েছে ✅ আপনার অর্ডার কোড: ${code} (লিখে রাখুন)`;
});
handle($("#msgForm"), async d => {
  await F.addDoc(F.collection(db, "messages"), { ...d, createdAt: F.serverTimestamp() });
  return "মেসেজ পাঠানো হয়েছে ✅";
});
$("#trackForm").onsubmit = async e => {
  e.preventDefault();
  const note = e.target.querySelector(".note"), code = e.target.code.value.trim().toUpperCase();
  if (!online) { note.textContent = "ট্র্যাকিং এখনো চালু হয়নি।"; return; }
  try {
    const s = await F.getDoc(F.doc(db, "track", code));
    note.textContent = s.exists() ? `অবস্থা: ${STATUS[s.data().status] || ""}\n${s.data().note || ""}` : "এই কোডে কোনো অর্ডার পাওয়া যায়নি।";
  } catch { note.textContent = "এখন দেখা যাচ্ছে না। পরে চেষ্টা করুন।"; }
};

$("#year").textContent = new Date().getFullYear();
drawWorks(); drawCourses(); drawPacks(); drawLinks();
online = await init();
if (online) {
  const all = async n => (await F.getDocs(F.collection(db, n))).docs.map(d => d.data());
  try {
    const [w, p, s, c] = await Promise.all([all("works"), all("packages"), F.getDoc(F.doc(db, "settings", "main")), all("courses")]);
    courses = c.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    works = [...w.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)), ...WORKS];
    if (p.length) packs = p.sort((a, b) => a.order - b.order);
    if (s.exists()) settings = { ...settings, ...s.data() };
    drawWorks(); drawCourses(); drawPacks(); drawLinks();
  } catch (e) { console.error(e); }
}
