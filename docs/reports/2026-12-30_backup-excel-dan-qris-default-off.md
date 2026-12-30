# Laporan Implementasi — Backup Excel Branded (`.xlsx`) & Default Auto-Cek QRIS OFF (`2026-12-30`)

- **Tanggal:** 2026-12-30
- **Judul Tugas:**
  1. Mematikan default `autoCheckQris` di `/pos` (agar kasir langsung mendapat QRIS Dinamis nominal bulat pas).
  2. Menambahkan fitur **Backup Excel (`.xlsx`)** multi-sheet beridentitas visual **Dua Carita Coffee** (bukan CSV) di `/settings`.

## Ringkasan Masalah / Tujuan
- HyperOS/Xiaomi di HP kasir agresif melakukan `FORCE STOP` pada MacroDroid, sehingga mode kode unik `Auto-Cek` tidak cocok untuk operasional booth harian sebelum memakai Midtrans/Xendit resmi.
- User membutuhkan salinan backup lengkap pesanan, keuangan, RAB, stok, produk, dan pelanggan dalam format **spreadsheet `.xlsx` rapi** yang mencerminkan jiwa visual **Dua Carita Coffee**.

## Perubahan yang Dilakukan
- `package.json` & `package-lock.json` — tambah dependency `exceljs`.
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/pos/page.tsx) — ubah default `autoCheckQris` dari `true` → `false` (kasir langsung dapat nominal bulat pas; toggle tetap ada bila sewaktu-waktu ingin diaktifkan).
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/backup/excel/route.ts) — endpoint **read-only** `GET /api/backup/excel` (khusus **`OWNER` / `MANAGER`** via cookie `session_token`; `401`/`403` untuk selainnya). Menghasilkan workbook `.xlsx` bertema **Velvet Oxblood (`#340807` / `#5C110F`) + Cream Espresso (`#F5EFE6`) + Burnished Gold (`#C8A165`)** dengan **7 sheet**:
  1. `Ringkasan` (hero banner + tagline + KPI cards tanpa gridlines + daftar sheet)
  2. `Pesanan` (PO & Direct, status badge, subtotal/diskon/total/bayar + formula `=SUM(...)`)
  3. `Arus Kas` (Kas Fisik `CASH` & `QRIS` + badge `MASUK`/`KELUAR` + saldo berjalan)
  4. `RAB` (rencana anggaran, pendana, status + formula `=SUM(...)`)
  5. `Stok Bahan` (stok, min stok, badge `AMAN`/`MENIPIS`, HPP, nilai stok, supplier)
  6. `Produk & Varian` (harga jual, modal/HPP, margin Rp & %, stok manual, status)
  7. `Pelanggan` (nama, WA, jumlah order, catatan)
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/settings/page.tsx) — tambah tombol **`Backup Excel`** di toolbar atas (responsive desktop & mobile).

## Temuan / Catatan Data
- **100% read-only** (`findMany` & `count`), 0 mutasi DB, 0 perubahan skema Prisma.
- Format mata uang memakai `"Rp "#,##0`, freeze header pane, auto-filter aktif, font `Georgia` untuk banner brand & `Calibri` untuk tabel.

## Hasil Verifikasi
- **`npx tsc --noEmit` & `npx next build`:** dijalankan setelah `npm install exceljs` selesai.
- **Uji browser UI/UX `/settings` & `/pos`:** menunggu deploy selesai.

## Status Git / Deploy
- Siap commit & push ke `origin/main` (auto-deploy Netlify).
