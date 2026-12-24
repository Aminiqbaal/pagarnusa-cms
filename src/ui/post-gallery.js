// Menyisipkan galeri foto pada halaman detail tulisan website publik (?p=ID).
// Berdiri sendiri: tidak mengubah kode site.js, dan memuat Firebase hanya saat dibutuhkan.
async function run() {
  const art = document.querySelector("article.card.art"), pid = new URLSearchParams(location.search).get("p");
  if (!art || !pid || art.dataset.gal === pid) return;
  art.dataset.gal = pid;
  try {
    const [{ db }, fs] = await Promise.all([import("../firebase.js"), import("firebase/firestore")]);
    const snap = await fs.getDocs(fs.query(fs.collection(db, "posts", pid, "foto"), fs.orderBy("i")));
    const imgs = snap.docs.map((d) => d.data().data).filter((u) => /^data:image\/(jpeg|png|webp);base64,/.test(u));
    if (!imgs.length) return;
    const gal = document.createElement("div"); gal.className = "gal";
    const mk = (src, cls) => { const i = document.createElement("img"); i.src = src; i.alt = ""; i.className = cls; i.loading = "lazy"; i.addEventListener("click", () => zoom(src)); return i; };
    gal.appendChild(mk(imgs[0], "hero"));
    if (imgs.length > 1) { const more = document.createElement("div"); more.className = "more"; imgs.slice(1).forEach((u) => more.appendChild(mk(u, "thumbs"))); gal.appendChild(more); }
    art.insertBefore(gal, art.firstChild);
  } catch { /* galeri bersifat tambahan; tulisan tetap tampil */ }
}
function zoom(src) {
  const o = document.createElement("div"); o.className = "lb"; o.setAttribute("role", "dialog");
  const i = document.createElement("img"); i.src = src; i.alt = ""; o.appendChild(i);
  o.addEventListener("click", () => o.remove()); document.body.appendChild(o);
}
new MutationObserver(run).observe(document.documentElement, { childList: true, subtree: true });
run();
