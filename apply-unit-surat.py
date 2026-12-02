#!/usr/bin/env python3
"""Memasang fitur Unit Bawahan + Surat + Masa Bakti ke proyek Anda.
Jalankan dari folder proyek:  python3 apply-unit-surat.py
Aman dijalankan ulang (idempotent). Setiap perubahan diperiksa; bila ada bagian yang tidak ditemukan,
skrip berhenti memberi tahu bagian mana, dan tidak menulis berkas yang gagal."""
import re, sys, pathlib

root = pathlib.Path(".")
errors = []

def edit(path, fn):
    p = root / path
    if not p.exists():
        errors.append(f"{path}: berkas tidak ditemukan (jalankan dari folder proyek)"); return
    before = len(errors)
    s = p.read_text(encoding="utf-8"); n = fn(s)
    if n is None: return
    if len(errors) > before:
        print("GAGAL", path, "(tidak ditulis, tidak ada yang diubah)"); return
    p.write_text(n, encoding="utf-8"); print("OK  ", path)

def rep(s, old, new, label, count=1):
    if old not in s:
        errors.append(f"{label}: potongan kode tidak ditemukan"); return s
    return s.replace(old, new, count)

# ---------------- src/cms.js ----------------
def cms(s):
    if "registerUnitSurat" in s:
        print("SKIP src/cms.js (sudah terpasang)"); return None
    s = rep(s, 'import { auth, db, secondaryAuth } from "./firebase.js";',
            'import { auth, db, secondaryAuth } from "./firebase.js";\nimport { registerUnitSurat } from "./unit-surat.js";', "import")
    # menu bawaan ranting/rayon: tambah "surat" (semua tingkatan boleh membuat surat)
    s = rep(s, '"keuangan", "sk", "profil"] :', '"keuangan", "sk", "surat", "profil"] :', "defMenus")
    # menu native: Organisasi memuat Unit Bawahan & Surat
    s = rep(s, '["anggota", "ukt", "sk"].find((k) => ok.includes(k))', '["anggota", "ukt", "sk", "unit", "surat"].find((k) => ok.includes(k))', "render/need")
    s = rep(s, '["anggota", "ukt", "sk"].some((k) => ok.includes(k))', '["anggota", "ukt", "sk", "unit", "surat"].some((k) => ok.includes(k))', "homeNative")
    s = rep(s, 'ok.includes("sk") && tile("sk", "SK Kepengurusan", art.sk, skTodo()),',
            'ok.includes("sk") && tile("sk", "SK Kepengurusan", art.sk, skTodo()),\n    ok.includes("unit") && tile("unit", "Unit Bawahan", art.unit),\n    ok.includes("surat") && tile("surat", "Surat", art.surat),', "orgNative")
    s = s.rstrip("\n") + """

/* ---------- unit bawahan, surat, masa bakti ---------- */
registerUnitSurat({ S, $, esc, VIEWS, ACT, MENUS, NV: typeof NV !== "undefined" ? NV : null, fld, sel, btn, tbl, modal, toast, fail, run, val, closeDlg, orgName, myTng, render, LV, makePdfPages, jpegBytes, saveBlob, loadImg, GROUPS });
"""
    return s
edit("src/cms.js", cms)

# ---------------- firestore.rules ----------------
NEW_ORG = """    // ---------- Unit (publik dibaca untuk website) ----------
    // Tangga pengelolaan: Pusat -> Wilayah -> Cabang -> Anak Cabang -> Ranting/Rayon (satu tingkat langsung di bawah).
    function childTng(p, t) {
      return (p == 'pusat' && t == 'wilayah') || (p == 'wilayah' && t == 'cabang') || (p == 'cabang' && t == 'pac')
          || (p == 'pac' && (t == 'ranting' || t == 'rayon'));
    }
    function canManageUnits() { return isAdmin() && rlv(role()) <= 3; }
    function validUnit(d, id) {
      return d.parent_id == myOrg() && childTng(orgDoc(myOrg()).tingkat, d.tingkat)
        && d.hierarki_path.size() == orgPath(myOrg()).size() + 1
        && d.hierarki_path[orgPath(myOrg()).size()] == id
        && d.hierarki_path.hasAll(orgPath(myOrg()))
        && d.nama_unit is string && d.nama_unit.size() > 2 && d.nama_unit.size() <= 90
        && d.kode is string && d.kode.size() > 0 && d.kode.size() <= 25;
    }
    match /organizations/{id} {
      allow read: if true;
      allow create: if canManageUnits() && validUnit(request.resource.data, id);
      allow delete: if canManageUnits() && resource.data.parent_id == myOrg();
      allow update: if isAdmin() && (isTop()
        || (id == myOrg() && request.resource.data.diff(resource.data).affectedKeys()
              .hasOnly(['deskripsi','alamat','jadwal_latihan','ketua_nama','sekretaris_nama','kontak_wa','updated_at']))
        || (canManageUnits() && resource.data.parent_id == myOrg() && request.resource.data.diff(resource.data).affectedKeys()
              .hasOnly(['nama_unit','kode','periode','periode_mulai','periode_selesai','updated_at'])));
    }

    // ---------- Surat undangan resmi (per unit; tidak dapat dihapus, hanya dibatalkan) ----------
    match /surat/{id} {
      allow read: if isAdmin() && resource.data.org_id == myOrg();
      allow create: if isAdmin() && request.resource.data.org_id == myOrg()
        && request.resource.data.created_by == request.auth.uid
        && request.resource.data.hierarki_path == myPath();
      allow update: if isAdmin() && resource.data.org_id == myOrg() && request.resource.data.org_id == myOrg()
        && request.resource.data.nomor == resource.data.nomor && request.resource.data.nomor_urut == resource.data.nomor_urut;
      allow delete: if false;
    }
    match /counters_surat/{id} {
      allow read: if isAdmin() && id == myOrg();
      allow create: if isAdmin() && id == myOrg() && request.resource.data.n == 1;
      allow update: if isAdmin() && id == myOrg() && request.resource.data.n == resource.data.n + 1;
    }
"""
def rules(s):
    if "counters_surat" in s:
        print("SKIP firestore.rules (sudah terpasang)"); return None
    pat = re.compile(r"    // -+ Unit \(publik dibaca untuk website\) -+\n    match /organizations/\{id\} \{.*?\n    \}\n", re.S)
    if not pat.search(s):
        pathlib.Path("firestore.rules.unit-surat.txt").write_text(NEW_ORG, encoding="utf-8")
        errors.append("firestore.rules: blok 'match /organizations' berbeda dari bawaan. Ganti blok itu secara manual dengan isi berkas firestore.rules.unit-surat.txt"); return None
    return pat.sub(lambda m: NEW_ORG, s, count=1)
edit("firestore.rules", rules)

if errors:
    print("\nSEBAGIAN GAGAL:"); [print(" -", e) for e in errors]; sys.exit(1)
print("\nSelesai. Berikutnya: npm run build, lalu: firebase deploy --only firestore:rules")
