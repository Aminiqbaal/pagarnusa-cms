// Menerapkan pembaruan (website penuh layar, foto + teks kaya pada konten, tombol lihat sandi, teks login)
// ke proyek yang SUDAH ADA tanpa menimpa berkas Anda. Aman dijalankan ulang; membuat cadangan *.bak-ui.
// Pemakaian dari folder proyek:  node scripts/apply-update.cjs
const fs = require("fs"), path = require("path"), cp = require("child_process"), os = require("os");
const root = path.join(__dirname, "..");
const P = (f) => path.join(root, f);
const part = (n) => fs.readFileSync(path.join(__dirname, n), "utf8");
const TAG = "ui-update-1";
const lines = [];
const note = (sym, m) => lines.push(`  ${sym} ${m}`);

function rep(s, a, b, label) {
  if (!s.includes(a)) { note("⚠", `${label}: bagian kode tidak ditemukan, dilewati`); return s; }
  note("✔", label); return s.split(a).join(b);
}
function syntaxOk(code) {
  const tmp = path.join(os.tmpdir(), `chk-${process.pid}-${Date.now()}.mjs`);
  fs.writeFileSync(tmp, code);
  try { cp.execFileSync(process.execPath, ["--check", tmp], { stdio: "pipe" }); return true; }
  catch { return false; }
  finally { try { fs.unlinkSync(tmp); } catch { /* abaikan */ } }
}
function edit(file, isJs, fn) {
  lines.push(`\n${file}`);
  if (!fs.existsSync(P(file))) return note("⚠", "berkas tidak ditemukan, dilewati");
  const before = fs.readFileSync(P(file), "utf8");
  if (before.includes(TAG)) return note("✔", "sudah diterapkan sebelumnya");
  const after = fn(before);
  if (after === before) return note("⚠", "tidak ada yang diubah");
  const stamped = (isJs ? `/* ${TAG} */\n` : `// ${TAG}\n`) + after;
  if (isJs && !syntaxOk(stamped)) return note("✖", "hasil gabungan tidak valid, berkas TIDAK diubah. Kirim berkas ini ke pengembang untuk disesuaikan.");
  if (!fs.existsSync(P(file + ".bak-ui"))) fs.writeFileSync(P(file + ".bak-ui"), before);
  fs.writeFileSync(P(file), stamped);
  note("✔", `diperbarui (cadangan: ${file}.bak-ui)`);
}

edit("src/main.js", true, (s) => {
  note("✔", "memuat tata letak penuh layar, gaya konten, tombol lihat sandi, dan galeri foto");
  return 'import "./ui/fullwidth.css";\nimport "./ui/content.css";\nimport "./ui/password-toggle.js";\nimport "./ui/post-gallery.js";\n' + s;
});

edit("src/cms.js", true, (s) => {
  s = 'import "./ui/content.css";\nimport { editorHTML, initEditor, editorValue, toEditable } from "./ui/richtext.js";\nimport { fitPhoto, makeThumb } from "./ui/photos.js";\n' + s;
  s = rep(s, "Pagar Nusa Gresik. Masuk dengan akun pengurus.", "Pagar Nusa CMS. Masuk dengan akun pengurus.", "teks halaman login diganti menjadi “Pagar Nusa CMS. …”");
  const i = s.indexOf("function postForm(id) {"), j = i < 0 ? -1 : s.indexOf("\n}\n", i);
  if (i < 0 || j < 0) note("⚠", "fungsi postForm tidak ditemukan: form konten tidak diubah");
  else { s = s.slice(0, i) + part("postform.part.txt").trimEnd() + s.slice(j + 2); note("✔", "form konten: editor teks kaya + unggah foto (sampul & galeri)"); }
  s = rep(s, '<tr><td>${esc(x.judul)}<br><span class="mini">${esc(x.author_nama)}', '<tr><td>${x.cover ? `<img class="thumb" src="${x.cover}" alt="">` : ""}${esc(x.judul)}<br><span class="mini">${esc(x.author_nama)}', "daftar konten: miniatur sampul");
  return s;
});

edit("src/site.js", true, (s) => {
  s = 'import { renderContent, stripTags } from "./ui/richtext.js";\n' + s;
  const ei = s.indexOf("const excerpt = (t) =>");
  if (ei < 0) note("⚠", "ringkasan berita: fungsi excerpt tidak ditemukan, dilewati");
  else {
    const el = s.indexOf("\n", ei), line = s.slice(ei, el);
    if (line.includes('String(t || "")')) { s = s.slice(0, ei) + line.replace('String(t || "")', "stripTags(t)") + s.slice(el); note("✔", "ringkasan berita: membuang tag HTML"); }
    else note("⚠", "ringkasan berita: bentuk fungsi berbeda, dilewati");
  }
  s = rep(s, '<a class="card post" href="${href(org)}?p=${p.id}">', '<a class="card post" href="${href(org)}?p=${p.id}">${p.cover ? `<img class="cover" src="${p.cover}" alt="" loading="lazy">` : ""}', "kartu berita: foto sampul");
  s = rep(s, "${paras(p.konten_html)}", '<div class="rc">${renderContent(p.konten_html)}</div>', "isi tulisan: tampil dengan format teks kaya");
  return s;
});

edit("firestore.rules", false, (s) => {
  const m = /match \/posts\/\{(\w+)\}\s*\{/.exec(s), d = /match \/databases\/\{(\w+)\}\/documents/.exec(s);
  if (!m || !d) { note("⚠", "blok 'match /posts' atau database tidak ditemukan: aturan foto TIDAK ditambahkan (perlu manual)"); return s; }
  let depth = 1, k = m.index + m[0].length;
  for (; k < s.length && depth > 0; k++) { if (s[k] === "{") depth++; else if (s[k] === "}") depth--; }
  const close = k - 1;
  note("✔", "aturan foto konten ditambahkan (subkoleksi posts/{id}/foto)");
  return s.slice(0, close) + part("rules-foto.part.txt").replace(/__ID__/g, m[1]).replace(/__DB__/g, d[1]) + s.slice(close);
});

console.log("Hasil pembaruan:" + lines.join("\n"));
console.log("\nLangkah berikut:\n  1) npm run dev  → uji (login, tulis konten dengan foto, halaman publik)\n  2) npx firebase-tools deploy --only firestore   → menerbitkan aturan foto\n  3) git add -A && git commit -m \"Konten berfoto, layar penuh, lihat sandi\" && git push");
