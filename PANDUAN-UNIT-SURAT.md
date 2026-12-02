# Fitur Unit Bawahan, Surat, dan Masa Bakti

## Cara memasang (di folder proyek Anda)
```
unzip -o ~/Downloads/fitur-unit-surat.zip
python3 apply-unit-surat.py
npm run build
firebase deploy --only firestore:rules
git add -A && git commit -m "Unit bawahan, surat bernomor, masa bakti" && git pull --rebase origin main && git push origin main
```
`unzip` hanya menambah/menimpa 3 berkas milik fitur ini (`src/unit-surat.js`, `src/ui/native-art.js`, `apply-unit-surat.py`). Perubahan ke `src/cms.js` dan `firestore.rules` dilakukan skrip secara terarah, jadi perubahan lain Anda (mis. reset sandi) tidak tertimpa. Skrip aman dijalankan ulang.

**Aturan Firestore wajib di-deploy** (`firebase deploy --only firestore:rules`). Tanpa itu, tambah/ubah unit dan buat surat ditolak server.

## Hak akses
| Role | Mengelola (nama + kode) |
|---|---|
| Pimpinan Pusat (dan super admin) | Pimpinan Wilayah |
| Pimpinan Wilayah | Pimpinan Cabang |
| Pimpinan Cabang | Pimpinan Anak Cabang |
| Pimpinan Anak Cabang | Pimpinan Ranting dan Pimpinan Rayon |
| Ranting / Rayon | tidak ada unit di bawahnya |

Satu tingkat langsung di bawah saja. Unit tidak bisa dihapus bila masih punya unit di bawahnya atau anggota. Semua tingkatan (termasuk Ranting dan Rayon) dapat membuat surat.

## Alur untuk unit baru
1. Atasan membuat unit di **Unit bawahan** (nama, kode, periode ke-, tanggal mulai).
2. Tambahkan pengurusnya lewat **Anggota** (pilih unit baru dan jabatan admin-nya).
3. Pengurus unit itu bisa membuat **Surat**. Surat baru bisa dibuat setelah kode dan periode unit terisi.
4. Pimpinan Pusat mengisi kode dan periode untuk unit Pusat sendiri lewat "Atur kode & masa bakti".

Unit yang sudah ada sebelum fitur ini belum punya kode dan periode: atasannya perlu mengisi lewat tombol **Edit**.

## Nomor surat
`urut/TINGKAT-PERIODE/KODE/JENIS/TTD/BULAN/TAHUN`, contoh `0198/PAC-IV/P-10-22/A-2/A-I/V/2025`.

## Masa bakti
Pusat, Wilayah, Cabang, Anak Cabang: 5 tahun. Ranting dan Rayon: 2 tahun. Tanggal berakhir dihitung otomatis (mulai + N tahun - 1 hari). Status: Aktif, "Berakhir X hari lagi" (90 hari terakhir), Berakhir.

## Asumsi yang saya ambil (mohon dikoreksi bila berbeda)
- **Nomor urut berjalan terus per unit** (tidak kembali ke 0001 tiap tahun). Pembatalan surat tidak memakai ulang nomornya.
- **Singkatan tingkat:** PP, PW, PC, PAC, **PRT** (Ranting), **PRY** (Rayon). Dua yang terakhir saya tentukan sendiri; ubah di `PFX` pada `src/unit-surat.js` bila singkatan resmi berbeda.
- Kode wilayah di nomor surat = **kode unit penerbit** (mis. PAC memakai kode PAC-nya).
- Surat hanya terlihat oleh unit penerbitnya. Surat tidak dihapus, hanya dibatalkan.
- Masa bakti berakhir hanya **memberi peringatan**, tidak memblokir pembuatan surat.
- Daftar menu per role yang sudah Anda ubah manual di "Role & menu" perlu diaktifkan ulang untuk menu baru (Unit bawahan, Surat).
