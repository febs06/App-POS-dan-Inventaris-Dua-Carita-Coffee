# Laporan Perubahan — Fase 3 (Menu Pengaturan): Redesign Velvet Oxblood & Fix `/customers` + `/suppliers`

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Perbaiki bug API (`no-store`, `mode: "insensitive"`, `$transaction`, `Number.isFinite`, uppercase code, `P2025`/`P2002`/`P2003`, WA `8xxx`) dan redesign **Velvet Oxblood** (`list-row + Detail`, modal `#3f0e0b` sticky header/footer) pada `/customers` dan `/suppliers` (via `swarm`: `author` + `verifier` + QA browser desktop & mobile).

## Perubahan yang Dilakukan
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/customers/route.ts): `Cache-Control: no-store`, `mode: "insensitive"` pada pencarian `contains`, cek duplikat nomor telepon (`409`), `P2025` → `404`, `P2003`/`P2002` → `409`.
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/customers/page.tsx): `cache: "no-store"`, error `alert()`, normalisasi WA `8xxx` → `628xxx`, `formatDate`, sembunyikan ikon WA pada kontak tanpa nomor, redesign **Velvet Oxblood** `list-row + Detail` & modal `#3f0e0b` sticky.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/suppliers/route.ts): `Cache-Control: no-store`, validasi `Number.isFinite` & `>= 0`, normalisasi `code.trim().toUpperCase()` sebelum cek duplikat (`409`), `prisma.$transaction` untuk `create_item` & `update_price`, `P2025`/`P2002`/`P2003`.
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/suppliers/page.tsx): `cache: "no-store"`, error `alert()`, normalisasi WA `8xxx`, reset `supMaps`, hapus unused imports, redesign **Velvet Oxblood** 3 tab underline **1 baris** mobile (`Supplier`, `Katalog`, `Riwayat`) + `list-row + Detail` (0 `<table>` / 0 scroll horizontal mobile) + kedua modal `#3f0e0b` sticky.

## Hasil Verifikasi (QA Lengkap)
- **Swarm `verifier`:** **PASS** (hanya 4 file tersebut diubah, 0 mutasi DB).
- **`npx tsc --noEmit` & `npx next build` (40/40 halaman):** Lolos (exit code `0`).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`):**
  - `/customers`: Desktop `3.761,6px` → **`2.717,9px`**, Mobile `10.046,6px` → **`2.814,3px` (`-72%`)**; ikon WA hanya tampil pada **7** kontak bernomor (disembunyikan pada **33** kontak tanpa nomor); modal `#3f0e0b` sticky.
  - `/suppliers`: 3 underline tabs sejajar **1 baris** di mobile (`h=37.6px`, `w=117.6px`); **0 `<table>`**, **0 horizontal scroll** di ketiga tab (`Supplier` `822,6/962,5px`, `Katalog` `1.707,9/1.847,8px`, `Riwayat` `3.110,3/3.206,7px`); badge `Bahan Baku` 1 baris (`x=1082.8px` desktop); modal `#3f0e0b` sticky.
  - `0` horizontal overflow, `0` console/runtime error, `0` HTTP `>= 400`.

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**
