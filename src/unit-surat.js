// Fitur: (1) Unit bawahan (CRUD nama + kode per tingkat), (2) Surat undangan resmi bernomor, (3) Masa bakti kepengurusan.
// Dipasang dari cms.js lewat registerUnitSurat(). Semua aturan hak akses juga dijaga firestore.rules.
import { collection, doc, getDocs, setDoc, updateDoc, deleteDoc, query, where, limit, onSnapshot, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase.js";

/* ---------- aturan organisasi ---------- */
// Siapa boleh mengelola tingkat apa (satu tingkat langsung di bawahnya).
export const CHILD_TNG = { pusat: ["wilayah"], wilayah: ["cabang"], cabang: ["pac"], pac: ["ranting", "rayon"] };
const NAMA = { pusat: "Pimpinan Pusat", wilayah: "Pimpinan Wilayah", cabang: "Pimpinan Cabang", pac: "Pimpinan Anak Cabang", ranting: "Pimpinan Ranting", rayon: "Pimpinan Rayon" };
const NAMA_PENDEK = { wilayah: "wilayah", cabang: "cabang", pac: "anak cabang", ranting: "ranting", rayon: "rayon" };
const ID_PFX = { wilayah: "PW", cabang: "PC", pac: "PAC", ranting: "RNT", rayon: "RYN" };
// Singkatan tingkat di nomor surat, mis. "PAC-IV". Ubah di sini bila singkatan resmi berbeda.
export const PFX = { pusat: "PP", wilayah: "PW", cabang: "PC", pac: "PAC", ranting: "PRT", rayon: "PRY" };
// Masa bakti satu periode (tahun).
export const MASA = { pusat: 5, wilayah: 5, cabang: 5, pac: 5, ranting: 2, rayon: 2 };

/* ---------- pedoman surat ---------- */
export const JENIS = {
  "A-1": { nama: "SURAT KHUSUS", sub: ["Surat Keputusan", "Surat Pengesahan", "Surat Pengangkatan", "Surat Rekomendasi", "Surat Perjanjian", "Surat Instruksi", "Surat Mandat", "Surat Pernyataan"] },
  "A-2": { nama: "SURAT UMUM", sub: ["Surat Rutin", "Surat Pengantar", "Surat Keterangan"] },
};
export const TTD = {
  "A-I": ["Ketua Umum", "Sekretaris Umum"], "A-II": ["Ketua Umum", "Sekretaris"], "A-III": ["Ketua Umum", "Bendahara Umum"], "A-IV": ["Ketua Umum", "Bendahara"],
  "B-I": ["Wakil Ketua Umum/Ketua", "Sekretaris Umum"], "B-II": ["Wakil Ketua Umum/Ketua", "Sekretaris"], "B-III": ["Wakil Ketua Umum/Ketua", "Bendahara Umum"], "B-IV": ["Wakil Ketua Umum/Ketua", "Bendahara"],
};

/* ---------- util murni (diuji terpisah) ---------- */
export function roman(n) {
  n = Math.floor(Number(n));
  if (!(n > 0 && n < 4000)) return "";
  const t = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let s = ""; for (const [v, r] of t) while (n >= v) { s += r; n -= v; } return s;
}
const pad = (n) => String(n).padStart(2, "0");
const isoDate = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const todayLocal = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
// Akhir masa bakti = mulai + N tahun - 1 hari. Contoh: 2022-10-22 + 5 th -> 2027-10-21.
export function selesaiOf(mulai, tingkat) {
  const [y, m, d] = String(mulai).split("-").map(Number);
  if (!y || !m || !d) return "";
  const e = new Date(Date.UTC(y + (MASA[tingkat] || 5), m - 1, d)); e.setUTCDate(e.getUTCDate() - 1); return isoDate(e);
}
export function masaInfo(o, today = todayLocal()) {
  if (!o?.periode || !o?.periode_mulai) return { st: "belum", label: "Belum diisi", cls: "" };
  const sel = o.periode_selesai || selesaiOf(o.periode_mulai, o.tingkat);
  const days = Math.round((Date.parse(sel) - Date.parse(today)) / 86400000);
  if (days < 0) return { st: "berakhir", label: "Berakhir", cls: "bad", days, selesai: sel };
  if (days <= 90) return { st: "segera", label: `Berakhir ${days} hari lagi`, cls: "warn", days, selesai: sel };
  return { st: "aktif", label: "Aktif", cls: "ok", days, selesai: sel };
}
export function buildNomor(n, org, jenis, ttd, tanggal) {
  const [y, m] = String(tanggal).split("-").map(Number);
  return `${String(n).padStart(4, "0")}/${PFX[org.tingkat]}-${roman(org.periode)}/${org.kode}/${jenis}/${ttd}/${roman(m)}/${y}`;
}
export const slugOf = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "").slice(0, 30);

