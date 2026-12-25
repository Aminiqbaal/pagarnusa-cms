// Halaman detail tulisan website publik (?p=ID): mengisi gambar di dalam teks (<img data-foto>)
// dan, untuk tulisan lama yang hanya punya galeri, menampilkan galeri di bagian atas.
async function run() {
  const art = document.querySelector("article.card.art"), pid = new URLSearchParams(location.search).get("p");
  if (!art || !pid || art.dataset.gal === pid) return;
  art.dataset.gal = pid;
  try {
    const [{ db }, fs] = await Promise.all([import("../firebase.js"), import("firebase/firestore")]);
    const snap = await fs.getDocs(fs.query(fs.collection(db, "posts", pid, "foto"), fs.orderBy("i")));
    const photos = snap.docs.map((d) => ({ id: d.id, data: d.data().data })).filter((p) => /^data:image\/(jpeg|png|webp|gif);base64,/.test(p.data));
    if (!photos.length) return;
    const inline = [...art.querySelectorAll("img[data-foto]")];
    if (inline.length) {
      const map = new Map(photos.map((p) => [p.id, p.data]));
      inline.forEach((img) => { const d = map.get(img.dataset.foto); if (d) { img.src = d; img.loading = "lazy"; img.addEventListener("click", () => zoom(d)); } else img.remove(); });
      return;
    }
    const gal = document.createElement("div"); gal.className = "gal";
    const mk = (src, cls) => { const i = document.createElement("img"); i.src = src; i.alt = ""; i.className = cls; i.loading = "lazy"; i.addEventListener("click", () => zoom(src)); return i; };
    gal.appendChild(mk(photos[0].data, "hero"));
    if (photos.length > 1) { const more = document.createElement("div"); more.className = "more"; photos.slice(1).forEach((p) => more.appendChild(mk(p.data, "thumbs"))); gal.appendChild(more); }
    art.insertBefore(gal, art.firstChild);
  } catch { /* gambar bersifat tambahan; teks tetap tampil */ }
}
function zoom(src) {
  const o = document.createElement("div"); o.className = "lb"; o.setAttribute("role", "dialog");
  const i = document.createElement("img"); i.src = src; i.alt = ""; o.appendChild(i);
  o.addEventListener("click", () => o.remove()); document.body.appendChild(o);
}
new MutationObserver(run).observe(document.documentElement, { childList: true, subtree: true });
run();
