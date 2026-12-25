// Pembaruan lanjutan: editor TinyMCE (gambar di dalam teks) dan ringkasan berita = kalimat pertama.
// Jalankan SETELAH apply-update.cjs. Aman dijalankan ulang; membuat cadangan *.bak-ui2.
// Pemakaian dari folder proyek:  node scripts/apply-update-2.cjs
const fs = require("fs"), path = require("path"), cp = require("child_process"), os = require("os");
const root = path.join(__dirname, "..");
const P = (f) => path.join(root, f);
const part = (n) => fs.readFileSync(path.join(__dirname, n), "utf8");
const TAG = "ui-update-2", NEED = "ui-update-1";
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
function edit(file, fn) {
  lines.push(`\n${file}`);
  if (!fs.existsSync(P(file))) return note("⚠", "berkas tidak ditemukan, dilewati");
  const before = fs.readFileSync(P(file), "utf8");
  if (before.includes(TAG)) return note("✔", "sudah diterapkan sebelumnya");
  if (!before.includes(NEED)) return note("⚠", "pembaruan pertama (apply-update.cjs) belum diterapkan pada berkas ini, dilewati");
  const after = fn(before);
  if (after === before) return note("⚠", "tidak ada yang diubah");
  const stamped = `/* ${TAG} */\n` + after;
  if (!syntaxOk(stamped)) return note("✖", "hasil gabungan tidak valid, berkas TIDAK diubah. Kirim berkas ini ke pengembang untuk disesuaikan.");
  if (!fs.existsSync(P(file + ".bak-ui2"))) fs.writeFileSync(P(file + ".bak-ui2"), before);
  fs.writeFileSync(P(file), stamped);
  note("✔", `diperbarui (cadangan: ${file}.bak-ui2)`);
}

edit("src/cms.js", (s) => {
  s = 'import { mountEditor, extractImages, prepareContent } from "./ui/tiny.js";\nimport { stripTags } from "./ui/richtext.js";\n' + s;
  const i = s.indexOf("function postForm(id) {"), j = i < 0 ? -1 : s.indexOf("\n}\n", i);
  if (i < 0 || j < 0) note("⚠", "fungsi postForm tidak ditemukan: form konten tidak diubah");
  else { s = s.slice(0, i) + part("postform2.part.txt").trimEnd() + s.slice(j + 2); note("✔", "form konten memakai TinyMCE (gambar di dalam teks, sampul otomatis dari gambar pertama)"); }
  return s;
});

edit("src/site.js", (s) => {
  s = rep(s, 'import { renderContent, stripTags } from "./ui/richtext.js";', 'import { renderContent, stripTags, firstSentence } from "./ui/richtext.js";', "impor ringkasan satu kalimat");
  const ei = s.indexOf("const excerpt = (t) =>");
  if (ei < 0) note("⚠", "ringkasan berita: fungsi excerpt tidak ditemukan, dilewati");
  else { const el = s.indexOf("\n", ei); s = s.slice(0, ei) + "const excerpt = (t) => firstSentence(t);" + s.slice(el); note("✔", "ringkasan berita = kalimat pertama"); }
  return s;
});

// package.json: salin berkas TinyMCE otomatis sebelum dev/build
lines.push("\npackage.json");
try {
  const pf = P("package.json"), pkg = JSON.parse(fs.readFileSync(pf, "utf8")); pkg.scripts ||= {};
  const cmd = "node scripts/copy-tinymce.cjs";
  let changed = false;
  if (!(pkg.scripts.predev || "").includes("copy-tinymce")) { pkg.scripts.predev = cmd; changed = true; }
  if (!(pkg.scripts.prebuild || "").includes("copy-tinymce")) { pkg.scripts.prebuild = pkg.scripts.prebuild ? `${pkg.scripts.prebuild} && ${cmd}` : cmd; changed = true; }
  if (changed) { fs.writeFileSync(pf + ".bak-ui2", fs.readFileSync(pf)); fs.writeFileSync(pf, JSON.stringify(pkg, null, 2) + "\n"); note("✔", "skrip predev/prebuild menyalin TinyMCE"); } else note("✔", "sudah diatur");
} catch (e) { note("⚠", "package.json tidak dapat diubah: " + e.message); }

// .gitignore: berkas hasil salinan tidak perlu di-commit
lines.push("\n.gitignore");
try {
  const gf = P(".gitignore"), g = fs.existsSync(gf) ? fs.readFileSync(gf, "utf8") : "";
  if (!/^public\/tinymce\/?$/m.test(g)) { fs.writeFileSync(gf, g.replace(/\n?$/, "\n") + "public/tinymce\n*.bak-ui\n*.bak-ui2\n"); note("✔", "mengabaikan public/tinymce dan berkas cadangan"); } else note("✔", "sudah diatur");
} catch (e) { note("⚠", ".gitignore tidak dapat diubah: " + e.message); }

console.log("Hasil pembaruan:" + lines.join("\n"));
const hasTiny = fs.existsSync(P("node_modules/tinymce/package.json"));
console.log(`\nLangkah berikut:\n${hasTiny ? "" : "  0) npm i tinymce tinymce-i18n      (WAJIB: paket editor belum terpasang)\n"}  1) npm run dev   → buka CMS, Konten → Tulis konten (editor TinyMCE muncul)\n  2) git add -A && git commit -m "Editor TinyMCE dan ringkasan satu kalimat" && git push`);
