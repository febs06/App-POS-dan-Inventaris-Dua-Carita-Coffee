# Laporan Perubahan — Perbaikan `/analytics` Berdasarkan Feedback Revan

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Perbaiki label bertumpuk Chart 3 (`Perbandingan Omzet Antar Event Bazaar`) di mobile, ubah label `Omzet Bersih` → `Omzet`, cegah wrapping `-Rp 240.000`, dan perjelas keterangan bahwa angka sudah dipotong diskon.

## Ringkasan Masalah / Tujuan
1. **Chart 3 mobile:** label sumbu-X 7 event mendatar saling bertumpuk di layar `390px`.
2. **Tab 2 (`Rincian Omzet Bulanan`):** Revan menanyakan apakah `Diskon -Rp 240.000` di November 2026 sudah mengurangi `Omzet Bersih Rp 2.904.000`, dan meminta label `Omzet Bersih` diganti menjadi `Omzet`.

## Temuan Matematika (November 2026 — Sudah Benar!)
- `subtotal` (sebelum diskon): **`Rp 3.144.000`**
- `Diskon`: **`-Rp 240.000`**
- `totalAmount` (`Omzet`): **`Rp 2.904.000`** (`3.144.000 - 240.000`)
- `Direct` (`Rp 434.000`) + `PO` (`Rp 2.470.000`) = **`Rp 2.904.000`** (*sudah net setelah diskon* — sebelumnya tidak ada keterangan sehingga tampak seperti diskon belum dikurangi).

## Perubahan yang Dilakukan
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/analytics/page.tsx)
  - Ubah Chart 3 (`Perbandingan Omzet Antar Event Bazaar`) menjadi **horizontal bar chart** (`layout="vertical"`, `YAxis width={116}`) sehingga 7 label event tidak pernah bertumpuk.
  - Ganti seluruh label **`Omzet Bersih`** → **`Omzet`** (legend grafik, subjudul, dan header tabel Tab 2).
  - Tambah keterangan: *"Nilai Direct, PO, dan Omzet sudah dipotong diskon."*
  - Tambah `whitespace-nowrap` pada sel numerik & header tabel Tab 2 sehingga `-Rp 240.000` tampil rapi **1 baris**.

## Hasil Verifikasi (QA Lengkap)
- **`npx tsc --noEmit` & `npx next build` (40/40 halaman):** Lolos (exit code `0`).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`) pada `http://localhost:3001/analytics`:**
  - Chart 3 tampil horizontal dengan **0 label bertumpuk** di desktop & mobile.
  - Legend & header tabel menampilkan **`Omzet`** (0 teks `Omzet Bersih`).
  - Catatan *"Nilai Direct, PO, dan Omzet sudah dipotong diskon."* tampil jelas.
  - November 2026: **`-Rp 240.000`** tampil **1 baris** (`h=43.46px`), **`Omzet`** `Rp 2.904.000`.
  - `0` horizontal overflow halaman, `0` console/runtime error, `0` HTTP `>= 400` (`49` request).

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**
