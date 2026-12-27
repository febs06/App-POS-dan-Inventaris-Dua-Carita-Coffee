# Laporan Perubahan — Fase 2: Redesign Velvet Oxblood & Perbaikan Bug `/stock`

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Perbaikan bug API/logika stok dan redesign seluruh 3 tab & 5 modal `/stock` ke standar **Velvet Oxblood** (`list-row + Detail`, modal `#3f0e0b` sticky header/footer) — via `swarm`: `author` + `verifier` + QA browser desktop & mobile.

## Ringkasan Masalah / Tujuan
Menindaklanjuti audit [2026-12-27_audit-stock-dan-products.md](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/docs/reports/2026-12-27_audit-stock-dan-products.md): `filterReason` tidak memicu fetch ulang, KPI & alert WA ikut terfilter pencarian, `allocate_event` tidak mengurangi `Product.stock`, duplikasi kategori `Dairy / Susu` vs `Dairy/Susu`, triple fetch saat mount, `priceDiff` campur *pack* vs *unit*, `CashRecord` tanpa tie-breaker, `opname` log saat `difference === 0`, tema lama `#191414`, tabel mobile overflow (`Tab 3` **`11.673px`**), dan modal Restock tanpa sticky header/footer.

## Perubahan yang Dilakukan
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/raw-materials/route.ts): KPI global (`totalCount`, `lowStockCount`, `totalInventoryValue`, `lowStockMaterials`) dihitung *sebelum* filter; normalisasi `Dairy/Susu` pada `POST`/`PUT`; `Cache-Control: no-store`.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/stock/route.ts): `allocate_event` atomik mengurangi `productVariant.stock` (jika ada) & `product.stock` di dalam `prisma.$transaction`; validasi `!Number.isFinite(qty) || qty === 0` (`400`) & tolak restock negatif; `isAvailableByIngredients = false` & `maxProducible = 0` saat bahan hilang / `amount <= 0`.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/raw-materials/mutate/route.ts): tie-breaker `orderBy: [{ date: "desc" }, { seqNo: "desc" }, { createdAt: "desc" }]` untuk saldo `CashRecord`; `unitPriceDiff` konsisten berbasis unit pada `SupplierPriceHistory`; `koreksi` mengizinkan `qty` negatif eksplisit.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/raw-materials/opname/route.ts): tulis `RawMaterialLog` hanya bila `difference !== 0` (catatan `StockOpname` tetap disimpan).
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/stock/page.tsx)
  - Auto-refresh `loadStock()` saat `filterReason` berubah; dedup initial mount + debounce search `250ms`; preload jumlah `Produk (N)`; canonical `Dairy/Susu`; guard `min="0"`; tampilkan dropdown Event saat `restockReason === "dibawa ke event"` + reset `restockVariantId`; helper tanggal lokal WIB (`getLocalDateString()`).
  - Redesign **Velvet Oxblood**: slim 1-row toolbar (`+ Bahan Baru` default *collapsed*), hairline stat strip (`Total Bahan`, `Stok Menipis`, `Nilai Inventory`), underline tabs (`Bahan`, `Opname`, `Produk`), daftar per baris frosted + tombol `Detail` di seluruh 3 tab (0 horizontal table scroll di mobile).
  - Seluruh 5 modal → **Oxblood `#3f0e0b`** dengan sticky `bg-black/20` header/footer, `DARK_OPTION_STYLE` pada semua `<option>`, `[color-scheme:dark]` pada input tanggal, toggle `Per Kemasan`/`Per Satuan` 1 baris, dan `0` `rounded-full`.

## Temuan / Catatan Data
- **0 mutasi DB.**
- KPI global terverifikasi stabil: `Total Bahan: 30`, `Stok Menipis: 3`, `Nilai Inventory: Rp 1.866.986`.

