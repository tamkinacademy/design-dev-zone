import { firebaseConfig } from "./config.js";
export const ready = !!(firebaseConfig.apiKey && firebaseConfig.projectId);
const V = "https://www.gstatic.com/firebasejs/10.14.1/firebase-";
export let F = null, db = null, A = null, auth = null;
export async function init(withAuth) {
  if (!ready) return false;
  try {
    const app = (await import(V + "app.js")).initializeApp(firebaseConfig);
    F = await import(V + "firestore.js");
    db = F.getFirestore(app);
    if (withAuth) { A = await import(V + "auth.js"); auth = A.getAuth(app); }
    return true;
  } catch (e) { console.error(e); return false; }
}
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const safeUrl = u => /^(https?:\/\/|data:image\/|[\w-]+\.(jpg|png)$)/i.test(u || "") ? esc(u) : "";
export const STATUS = { new: "নতুন", working: "কাজ চলছে", done: "সম্পন্ন", cancel: "বাতিল" };
