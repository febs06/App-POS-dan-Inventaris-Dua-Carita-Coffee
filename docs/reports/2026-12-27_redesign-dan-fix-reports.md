# Laporan Perubahan — Fase 2 (Menu Keuangan): Redesign Velvet Oxblood & Fix `/reports`

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Samakan perhitungan HPP & laba dengan `/analytics` (Priority 1–4), kecualikan order `VOID` dari pembayaran + masukkan `TRANSFER`, aktifkan filter tanggal & CSV `Blob`, tambah pagination 50 baris, dan redesign **Velvet Oxblood** (`list-row + Detail`) pada `/reports` (via `swarm`: `author` + `verifier` + QA browser desktop & mobile).

## Ringkasan Masalah / Tujuan
Menindaklanjuti audit [2026-12-27_audit-menu-keuangan.md](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/docs/reports/2026-12-27_audit-menu-keuangan.md): `totalHpp` masih memakai bug lama `Product.cost` & order tanpa item = `0`; `qrisTotal`/`cashTotal` ikut menghitung order `VOID` & melewatkan `TRANSFER`; `startDate`/`endDate` mati; `loadEvents()` double-fetch tiap ganti filter; tinggi halaman **`23.173px` desktop / `24.226px` mobile** (293 baris tanpa pagination); dan kolom `Aksi` (Struk) terpotong di desktop `1280px`.

## Perubahan yang Dilakukan
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/reports/page.tsx)
  - Pembayaran (`QRIS`, `Cash`, **`Transfer`**) dihitung ketat dari `activeOrders` (`!o.isVoided`) dengan pembagi `%` = `totalPaidSum || 1`.
  - HPP & laba disamakan dengan `/analytics` Priority 1–4 via `/api/products` (`variantId` → `productId + price` prioritas `Cup` → lump-sum / zero-item ke `estimatedRevenue`).
  - Input `startDate`/`endDate` (`[color-scheme:dark]`) disambungkan ke filter; `loadEvents()` & `loadProducts()` dipindah ke mount-only `useEffect`; tambah `cache: "no-store"`, error `alert()`, dan export **CSV `Blob`**.
  - Redesign **Velvet Oxblood** (CSS cetak `print:` tetap putih): slim 1-row toolbar (`CSV` + `Cetak`), hairline stat strip (`Total Omzet`, `Estimasi Laba`, `Transaksi`) + baris metode bayar, filter 1 baris desktop / grid 2×2 mobile, pagination **50** baris (`Tampilkan 50 lagi` + `Semua (293)`), **list per baris + `Detail`** (0 `rounded-full`).

## Temuan / Catatan Data
- **0 mutasi DB / 0 perubahan API.**
- **Rekonsiliasi dengan `/analytics`:**
  - `Total Omzet`: **`Rp 14.365.000`** (`100%` cocok).
  - `Estimasi Laba`: **`Rp 6.499.466`** (`45.2% *est.` — selisih pembulatan `Rp 1` vs `/analytics` `Rp 6.499.465`).
  - `QRIS`: `Rp 6.442.000 (172 trx • 45.0%)` | `Cash`: `Rp 7.815.000 (118 trx • 54.6%)` | `Transfer`: `Rp 63.000 (2 trx • 0.4%)` | `Diskon`: `Rp 240.000`.

## Hasil Verifikasi (QA Lengkap)
- **Swarm `verifier`:** **PASS** (hanya `src/app/reports/page.tsx` diubah, 0 mutasi DB).
- **`npx tsc --noEmit`:** Lolos (exit code `0`).
- **`npx next build`:** Lolos (exit code `0`, 40/40 static pages).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`) pada `http://localhost:3000/reports`:**
  - **Tinggi halaman turun drastis:** Desktop `23.173px` → **`3.575,0px` (`-84.6%`)**, Mobile `24.226px` → **`5.704,4px` (`-76.5%`)**.
  - Filter desktop: seluruh 7 kontrol sejajar **1 baris** (`y=148.39px`, `height=29.59px`).
  - Alignment desktop baris 1–5: `Detail` `x=1126.09px`, `Struk` `x=1203.60px` (utuh, **tidak terpotong**).
  - Expand/collapse `Detail` (`PO-261222-1706`) mulus & lengkap.
  - `0` horizontal overflow, `0` clipped text, `0` console/runtime error, `0` HTTP `>= 400`.

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**