/* ---------- pemasangan ke CMS ---------- */
export function registerUnitSurat(c) {
  const { S, $, esc, VIEWS, ACT, MENUS, NV, fld, sel, btn, tbl, modal, toast, fail, run, val, closeDlg, orgName, myTng, render, LV, makePdfPages, jpegBytes, saveBlob, loadImg, GROUPS } = c;
  if (!MENUS.some((m) => m[0] === "unit")) {
    const i = MENUS.findIndex((m) => m[0] === "sk");
    MENUS.splice(i + 1, 0, ["unit", "Unit bawahan"], ["surat", "Surat"]);
  }
  const og = GROUPS?.find((g) => g.id === "org");
  if (og && !og.items.some((i) => i[0] === "unit")) og.items.push(["unit", "Unit bawahan"], ["surat", "Surat"]);
  if (NV) { NV.unit = ["Unit Bawahan", "m-org"]; NV.surat = ["Surat", "m-org"]; }

  const fmtTgl = (iso, o = { day: "numeric", month: "short", year: "numeric" }) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("id-ID", o) : "–");
  const me = () => S.orgs[S.me.org_id] || {};
  const isTopRole = () => ["super_admin", "admin_pusat"].includes(S.me.role);
  const taf = (l, id, v = "", ph = "") => `<label for="${id}">${l}</label><textarea id="${id}" placeholder="${esc(ph)}">${esc(v)}</textarea>`;

  /* ===== 1 & 3. UNIT BAWAHAN + MASA BAKTI ===== */
  const masaPill = (o) => { const m = masaInfo(o); return `<span class="pill ${m.cls}">${esc(m.label)}</span>`; };
  const masaText = (o) => { const m = masaInfo(o); return m.st === "belum" ? "Belum diisi" : `Periode ${roman(o.periode)} · ${fmtTgl(o.periode_mulai)} – ${fmtTgl(m.selesai)}`; };

  function unitView() {
    const types = CHILD_TNG[myTng()] || [];
    if (!types.length || LV[S.me.role] > 3) { $("#view").innerHTML = '<p class="empty card">Tingkat Anda tidak memiliki unit di bawahnya yang dapat dikelola di sini.</p>'; return; }
    const o = me(), kids = Object.entries(S.orgs).filter(([, x]) => x.parent_id === S.me.org_id).map(([id, x]) => ({ id, ...x }));
    const sec = (t) => {
      const rows = kids.filter((k) => k.tingkat === t).sort((a, b) => a.nama_unit.localeCompare(b.nama_unit));
      return `<div class="sec">${NAMA[t]} <span class="mini">(${rows.length})</span></div>
      <div class="bar">${btn("unit-add", t, `Tambah ${NAMA[t]}`, "pri")}</div>` +
      tbl(["Nama", "Kode", "Masa bakti", "Status", "Alamat web", ""], rows.map((k) => `<tr><td>${esc(k.nama_unit)}</td><td>${esc(k.kode || "–")}</td><td>${esc(masaText(k))}</td><td>${masaPill(k)}</td><td>${k.url_path != null ? "/" + esc(k.url_path) : "–"}</td>
        <td><div class="act">${btn("unit-edit", k.id, "Edit")}${btn("unit-del", k.id, "Hapus", "bad")}</div></td></tr>`).join(""), `Belum ada ${NAMA[t]}.`);
    };
    $("#view").innerHTML = `<p class="mute">Kelola unit satu tingkat di bawah ${esc(o.nama_unit)}: nama, kode, dan masa bakti kepengurusan. Setelah unit dibuat, tambahkan pengurusnya lewat menu Anggota (pilih unit tersebut dan jabatannya).</p>
    <div class="card"><b>${esc(o.nama_unit)}</b> <span class="mini">· kode ${esc(o.kode || "belum diisi")}</span>
      <p class="mute" style="margin:6px 0">Masa bakti unit Anda (${MASA[o.tingkat]} tahun): ${esc(masaText(o))} ${masaPill(o)}</p>
      ${isTopRole() ? btn("unit-self", "", "Atur kode &amp; masa bakti") : '<span class="mini">Kode dan masa bakti unit Anda diatur oleh pimpinan di atas.</span>'}</div>` + types.map(sec).join("");
  }

  const hint = (t, periode, mulai) => {
    const s = mulai ? selesaiOf(mulai, t) : "";
    return s ? `Masa bakti ${MASA[t]} tahun: ${fmtTgl(mulai)} s.d. ${fmtTgl(s)}${periode ? ` (periode ${roman(periode)})` : ""}.` : `Masa bakti ${MASA[t]} tahun. Isi tanggal mulai untuk menghitung tanggal berakhir.`;
  };
  function unitForm({ type, id, self }) {
    const o = id ? S.orgs[id] : self ? me() : null, t = o ? o.tingkat : type;
    const nm = o && !self ? String(o.nama_unit).replace(new RegExp("^" + NAMA[t] + "\\s*", "i"), "") : "";
    const title = self ? "Kode & masa bakti unit Anda" : id ? `Edit ${NAMA[t]}` : `Tambah ${NAMA[t]}`;
    modal(title, (self ? "" : fld(`Nama ${NAMA_PENDEK[t]} (tanpa kata "Pimpinan")`, "u1", nm) + `<p class="mini">Nama lengkap: ${NAMA[t]} + nama yang Anda isi.</p>`) +
      fld(({ pusat: "Kode pusat", wilayah: "Kode wilayah", cabang: "Kode cabang", pac: "Kode anak cabang", ranting: "Kode ranting", rayon: "Kode rayon" })[t], "u2", o?.kode || "") +
      fld("Periode ke- (angka, mis. 4 = IV)", "u3", o?.periode || "", "number") + fld("Tanggal mulai masa bakti", "u4", o?.periode_mulai || "", "date") + `<p class="mini" id="u5">${esc(hint(t, o?.periode, o?.periode_mulai))}</p>`,
    async () => {
      const nama = self ? "" : val("u1"), kode = val("u2").toUpperCase(), periode = Math.floor(Number(val("u3"))), mulai = val("u4");
      if (!self && nama.length < 3) { toast("Nama minimal 3 karakter."); return false; }
      if (!/^[A-Z0-9][A-Z0-9._-]{0,24}$/.test(kode)) { toast("Kode hanya huruf/angka/tanda hubung (maks. 25 karakter)."); return false; }
      if (!(periode >= 1 && periode <= 99)) { toast("Periode harus angka 1–99."); return false; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(mulai)) { toast("Isi tanggal mulai masa bakti."); return false; }
      const selfId = id || (self ? S.me.org_id : "");
      if (Object.entries(S.orgs).some(([k, x]) => k !== selfId && String(x.kode || "").toUpperCase() === kode)) { toast(`Kode ${kode} sudah dipakai unit lain.`); return false; }
      const masa = { kode, periode, periode_mulai: mulai, periode_selesai: selesaiOf(mulai, t) };
      if (self || id) {
        const data = { ...(self ? {} : { nama_unit: `${NAMA[t]} ${nama}` }), ...masa, updated_at: serverTimestamp() };
        if (!self && Object.entries(S.orgs).some(([k, x]) => k !== id && x.parent_id === o.parent_id && x.nama_unit.toLowerCase() === data.nama_unit.toLowerCase())) { toast("Nama itu sudah dipakai unit lain."); return false; }
        await updateDoc(doc(db, "organizations", selfId), data); Object.assign(S.orgs[selfId], { ...data, updated_at: null }); toast("Unit diperbarui."); render(); return;
      }
      const full = `${NAMA[t]} ${nama}`, parent = me();
      if (Object.values(S.orgs).some((x) => x.parent_id === S.me.org_id && x.nama_unit.toLowerCase() === full.toLowerCase())) { toast("Nama itu sudah dipakai unit lain."); return false; }
      const slugBase = slugOf(nama); if (!slugBase) { toast("Nama harus memuat huruf atau angka."); return false; }
      const used = (f, v) => Object.values(S.orgs).some((x) => x[f] === v);
      let slug = slugBase, n = 2, nid = `${ID_PFX[t]}-${slug.toUpperCase()}`, url = parent.url_path ? `${parent.url_path}/${slug}` : slug;
      while (S.orgs[nid] || used("url_path", url)) { slug = slugBase + n++; nid = `${ID_PFX[t]}-${slug.toUpperCase()}`; url = parent.url_path ? `${parent.url_path}/${slug}` : slug; }
      const data = { nama_unit: full, tingkat: t, parent_id: S.me.org_id, hierarki_path: [...parent.hierarki_path, nid], slug, url_path: url, ...masa, created_by: S.me.uid, created_at: serverTimestamp(), updated_at: serverTimestamp() };
      await setDoc(doc(db, "organizations", nid), data); S.orgs[nid] = { ...data, created_at: null, updated_at: null };
      toast(`${full} dibuat. Tambahkan pengurusnya lewat menu Anggota.`); render();
    }, "Simpan", () => { const u = () => { $("#u5").textContent = hint(t, Number(val("u3")), val("u4")); }; $("#u3").oninput = u; $("#u4").oninput = u; });
  }
  async function unitDel(id) {
    const o = S.orgs[id]; if (!o) return;
    if (Object.values(S.orgs).some((x) => x.parent_id === id)) return toast("Tidak dapat dihapus: unit ini masih memiliki unit di bawahnya.");
    try {
      const s = await getDocs(query(collection(db, "users"), where("org_id", "==", id), limit(1)));
      if (!s.empty) return toast("Tidak dapat dihapus: masih ada anggota/pengurus di unit ini. Pindahkan atau nonaktifkan dahulu.");
      if (!confirm(`Hapus ${o.nama_unit}? Tindakan ini tidak dapat dibatalkan.`)) return;
      await deleteDoc(doc(db, "organizations", id)); delete S.orgs[id]; toast("Unit dihapus."); render();
    } catch (e) { fail(e); }
  }

  /* ===== 2. SURAT ===== */
  const ensureSurat = () => {
    if (S._suratFor === S.me.uid) return;
    S._suratFor = S.me.uid; S.surat = S.surat || [];
    const un = onSnapshot(query(collection(db, "surat"), where("org_id", "==", S.me.org_id)), (s) => {
      S.surat = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.nomor_urut || 0) - (a.nomor_urut || 0)); if (S.v === "surat") render();
    }, (e) => toast("Gagal memuat surat: " + e.code));
    S.unsubs.push(() => { un(); S._suratFor = ""; });
  };
  const readiness = () => { const o = me(); return !o.kode ? "Kode unit belum diisi" : !o.periode || !o.periode_mulai ? "Periode kepengurusan belum diisi" : ""; };

  function suratView() {
    ensureSurat();
    const o = me(), rd = readiness(), list = S.surat || [], next = Math.max(0, ...list.map((x) => x.nomor_urut || 0)) + 1, m = masaInfo(o);
    $("#view").innerHTML = `<p class="mute">Surat undangan resmi unit Anda. Nomor dibuat otomatis: <b>urut/tingkat-periode/kode/jenis/tanda tangan/bulan/tahun</b>. Nomor urut berjalan per unit.</p>` +
      (rd ? `<div class="card"><b>Belum bisa membuat surat</b><p class="mute" style="margin:6px 0 0">${esc(rd)}. ${isTopRole() ? "Atur di menu Unit bawahan → Atur kode &amp; masa bakti." : "Minta pimpinan di atas mengisinya di menu Unit bawahan."}</p></div>`
        : `<div class="card"><span class="mini">Nomor berikutnya</span><br><b>${esc(buildNomor(next, o, "A-2", "A-I", todayLocal()))}</b>
           <p class="mute" style="margin:6px 0 0">Masa bakti: ${esc(masaText(o))} ${masaPill(o)}${m.st === "berakhir" ? '<br><span style="color:var(--bad)">Masa bakti sudah berakhir; perbarui periode sebelum membuat surat baru.</span>' : ""}</p></div>
           <div class="bar">${btn("surat-add", "", "Buat surat", "pri")}</div>`) +
      tbl(["Nomor", "Perihal", "Jenis", "Tanggal", "Status", ""], list.map((x) => `<tr><td>${esc(x.nomor)}</td><td>${esc(x.perihal)}<br><span class="mini">Kepada: ${esc(x.kepada)}</span></td><td>${esc(x.jenis_kode)} · ${esc(x.sub_jenis)}</td><td>${esc(fmtTgl(x.tanggal))}</td>
        <td><span class="pill ${x.status === "dibatalkan" ? "bad" : "ok"}">${x.status === "dibatalkan" ? "Dibatalkan" : "Terbit"}</span></td>
        <td><div class="act">${btn("surat-pdf", x.id, "Unduh PDF")}${x.status === "dibatalkan" ? "" : btn("surat-edit", x.id, "Edit") + btn("surat-batal", x.id, "Batalkan", "bad")}</div></td></tr>`).join(""), "Belum ada surat.");
  }

  function suratForm(id) {
    const x = id ? S.surat.find((r) => r.id === id) : null, o = me(), kota0 = x?.kota || localStorage.getItem("pn_surat_kota") || "";
    if (!x) { const rd = readiness(); if (rd) return toast(rd + ". Lengkapi dulu di menu Unit bawahan."); if (masaInfo(o).st === "berakhir" && !confirm("Masa bakti unit Anda sudah berakhir. Tetap buat surat?")) return; }
    const lock = x ? "disabled" : "", j0 = x?.jenis_kode || "A-2", t0 = x?.ttd_kode || "A-I";
    const names = (code) => [o.ketua_nama || "", /Sekretaris/.test(TTD[code][1]) ? o.sekretaris_nama || "" : ""];
    const kg = x?.kegiatan || {};
    modal(x ? `Edit surat ${esc(x.nomor)}` : "Buat surat undangan",
      `<label for="s1">Jenis surat</label><select id="s1" ${lock}>${Object.entries(JENIS).map(([k, v]) => `<option value="${k}" ${k === j0 ? "selected" : ""}>${k} · ${v.nama}</option>`).join("")}</select>` +
      `<label for="s2">Sub-jenis</label><select id="s2" ${lock}></select>` +
      `<label for="s3">Penandatangan (kode)</label><select id="s3" ${lock}>${Object.entries(TTD).map(([k, v]) => `<option value="${k}" ${k === t0 ? "selected" : ""}>${k} · ${v[0]} + ${v[1]}</option>`).join("")}</select>` +
      fld(`<span id="s4l">${TTD[t0][0]}</span> (nama)`, "s4", x?.ttd1_nama ?? names(t0)[0]) + fld(`<span id="s5l">${TTD[t0][1]}</span> (nama)`, "s5", x?.ttd2_nama ?? names(t0)[1]) +
      `<label for="s6">Tanggal surat</label><input id="s6" type="date" value="${esc(x?.tanggal || todayLocal())}" ${lock}>` + (x ? '<p class="mini">Jenis, penandatangan, dan tanggal tidak bisa diubah karena membentuk nomor surat.</p>' : "") +
      fld("Dibuat di (kota)", "s7", kota0) + fld("Perihal", "s8", x?.perihal || "", "text") + fld("Lampiran", "s9", x?.lampiran || "-") + fld("Kepada Yth.", "s10", x?.kepada || "") +
      `<div class="sec">Kegiatan</div>` + fld("Nama kegiatan", "s11", kg.nama || "") + fld("Hari/tanggal kegiatan", "s12", kg.tanggal || "", "date") + fld("Waktu", "s13", kg.waktu || "", "text") + fld("Tempat", "s14", kg.tempat || "") +
      taf("Keterangan tambahan (opsional)", "s15", kg.keterangan || "") + taf("Tembusan (satu per baris, opsional)", "s16", (x?.tembusan || []).join("\n")),
    async () => {
      const g = (k) => val(k), jenis = x?.jenis_kode || g("s1"), sub = x?.sub_jenis || g("s2"), ttd = x?.ttd_kode || g("s3"), tgl = x?.tanggal || g("s6");
      const data = { jenis_kode: jenis, jenis_nama: JENIS[jenis].nama, sub_jenis: sub, ttd_kode: ttd, ttd1_jabatan: TTD[ttd][0], ttd1_nama: g("s4"), ttd2_jabatan: TTD[ttd][1], ttd2_nama: g("s5"), tanggal: tgl, kota: g("s7"), perihal: g("s8"), lampiran: g("s9") || "-", kepada: g("s10"),
        kegiatan: { nama: g("s11"), tanggal: g("s12"), waktu: g("s13"), tempat: g("s14"), keterangan: $("#s15").value.trim() }, tembusan: $("#s16").value.split("\n").map((s) => s.trim()).filter(Boolean) };
      if (!data.ttd1_nama || !data.ttd2_nama) { toast("Isi nama kedua penandatangan."); return false; }
      if (!tgl || !data.kota || !data.kepada || !data.kegiatan.nama || !data.kegiatan.tanggal || !data.kegiatan.tempat) { toast("Lengkapi tanggal surat, kota, tujuan, serta nama, tanggal, dan tempat kegiatan."); return false; }
      if (!data.perihal) data.perihal = `Undangan ${data.kegiatan.nama}`;
      localStorage.setItem("pn_surat_kota", data.kota);
      if (x) { await updateDoc(doc(db, "surat", x.id), { ...data, updated_at: serverTimestamp() }); toast("Surat diperbarui."); return; }
      const org = S.me.org_id, cref = doc(db, "counters_surat", org), sref = doc(collection(db, "surat"));
      let nomor = "";
      await runTransaction(db, async (tx) => {
        const cs = await tx.get(cref), n = (cs.exists() ? cs.data().n || 0 : 0) + 1; nomor = buildNomor(n, o, jenis, ttd, tgl);
        tx.set(cref, { n, org_id: org, updated_at: serverTimestamp() });
        tx.set(sref, { ...data, nomor, nomor_urut: n, org_id: org, org_nama: o.nama_unit, tingkat: o.tingkat, hierarki_path: o.hierarki_path, status: "terbit", created_by: S.me.uid, created_by_nama: S.me.nama, created_at: serverTimestamp() });
      });
      toast(`Surat ${nomor} dibuat.`);
    }, x ? "Simpan" : "Terbitkan surat", () => {
      const subs = () => { $("#s2").innerHTML = JENIS[$("#s1").value].sub.map((s) => `<option ${s === x?.sub_jenis ? "selected" : ""}>${s}</option>`).join(""); };
      subs(); $("#s1").onchange = subs;
      $("#s3").onchange = () => { const c = $("#s3").value; $("#s4l").textContent = TTD[c][0]; $("#s5l").textContent = TTD[c][1]; if (!x) { const n = names(c); $("#s4").value = n[0]; $("#s5").value = n[1]; } };
    });
  }

  async function suratPdf(id) {
    const x = S.surat.find((r) => r.id === id); if (!x) return;
    try {
      const pages = await renderSurat(x, S.orgs[x.org_id] || me(), S.sig || {});
      const pdf = makePdfPages(pages.map((p) => jpegBytes(p, 0.85)), pages[0].width, pages[0].height);
      await saveBlob(new Blob([pdf], { type: "application/pdf" }), `Surat-${x.nomor}`.replace(/[^\w.-]+/g, "_") + ".pdf");
    } catch (e) { fail(e); }
  }
  async function renderSurat(x, iss, sig) {
    const W = 1240, H = 1754, M = 140, LH = 40, FONT = '"Times New Roman", Times, serif', pages = [];
    let cv, g, y;
    const newPage = () => { cv = document.createElement("canvas"); cv.width = W; cv.height = H; g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.fillStyle = "#111"; y = M; pages.push(cv); };
    const need = (h) => { if (y + h > H - M) newPage(); };
    const font = (sz, b) => { g.font = `${b ? "700 " : ""}${sz}px ${FONT}`; };
    const center = (t, sz, b, gap = 6) => { need(sz * 1.5); font(sz, b); g.textAlign = "center"; g.fillText(t, W / 2, y + sz); y += sz * 1.25 + gap; };
    const wrap = (t, sz, b, maxW) => { font(sz, b); const out = []; for (const par of String(t).split("\n")) { let l = ""; for (const w of par.split(/\s+/)) { const tt = l ? l + " " + w : w; if (g.measureText(tt).width > maxW && l) { out.push(l); l = w; } else l = tt; } out.push(l); } return out; };
    const para = (t, gap = 14) => { wrap(t, 27, false, W - 2 * M).forEach((ln) => { need(LH); g.textAlign = "left"; font(27, false); g.fillText(ln, M, y + 27); y += LH; }); y += gap; };
    const row = (lab, v, off = 260) => { need(LH); g.textAlign = "left"; font(27, false); g.fillText(lab, M, y + 27); g.fillText(":", M + off - 30, y + 27); wrap(v, 27, false, W - M - (M + off)).forEach((ln, i) => { if (i) need(LH); g.fillText(ln, M + off, y + 27); y += LH; }); };
    newPage();
    const un = iss.nama_unit.toUpperCase(), kg = x.kegiatan || {};
    center("PAGAR NUSA", 40, true, 0); center(un, 34, true, 0);
    if (iss.alamat) center(iss.alamat, 22, false, 4);
    g.fillRect(M, y, W - 2 * M, 4); y += 30;
    g.textAlign = "right"; font(27, false); g.fillText(`${x.kota}, ${fmtTgl(x.tanggal, { day: "numeric", month: "long", year: "numeric" })}`, W - M, y + 27); y += LH + 10;
    row("Nomor", x.nomor); row("Lampiran", x.lampiran || "-"); row("Perihal", x.perihal); y += 24;
    para("Kepada Yth.", 0); font(27, true); need(LH); g.textAlign = "left"; wrap(x.kepada, 27, true, W - 2 * M).forEach((ln) => { g.fillText(ln, M, y + 27); y += LH; }); para("di tempat", 22);
    para("Assalamu’alaikum Wr. Wb.", 8); para("Dengan hormat,", 8);
    para(`Sehubungan dengan akan dilaksanakannya ${kg.nama}, ${iss.nama_unit} mengundang Bapak/Ibu/Saudara/i untuk hadir pada:`, 10);
    row("Hari/Tanggal", fmtTgl(kg.tanggal, { weekday: "long", day: "numeric", month: "long", year: "numeric" })); if (kg.waktu) row("Waktu", kg.waktu); row("Tempat", kg.tempat); row("Acara", kg.nama);
    if (kg.keterangan) row("Keterangan", kg.keterangan); y += 18;
    para("Demikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya, kami ucapkan terima kasih.", 10); para("Wassalamu’alaikum Wr. Wb.", 30);
    need(330); center(un, 27, true, 12);
    const c1 = W * 0.3, c2 = W * 0.7;
    font(27, true); g.textAlign = "center"; g.fillText(x.ttd1_jabatan, c1, y + 27); g.fillText(x.ttd2_jabatan, c2, y + 27); y += LH;
    const sy = y, sigs = [[/Ketua/.test(x.ttd1_jabatan) ? sig.ketua : "", c1], [/^Sekretaris/.test(x.ttd2_jabatan) ? sig.sekretaris : "", c2]];
    for (const [src, cx] of sigs) if (src) { try { const im = await loadImg(src), sc = Math.min(280 / im.naturalWidth, 130 / im.naturalHeight); g.drawImage(im, cx - (im.naturalWidth * sc) / 2, sy, im.naturalWidth * sc, im.naturalHeight * sc); } catch { /* tanda tangan tidak terbaca */ } }
    y = sy + 150; font(27, true); g.textAlign = "center";
    for (const [nm, cx] of [[x.ttd1_nama, c1], [x.ttd2_nama, c2]]) { g.fillText(nm, cx, y + 27); const w = g.measureText(nm).width; g.fillRect(cx - w / 2, y + 33, w, 2); }
    y += 56;
    if (x.tembusan?.length) { need(34 * x.tembusan.length + 50); g.textAlign = "left"; font(24, true); g.fillText("Tembusan:", M, y + 24); y += LH; x.tembusan.forEach((t, i) => { font(24, false); g.fillText(`${i + 1}. ${t}`, M, y + 24); y += 34; }); }
    return pages;
  }

  VIEWS.unit = unitView; VIEWS.surat = suratView;
  Object.assign(ACT, {
    "unit-add": (t) => unitForm({ type: t }), "unit-edit": (id) => unitForm({ id }), "unit-self": () => unitForm({ self: true }), "unit-del": (id) => unitDel(id),
    "surat-add": () => suratForm(), "surat-edit": (id) => suratForm(id), "surat-pdf": (id) => suratPdf(id),
    "surat-batal": (id) => { const x = S.surat.find((r) => r.id === id); if (x && confirm(`Batalkan surat ${x.nomor}? Nomornya tetap tercatat dan tidak dipakai ulang.`)) run(updateDoc(doc(db, "surat", id), { status: "dibatalkan", updated_at: serverTimestamp() }).then(() => toast("Surat dibatalkan."))); },
  });
}
