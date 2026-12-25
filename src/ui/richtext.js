// Penyaring HTML aman, penampil konten, dan editor sederhana (cadangan bila TinyMCE tidak termuat).
// Konten lama berupa teks biasa tetap tampil (paragraf dipisah baris kosong).
const escAll = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const escLt = (t) => t.replace(/</g, "&lt;").replace(/>/g, "&gt;");

const ALLOW = new Set(["p", "br", "b", "strong", "i", "em", "u", "s", "strike", "del", "sub", "sup", "h1", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "code", "pre", "a", "hr", "img",
  "table", "thead", "tbody", "tfoot", "tr", "td", "th", "caption"]);
const VOID = new Set(["br", "hr", "img"]);
export const ID_OK = /^[A-Za-z0-9_-]{1,40}$/;

// Mengambil nilai atribut bernilai kutip dari string atribut sebuah tag.
export function getAttr(attrs, name) {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i").exec(attrs);
  return m ? (m[2] ?? m[3]) : "";
}
// Tag <img> aman: tanpa src; gambar dirujuk lewat data-foto (isi gambar ada di subkoleksi posts/{id}/foto).
export function imgTag(attrs, id) {
  const alt = getAttr(attrs, "alt").replace(/[<>]/g, "").replace(/"/g, "&quot;");
  const cls = (getAttr(attrs, "class").match(/\bimg-(left|right|center|full)\b/) || [])[0] || "";
  const w = getAttr(attrs, "width"), h = getAttr(attrs, "height");
  return `<img data-foto="${id}"${alt ? ` alt="${alt}"` : ""}${cls ? ` class="${cls}"` : ""}${/^\d{1,4}$/.test(w) ? ` width="${w}"` : ""}${/^\d{1,4}$/.test(h) ? ` height="${h}"` : ""}>`;
}
const align = (attrs) => { const m = /text-align\s*:\s*(left|center|right|justify)/i.exec(getAttr(attrs, "style")); return m ? ` style="text-align:${m[1].toLowerCase()}"` : ""; };

// Daftar putih: hanya tag di atas yang lolos; atribut dibuang kecuali yang disebut di bawah.
export function sanitizeHtml(src) {
  let s = String(src ?? "");
  s = s.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|iframe|object|embed|svg|math|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, "");
  let out = "", last = 0, m;
  const re = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  while ((m = re.exec(s))) {
    out += escLt(s.slice(last, m.index));
    last = re.lastIndex;
    let tag = m[1].toLowerCase();
    if (tag === "div") tag = "p";
    if (!ALLOW.has(tag)) continue;
    if (m[0][1] === "/") { if (!VOID.has(tag)) out += `</${tag}>`; continue; }
    if (tag === "a") {
      const url = getAttr(m[2], "href").trim();
      out += /^(https?:\/\/|mailto:|tel:)/i.test(url) ? `<a href="${url.replace(/"/g, "&quot;")}" target="_blank" rel="noopener noreferrer">` : "<a>";
      continue;
    }
    if (tag === "img") { const id = getAttr(m[2], "data-foto"); if (ID_OK.test(id)) out += imgTag(m[2], id); continue; }
    if (tag === "td" || tag === "th") {
      const cs = getAttr(m[2], "colspan"), rs = getAttr(m[2], "rowspan");
      out += `<${tag}${/^\d{1,2}$/.test(cs) ? ` colspan="${cs}"` : ""}${/^\d{1,2}$/.test(rs) ? ` rowspan="${rs}"` : ""}${align(m[2])}>`;
      continue;
    }
    out += ["p", "h1", "h2", "h3", "h4", "li", "blockquote"].includes(tag) ? `<${tag}${align(m[2])}>` : `<${tag}>`;
  }
  return out + escLt(s.slice(last));
}

export function stripTags(h) {
  return String(h ?? "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/(p|div|li|h[1-6]|blockquote|tr|caption)>/gi, " ").replace(/<(br|hr)\s*\/?>/gi, " ").replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ").trim();
}
// Ringkasan berita: kalimat pertama saja (maks. ±200 karakter).
export function firstSentence(html, max = 200) {
  const t = stripTags(html);
  if (!t) return "";
  const m = /^(.+?[.!?…])(?:\s|$)/.exec(t);
  let s = m ? m[1] : t;
  if (s.length > max) s = s.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
  return s;
}

export const looksHtml = (s) => /<\/?(p|br|b|i|u|s|em|strong|h[1-4]|ul|ol|li|blockquote|a|div|code|pre|hr|img|table|sub|sup)\b/i.test(String(s ?? ""));
export const plainToHtml = (t) => String(t ?? "").split(/\n\s*\n/).filter((p) => p.trim()).map((p) => `<p>${escAll(p).replace(/\n/g, "<br>")}</p>`).join("");
export const toEditable = (s) => (looksHtml(s) ? sanitizeHtml(s) : plainToHtml(s));
export const renderContent = (s) => toEditable(s);

/* ---------- editor sederhana (cadangan) ---------- */
export function editorHTML(id, html = "", ph = "Tulis isi konten di sini…") {
  const b = (cmd, label, title, val = "") => `<button type="button" data-cmd="${cmd}" data-val="${val}" title="${title}" aria-label="${title}">${label}</button>`;
  return `<div class="rte-tb" id="${id}-tb">
    ${b("undo", "↶", "Urungkan")}${b("redo", "↷", "Ulangi")}
    <select data-blk aria-label="Gaya paragraf"><option value="<p>">Teks biasa</option><option value="<h1>">Judul 1</option><option value="<h2>">Judul 2</option><option value="<h3>">Judul 3</option></select>
    ${b("bold", "<b>B</b>", "Tebal")}${b("italic", "<i>I</i>", "Miring")}${b("underline", "<u>U</u>", "Garis bawah")}${b("strikeThrough", "<s>S</s>", "Coret")}
    ${b("insertUnorderedList", "• ≡", "Daftar poin")}${b("insertOrderedList", "1.", "Daftar nomor")}${b("formatBlock", "❝", "Kutipan", "<blockquote>")}
    ${b("createLink", "🔗", "Tautan")}${b("removeFormat", "⌫", "Hapus format")}
  </div><div class="rte rc" id="${id}" contenteditable="true" data-ph="${escAll(ph)}">${html}</div>`;
}
export function initEditor(id) {
  const tb = document.getElementById(id + "-tb"), ed = document.getElementById(id);
  const run = (cmd, val) => {
    ed.focus();
    if (cmd === "createLink") {
      const u = (prompt("Alamat tautan (diawali https://)") || "").trim();
      if (!/^(https?:\/\/|mailto:|tel:)/i.test(u)) return;
      val = u;
    }
    document.execCommand(cmd, false, val || null);
  };
  tb.querySelectorAll("button").forEach((b) => {
    b.addEventListener("mousedown", (e) => e.preventDefault());
    b.addEventListener("click", () => run(b.dataset.cmd, b.dataset.val));
  });
  tb.querySelector("[data-blk]").addEventListener("change", (e) => { ed.focus(); document.execCommand("formatBlock", false, e.target.value); });
  ed.addEventListener("paste", (e) => { e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text/plain")); });
}
export const editorValue = (id) => { const h = sanitizeHtml(document.getElementById(id).innerHTML); return stripTags(h) ? h : ""; };
