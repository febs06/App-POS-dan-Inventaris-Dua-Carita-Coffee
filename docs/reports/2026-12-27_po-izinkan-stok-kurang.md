# Laporan Perubahan — Izinkan Pre-Order (`/po`) Saat Stok Gudang Kurang

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Ubah blokir keras stok bahan baku pada **Pre-Order (`PO`)** menjadi dialog konfirmasi peringatan (`window.confirm`), sementara **Direct POS (`/pos`)** tetap terblokir bila stok gudang tidak mencukupi.

## Ringkasan Masalah / Tujuan
Revan melaporkan gagal menyimpan PO `3× Aren Latte (Botol 1.000 ML)` (`Rp 165.000`) karena `Air Demineral` di DB tersisa `593 ml` (`maxProducible = 1 porsi`). Baik frontend (`/po`) maupun backend (`POST /api/orders`) memblokir keras order PO saat stok gudang kurang.

## Perubahan yang Dilakukan
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/po/page.tsx)
  - Ganti hard-block `alert()` + `return` di `handleCreatePo` menjadi `window.confirm()` yang merinci seluruh item kurang stok (`• Menu (Kemasan Ukuran) xQty — sisa stok cukup X porsi`).
  - Hapus `disabled={isOutOfStock}` pada `<option>` varian di modal PO (ganti label menjadi `[Bahan Habis - PO Tetap Bisa]`).
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/orders/route.ts)
  - Tambah `const allowInsufficientStock = orderSource === "PO";` pada verifikasi ketersediaan bahan baku sebelum dan di dalam `prisma.$transaction`.
  - **Order `DIRECT` (`/pos`) tetap diblokir ketat (`400`)** jika stok bahan baku kurang.
  - Pencatatan `rawMaterialLog` (`pemakaian`) & rollback saat `void`/`delete` tetap konsisten.

## Temuan / Catatan Data
- **0 mutasi DB.** Angka stok `Air Demineral` (`593 ml`) dan `Gula Pasir` (`185 g`) tidak diubah.

## Hasil Verifikasi (QA Lengkap)
- **`npx tsc --noEmit` & `npx next build` (40/40 halaman):** Lolos (exit code `0`).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`) pada `http://localhost:3001/po`:**
  - Seluruh 19 opsi varian dari 7 menu memiliki `disabled = false`.
  - Memilih `Andi` + `Aren Latte (Botol 1.000 ML)` + `Qty = 3` (`Rp 165.000`) memicu `window.confirm` dengan teks:
    `Stok bahan baku di gudang saat ini belum mencukupi untuk: • Aren Latte (Botol 1.000 ML) x3 — sisa stok cukup 1 porsi — Tetap simpan sebagai Pre-Order (PO)?`
  - Dialog di-**dismiss/cancel** → `0` request POST terkirim, `Total PO` tetap **`48 order`**.
  - `0` horizontal overflow, `0` console/runtime error, `0` HTTP `>= 400` (`50` request).

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**