## Hasil Verifikasi (QA Lengkap)
- **Swarm `verifier`:** **PASS** (hanya 5 file tersebut diubah, 0 mutasi DB).
- **`npx tsc --noEmit`:** Lolos (exit code `0`).
- **`npx next build`:** Lolos (exit code `0`, 40/40 static pages).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`) pada `http://localhost:3000/stock`:**
  - **Tinggi halaman turun signifikan:**
    - Tab 1 (`Bahan`): Desktop `3.511px` → **`2.266px`**, Mobile `4.841px` → **`3.422px`** (0 horizontal scroll).
    - Tab 2 (`Opname`): Desktop `3.455px`, Mobile `1.044px`.
    - Tab 3 (`Produk`): Desktop `4.687px`, Mobile `11.673px` → **`7.118px` (`-39%`)** (0 horizontal scroll).
  - `Produk (7)` sudah ter-preload saat masih di Tab 1; KPI tetap `30` / `3` saat mengetik pencarian `"Gula"`.
  - Expand/collapse `Detail` (`Creamer` & `Aren Latte`) rapi (menampilkan HPP, harga terakhir, kemasan, vendor, kapasitas otomatis & limiting ingredient `Air Demineral 593 ml`).
  - Filter mutasi `filterReason` terverifikasi memanggil `GET /api/stock?reason=restock` (`200 OK`).
  - Modal `Restok: Air Demineral`: frame `#3f0e0b`, sticky header/footer (`Simpan Restok` terlihat di `y=711.6px` desktop), toggle `Per Kemasan`/`Per Satuan` **1 baris** (`32px`) di mobile.
  - `0` horizontal overflow, `0` teks terpotong, `0` console/runtime error, `0` HTTP `>= 400`.

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**

## Pembaruan Lanjutan — Deep Fix & Verifikasi Final `/stock`
Menindaklanjuti pemeriksaan mendalam kedua pada seluruh tab, 6 modal, dan 4 API `/stock`:
- [LowStockWhatsAppModal.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/components/LowStockWhatsAppModal.tsx): fix auto-fill WA supplier (`data.suppliers`), normalisasi `8xxx` → `628xxx`, cegah reset checklist saat modal terbuka, dan redesign penuh ke **Oxblood `#3f0e0b`** sticky header/footer (fix teks input `+62 812 8082 3100` yang sebelumnya dark-on-dark).
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/raw-materials/mutate/route.ts): tambah `where: { account: "CASH" }` pada `tx.cashRecord.findFirst` agar saldo `CASH` tidak pernah tercampur saldo `QRIS`/`TRANSFER`; `Cache-Control: no-store`, clamp `limit`, validasi `Invalid Date` & `packQty`/`packPrice`, reuse `formatRupiah`.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/raw-materials/route.ts): kembalikan `allMaterials` (unfiltered), `DELETE` tangkap `P2003` (`409`), `PUT` tangkap `P2025` (`404`), validasi `Number.isFinite` / `>= 0` (fix `minStock = 0` tidak jadi `10`), `"Dairy / Susu"` di `in` array, hapus `decodeURIComponent` raw.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/raw-materials/opname/route.ts): `Number.isFinite`, `Invalid Date`, clamp `limit`, `Cache-Control: no-store`.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/stock/route.ts): `Cache-Control: no-store`, validasi >= 1 alokasi positif (`400`), floor `Math.max(0, ...)` anti-minus pada stok lama/baru, `P2025` (`404`).
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/stock/page.tsx): dropdown Tab 2 (`Opname`) pakai `allMaterials` (tidak ikut terfilter Tab 1), opsi kategori legacy dinamis (`Sweatener/Gula (Lama)` untuk `Gula Aren`), samakan opsi `Satuan`, lebar kolom tetap di seluruh tabel/list Tab 1/2/3, reset `restockEventId`, `min="1"` restock, `max={Math.max(0, p.stock)}` alokasi event.
- **Catatan data DB (tidak diubah):** `Gula Aren` tercatat kategori `"Sweatener/Gula"` (typo lama), dan varian `Botol 250 ML` `Aren Latte` tercatat `Manual: -32`.
- **Hasil Verifikasi Final:**
  - `swarm`: `verifier` **PASS** (hanya 6 file diubah, 0 mutasi DB).
  - `npx tsc --noEmit` & `npx next build` (40/40 halaman): lolos (exit code `0`).
  - QA Browser Desktop (`1280x800`) & Mobile (`390x844`):
    - `WA Menipis`: `#3f0e0b` sticky, input teks putih jelas, filter vendor bekerja (`Camille Printshop (1)` → `1 / 1`).
    - Cari `"Gula"` di Tab 1 → Tab 2 `Opname` tetap menampilkan **30 bahan**.
    - `Edit` `Gula Aren` menampilkan `Sweatener/Gula (Lama)`.
    - **Alignment `x` desktop 100% identik antar baris:** Tab 1 (`right=963.35`, `x=979.35`, `x=1073.35`, `x=1150.86`), Tab 2 (`x=981.60`, `x=1137.60`), Tab 3 Produk (`x=945.14`, `x=1073.14`, `x=1150.65`), Tab 3 Mutasi (`x=1035.60`, `right=1229.60`).
    - `0` horizontal overflow, `0` console/runtime error, `0` HTTP `>= 400`.
