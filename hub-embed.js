/* ক্রিয়েটর হাব - ব্লগারে ঘোষণা, কোর্স ও লিডারবোর্ড দেখানোর স্ক্রিপ্ট */
(function () {
  var KEY = "AIzaSyChBYYoxgZ-PQKjArBnimzcW6QA6-crq-I", PROJECT = "design-dev-zone";
  var CONTACT = ""; // পেইড কোর্সে "যোগাযোগ" বাটনের লিংক, যেমন https://wa.me/8801XXXXXXXXX
  var BASE = "https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents/";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var okUrl = function (u) { return /^https?:\/\//i.test(u || "") ? esc(u) : ""; };
  var okImg = function (u) { return /^(https?:\/\/|data:image\/)/i.test(u || "") ? esc(u) : ""; };
  function val(v) {
    if (!v) return null;
    if ("stringValue" in v) return v.stringValue;
    if ("integerValue" in v) return +v.integerValue;
    if ("doubleValue" in v) return v.doubleValue;
    if ("timestampValue" in v) return Date.parse(v.timestampValue) / 1000;
    if ("arrayValue" in v) return (v.arrayValue.values || []).map(val);
    if ("mapValue" in v) return obj(v.mapValue.fields || {});
    return null;
  }
  function obj(f) { var o = {}; for (var k in f) o[k] = val(f[k]); return o; }
  function get(col, size) {
    return fetch(BASE + col + "?pageSize=" + size + "&key=" + KEY).then(function (r) { return r.json(); })
      .then(function (j) { return (j.documents || []).map(function (d) { var o = obj(d.fields || {}); o._id = d.name.split("/").pop(); return o; }); })
      .catch(function () { return []; });
  }
  var css = ".dd{font-family:'Hind Siliguri',sans-serif;color:#e8eefc}.dd *{box-sizing:border-box}.dd-n{background:#0b1730;border:1px solid #1d3a73;border-left:4px solid #ffd23d;border-radius:10px;padding:12px 16px;margin:0 0 10px}.dd-n a{color:#19f0c0}.dd-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;align-items:start}.dd-c{background:#0a1224;border:1px solid #1b2a44;border-radius:14px;overflow:hidden}.dd-c img{width:100%;height:auto;display:block;background:#02060f;cursor:zoom-in}.dd-c div{padding:12px 14px}.dd-c h3{margin:0 0 6px;font-size:1.1rem;color:#fff}.dd-c p{margin:4px 0;color:#b8c4e0;font-size:.95rem}.dd-t{display:inline-block;border-radius:20px;padding:2px 12px;font-size:.85rem;font-weight:700;background:#0c3b30;color:#19f0c0}.dd-t.p{background:#4a3a00;color:#ffd23d}.dd-b{display:inline-block;margin-top:8px;background:#2b6bff;color:#fff!important;padding:8px 18px;border-radius:10px;text-decoration:none;font-weight:700}.dd-l{list-style:none;margin:0;padding:0}.dd-l li{display:flex;justify-content:space-between;background:#0a1224;border:1px solid #1b2a44;border-radius:10px;padding:10px 14px;margin:0 0 8px}.dd-l b{color:#ffd23d}.dd-z{position:fixed;inset:0;background:#000d;display:grid;place-items:center;z-index:99999;cursor:zoom-out}.dd-z img{max-width:96vw;max-height:94vh}";
  css += ".dd-f{background:#0a1224;border:1px solid #1b2a44;border-radius:14px;padding:16px;max-width:560px}.dd-f input,.dd-f select,.dd-f textarea{width:100%;margin:0 0 10px;padding:10px 12px;background:#050b18;color:#fff;border:1px solid #27406e;border-radius:8px;font:inherit}.dd-f .hp{position:absolute;left:-9999px}.dd-f button{background:#2b6bff;color:#fff;border:0;border-radius:10px;padding:10px 22px;font:inherit;font-weight:700;cursor:pointer}.dd-m{margin:10px 0 0;color:#19f0c0}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var $ = function (id) { return document.getElementById(id); };
  var byNew = function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); };


  function send(col, f, done) {
    var fields = {}; Object.keys(f).forEach(function (k) { fields[k] = { stringValue: String(f[k]) }; });
    fields.at = { integerValue: String(Date.now()) };
    return fetch(BASE + col + "?key=" + KEY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: fields }) })
      .then(function (r) { done(r.ok); }).catch(function () { done(false); });
  }
  function form(id, col, status, html, pick, okText) {
    var el = $(id); if (!el) return; el.className = "dd";
    el.innerHTML = '<form class="dd-f">' + html + '<input class="hp" name="website" tabindex="-1" autocomplete="off"><button>পাঠান</button><p class="dd-m"></p></form>';
    var fm = el.firstChild, msg = fm.querySelector(".dd-m");
    fm.onsubmit = function (e) {
      e.preventDefault(); var d = {}; new FormData(fm).forEach(function (v, k) { d[k] = String(v).trim(); });
      if (d.website) { msg.textContent = okText; return; }
      delete d.website; d.status = status; msg.textContent = "পাঠানো হচ্ছে…";
      send(col, pick(d), function (ok) { msg.textContent = ok ? okText : "পাঠানো যায়নি, আবার চেষ্টা করুন।"; if (ok) fm.reset(); });
    };
  }
  form("dd-apply", "hub_applications", "new",
    '<input name="name" placeholder="আপনার নাম" required maxlength="80"><select name="method"><option>bKash</option><option>Nagad</option><option>Rocket</option></select><input name="phone" placeholder="পেমেন্ট নম্বর" required maxlength="20"><input name="fb" placeholder="Facebook প্রোফাইল লিংক" maxlength="200"><input name="refBy" placeholder="রেফারেল কোড (থাকলে)" maxlength="20"><textarea name="about" rows="3" placeholder="আপনি কী নিয়ে লিখতে চান?" required maxlength="600"></textarea>',
    function (d) { return { name: d.name, phone: d.phone, method: d.method, fb: d.fb, refBy: (d.refBy || "").toUpperCase(), about: d.about, status: d.status }; }, "আবেদন পাঠানো হয়েছে ✅ অনুমোদন হলে আমরা যোগাযোগ করব।");
  form("dd-submit", "hub_submissions", "pending",
    '<input name="code" placeholder="আপনার লেখক কোড (যেমন DD-ABCD123)" required maxlength="20"><input name="title" placeholder="পোস্টের শিরোনাম" required maxlength="150"><select name="category"><option>ডিজাইন টিপস</option><option>মোবাইল গ্রাফিক্স</option><option>ওয়েব/অ্যাপ</option><option>ফ্রি রিসোর্স</option><option>অন্যান্য</option></select><input name="link" placeholder="লেখার লিংক (Google Doc/Drive, শেয়ার অন)" maxlength="300"><textarea name="text" rows="6" placeholder="অথবা এখানে লেখাটি পেস্ট করুন" maxlength="8000"></textarea>',
    function (d) { return { code: d.code.toUpperCase(), title: d.title, category: d.category, link: d.link, text: d.text, status: d.status }; }, "পোস্ট জমা হয়েছে ✅ যাচাইয়ের পর অনুমোদন দেওয়া হবে।");
  if ($("dd-notices")) get("hub_notices", 5).then(function (l) {
    $("dd-notices").className = "dd";
    $("dd-notices").innerHTML = l.sort(byNew).map(function (n) { return '<div class="dd-n">📢 ' + esc(n.text) + (okUrl(n.link) ? ' <a href="' + okUrl(n.link) + '" target="_blank" rel="noopener">বিস্তারিত</a>' : "") + "</div>"; }).join("");
  });
  if ($("dd-courses")) get("hub_courses", 12).then(function (l) {
    var el = $("dd-courses"); el.className = "dd";
    el.innerHTML = '<div class="dd-g">' + l.sort(byNew).map(function (c) {
      var free = c.type === "free", link = free ? okUrl(c.link) : okUrl(CONTACT);
      return '<article class="dd-c"><img src="' + okImg(c.image) + '" alt="' + esc(c.title) + '" loading="lazy"><div><span class="dd-t' + (free ? "" : " p") + '">' + (free ? "ফ্রি" : "পেইড") + "</span><h3>" + esc(c.title) + "</h3>" + (c.date ? "<p>📅 " + esc(c.date) + "</p>" : "") + (c.price && !free ? "<p>💰 " + esc(c.price) + "</p>" : "") + (c.desc ? "<p>" + esc(c.desc) + "</p>" : "") + (link ? '<a class="dd-b" target="_blank" rel="noopener" href="' + link + '">' + (free ? "শুরু করুন" : "ভর্তি হতে যোগাযোগ") + "</a>" : "") + "</div></article>";
    }).join("") + "</div>";
    el.onclick = function (e) {
      if (e.target.tagName === "IMG") { var z = document.createElement("div"); z.className = "dd dd-z"; z.innerHTML = '<img src="' + e.target.src + '" alt="">'; z.onclick = function () { z.remove(); }; document.body.appendChild(z); }
    };
    if (!l.length) el.innerHTML = "<p>শীঘ্রই নতুন কোর্স আসছে।</p>";
  });
  if ($("dd-leaders")) get("hub_leaders", 12).then(function (l) {
    var el = $("dd-leaders"); el.className = "dd";
    l.sort(function (a, b) { return String(b.month).localeCompare(String(a.month)); });
    var m = l[0]; if (!m || !m.top || !m.top.length) { el.innerHTML = "<p>শীঘ্রই লিডারবোর্ড আসছে।</p>"; return; }
    el.innerHTML = "<h3>🏆 সেরা ক্রিয়েটর (" + esc(m.month) + ')</h3><ol class="dd-l">' + m.top.map(function (t, i) { return "<li><span>" + (i + 1) + ". " + esc(t.name) + "</span><b>" + Number(t.views).toLocaleString("bn-BD") + " ভিউ</b></li>"; }).join("") + "</ol>";
  });
})();
