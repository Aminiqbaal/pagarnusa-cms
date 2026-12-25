// Integrasi TinyMCE (dimuat dari /tinymce, disalin dari paket npm oleh scripts/copy-tinymce.cjs).
// Gambar di dalam teks disimpan terpisah di subkoleksi posts/{id}/foto; isi konten hanya memuat <img data-foto="ID">.
import { fitPhoto } from "./photos.js";
import { editorHTML, initEditor, editorValue, getAttr, imgTag, ID_OK } from "./richtext.js";

const DATA_URL = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;
let seq = 0;
const newId = () => "g" + Date.now().toString(36) + (seq++).toString(36);

// Mengubah <img src="data:..."> menjadi <img data-foto="ID"> dan mengembalikan daftar gambarnya.
// data = null berarti gambar lama yang isinya tidak dimuat (jangan ditulis ulang/dihapus).
export function extractImages(html) {
  const images = [];
  const out = String(html ?? "").replace(/<img\b[^>]*>/gi, (tag) => {
    const attrs = tag.slice(4), src = getAttr(attrs, "src").trim();
    let id = getAttr(attrs, "data-foto");
    if (!ID_OK.test(id)) id = "";
    let data = null;
    if (DATA_URL.test(src)) data = src; else if (!id) return ""; // gambar tanpa sumber yang sah dibuang
    if (!id) id = newId();
    images.push({ id, data });
    return imgTag(attrs, id);
  });
  return { html: out, images };
}

// Menyiapkan isi untuk editor: placeholder diberi src dari foto tersimpan; foto lama yang belum dirujuk ditaruh di awal.
export function prepareContent(html, docs) {
  const ok = docs.filter((d) => DATA_URL.test(String(d.data || "")));
  const map = new Map(ok.map((d) => [d.id, d.data])), used = new Set();
  const out = String(html ?? "").replace(/<img\b[^>]*>/gi, (tag) => {
    const id = getAttr(tag.slice(4), "data-foto");
    if (!map.has(id)) return tag;
    used.add(id);
    return tag.replace(/<img\b/i, `<img src="${map.get(id)}"`);
  });
  const extra = ok.filter((d) => !used.has(d.id)).sort((a, b) => (a.i ?? 0) - (b.i ?? 0)).map((d) => `<p><img data-foto="${d.id}" src="${d.data}"></p>`).join("");
  return extra + out;
}

let tinyP;
export function loadTiny() {
  if (window.tinymce) return Promise.resolve(window.tinymce);
  return (tinyP ||= new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "/tinymce/tinymce.min.js";
    s.onload = () => (window.tinymce ? res(window.tinymce) : rej(new Error("TinyMCE tidak termuat.")));
    s.onerror = () => { tinyP = null; rej(new Error("TinyMCE belum terpasang. Jalankan: npm i tinymce, lalu npm run dev.")); };
    document.head.appendChild(s);
  }));
}
const tinyLang = () => fetch("/tinymce/lang.json").then((r) => r.json()).then((j) => j.language || undefined).catch(() => undefined);

const CONTENT_CSS = `body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.6;margin:12px}
img{max-width:100%;height:auto;border-radius:6px}.img-center{display:block;margin:1em auto}.img-left{float:left;margin:.3em 1em .6em 0;max-width:45%}
.img-right{float:right;margin:.3em 0 .6em 1em;max-width:45%}.img-full{display:block;width:100%}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:6px 8px}blockquote{border-left:4px solid #1f6b4f;margin:0 0 1em;padding:.2em 1em;color:#555}`;

// Memasang editor di dalam elemen #wrapId. Bila TinyMCE gagal dimuat, memakai editor sederhana.
export async function mountEditor(wrapId, html) {
  const wrap = document.getElementById(wrapId);
  wrap.innerHTML = `<textarea id="${wrapId}-ta"></textarea>`;
  document.getElementById(wrapId + "-ta").value = html;
  try {
    const tinymce = await loadTiny(), language = await tinyLang();
    const dark = document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
    const [ed] = await tinymce.init({
      target: document.getElementById(wrapId + "-ta"), license_key: "gpl", suffix: ".min", language,
      skin: dark ? "oxide-dark" : "oxide", content_css: dark ? "dark" : "default", content_style: CONTENT_CSS,
      ui_container: "#dlg", menubar: false, branding: false, promotion: false, height: 420, resize: true,
      plugins: "lists link autolink image table code charmap",
      toolbar: "undo redo | blocks | bold italic underline strikethrough | alignleft aligncenter alignright | bullist numlist blockquote | link image table | charmap removeformat code",
      block_formats: "Teks biasa=p; Judul 1=h1; Judul 2=h2; Judul 3=h3",
      image_caption: false, image_description: true, image_dimensions: true,
      image_class_list: [{ title: "Tengah", value: "img-center" }, { title: "Kiri (teks mengalir)", value: "img-left" }, { title: "Kanan (teks mengalir)", value: "img-right" }, { title: "Lebar penuh", value: "img-full" }],
      images_file_types: "jpeg,jpg,png,gif,webp", paste_data_images: true, automatic_uploads: true,
      images_upload_handler: (blobInfo) => fitPhoto(blobInfo.blob()),
      convert_urls: false, relative_urls: false, remove_script_host: false, link_default_target: "_blank",
      extended_valid_elements: "img[data-foto|src|alt|class|width|height]",
    });
    document.getElementById("dlg")?.addEventListener("close", () => { try { tinymce.remove(ed); } catch { /* sudah dilepas */ } }, { once: true });
    return { tiny: true, getHtml: async () => { await ed.uploadImages(); return ed.getContent(); } };
  } catch (error) {
    wrap.innerHTML = editorHTML(wrapId + "-fb", html);
    initEditor(wrapId + "-fb");
    return { tiny: false, error, getHtml: async () => editorValue(wrapId + "-fb") };
  }
}
