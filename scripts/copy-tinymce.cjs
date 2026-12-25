// Menyalin berkas TinyMCE yang dibutuhkan dari node_modules ke public/tinymce (dijalankan otomatis oleh predev/prebuild).
// Opsional: bila paket 'tinymce-i18n' terpasang, antarmuka editor berbahasa Indonesia.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
let base;
try { base = path.dirname(require.resolve("tinymce/package.json", { paths: [root] })); }
catch { console.warn("\n⚠ Paket 'tinymce' belum terpasang, editor konten memakai editor sederhana.\n  Jalankan: npm i tinymce tinymce-i18n\n"); process.exit(0); }
const dst = path.join(root, "public", "tinymce");
fs.rmSync(dst, { recursive: true, force: true });
fs.mkdirSync(dst, { recursive: true });
// hanya berkas yang diminifikasi (tanpa sumber/peta) agar ringan
const keep = (src) => !(/\.map$/.test(src) || (/\.js$/.test(src) && !/\.min\.js$/.test(src)) || (/\.css$/.test(src) && !/\.min\.css$/.test(src)) || /\.d\.ts$/.test(src));
const cp = (rel) => { const s = path.join(base, rel); if (!fs.existsSync(s)) return; const d = path.join(dst, rel); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.cpSync(s, d, { recursive: true, filter: keep }); };
["tinymce.min.js", "license.txt", "models", "themes", "icons", "skins/ui/oxide", "skins/ui/oxide-dark", "skins/content/default", "skins/content/dark"].forEach(cp);
["lists", "link", "autolink", "image", "table", "code", "charmap"].forEach((p) => cp("plugins/" + p));
let language = "";
try {
  const major = JSON.parse(fs.readFileSync(path.join(base, "package.json"), "utf8")).version.split(".")[0];
  const i18n = path.dirname(require.resolve("tinymce-i18n/package.json", { paths: [root] }));
  const f = [`langs${major}`, "langs"].map((d) => path.join(i18n, d, "id.js")).find((p) => fs.existsSync(p));
  if (f) { fs.mkdirSync(path.join(dst, "langs"), { recursive: true }); fs.copyFileSync(f, path.join(dst, "langs", "id.js")); language = "id"; }
} catch { /* tinymce-i18n tidak terpasang: antarmuka berbahasa Inggris */ }
fs.writeFileSync(path.join(dst, "lang.json"), JSON.stringify({ language }));
console.log(`TinyMCE disalin ke public/tinymce (bahasa: ${language || "en"})`);
