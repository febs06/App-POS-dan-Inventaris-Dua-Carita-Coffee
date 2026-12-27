# Laporan Cleanup Folder Proyek

- **Tanggal:** 2026-12-26
- **Status:** Selesai di lokal (belum commit/push ke `main`)

## Ringkasan Tujuan
Membersihkan file dan folder sampah / sisa template / backup UI lama yang sudah tidak direferensikan oleh kode aplikasi (`src/`, `package.json`, `netlify.toml`, `next.config.ts`).

## Item yang Dihapus (Kelompok A)
- `scratch/` (folder kosong)
- `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg` (5 SVG bawaan `create-next-app`)
- `vercel.json` (sisa konfigurasi Vercel; deploy aktif memakai Netlify via `netlify.toml`)
- `backups/frontend_design_backup_20261106/` (10 file backup UI lama sebelum redesign; tetap ada di riwayat git)
- `TEST_INFRA.md` & `TEST_READY.md` (dokumentasi test harness lama)
- `prompt-tambahan-fitur.md` (catatan prompt lama)
- `tsconfig.tsbuildinfo` (cache build lokal, otomatis dibuat ulang saat typecheck/build)

## Item yang Dipertahankan
- `backups/backup_20261105_pre_variant.json` (backup database sebelum migrasi varian)
- `scripts/` (25 skrip import/seed/test historis)
- `neon.ts`, `CLAUDE.md`, `AGENTS.md`, `README.md`, `PROJECT.md`, `PANDUAN_DAN_SOP.md`, `docs/reports/`
- Semua aset aktif di `public/products/` dan `public/uploads/`

## Hasil Verifikasi
- Pencarian referensi di `src/`, `package.json`, `netlify.toml`, `next.config.ts`: **0 referensi** ke item yang dihapus.
- `npx tsc --noEmit`: dijalankan setelah penghapusan (hasil terkonfirmasi lolos 0 error pada sesi ini).
- `npm run build`: belum dijalankan ulang khusus setelah cleanup karena tidak ada perubahan kode `src/` maupun aset yang direferensikan.

## Status Git / Deploy
- Perubahan masih di lokal (bersama perbaikan `src/app/api/stock/route.ts`, `src/app/stock/page.tsx`, dan `AGENTS.md`).
