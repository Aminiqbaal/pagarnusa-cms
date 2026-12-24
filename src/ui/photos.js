// Pemrosesan foto di sisi klien: dikecilkan dan dikompres agar muat di Firestore (tanpa Cloud Storage).
const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Foto tidak dapat dibaca.")); i.src = src; });
function draw(img, w, h, cover) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
  if (cover) { const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s; g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh); }
  else g.drawImage(img, 0, 0, w, h);
  return c;
}
// Foto penuh: sisi terpanjang maks. 1280 px, JPEG, maks. ±480 ribu karakter base64.
export async function fitPhoto(file, limit = 480000) {
  if (!/^image\//.test(file.type)) throw new Error("Berkas harus berupa gambar.");
  const url = URL.createObjectURL(file), img = await load(url); URL.revokeObjectURL(url);
  for (const [side, q] of [[1280, 0.8], [1280, 0.7], [1024, 0.7], [900, 0.65], [800, 0.6], [640, 0.55]]) {
    const s = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
    const d = draw(img, Math.round(img.naturalWidth * s), Math.round(img.naturalHeight * s), false).toDataURL("image/jpeg", q);
    if (d.length <= limit) return d;
  }
  throw new Error("Foto terlalu besar. Pilih foto lain atau perkecil resolusinya.");
}
// Sampul untuk daftar berita: 480x270 (16:9), maks. ±70 ribu karakter.
export async function makeThumb(dataUrl, limit = 70000) {
  const img = await load(dataUrl);
  for (const q of [0.7, 0.6, 0.5, 0.4]) { const d = draw(img, 480, 270, true).toDataURL("image/jpeg", q); if (d.length <= limit) return d; }
  return draw(img, 320, 180, true).toDataURL("image/jpeg", 0.4);
}
