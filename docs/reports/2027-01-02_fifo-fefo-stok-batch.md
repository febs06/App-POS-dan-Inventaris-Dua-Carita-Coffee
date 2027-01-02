# Laporan Implementasi — FIFO (Non-Food) & FEFO (Food) + Alert Expired (`2027-01-02`)

- **Tanggal:** 2027-01-02
- **Judul Tugas:** Menambahkan sistem tracking batch stok gabungan (**FIFO** untuk bahan non-food/kemasan, **FEFO** untuk bahan makanan/minuman) beserta automasi alert kedaluwarsa (`<= 7` hari) di Briefing Pagi Telegram `08.00 WIB` & command `/expired`.

## Perubahan yang Dilakukan
- [schema.prisma](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/prisma/schema.prisma) — tambah tabel baru **`StockBatch`** (`rawMaterialId`, `qtyInitial`, `qtyRemaining`, `unitCost`, `method` `"FIFO"|"FEFO"`, `receivedAt`, `expiryDate?`, `supplierName`, `notes`) + relasi `stockBatches` pada `RawMaterial`.
- [stock-batch.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/lib/stock-batch.ts) — helper inti:
  - `isFoodMaterial` / `getBatchMethod`: otomatis pilih **`FIFO`** untuk kategori/nama kemasan, packaging, perlengkapan, stiker, cup, botol, lid, sedotan, alat, tisu; selain itu **`FEFO`**.
  - `recordRestockBatch`: catat batch baru saat restock (simpan `expiryDate` khusus `FEFO`).
  - `consumeFromBatches`: potong batch sesuai urutan **`FEFO`** (`expiryDate ASC NULLS LAST, receivedAt ASC`) atau **`FIFO`** (`receivedAt ASC`). Aman untuk stok lama yang belum punya batch (graceful no-op).
  - `getExpiringBatches` / `getExpiryAlertText`: cari batch aktif (`qtyRemaining > 0`) dengan `expiryDate <= hari ini + 7 hari`.
- [mutate/route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/raw-materials/mutate/route.ts) — terima field opsional `expiryDate`, catat batch saat `restock`, potong batch saat `pemakaian`/`rusak`/`koreksi` negatif.
- [orders/route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/orders/route.ts) & [telegram-order-draft.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/lib/telegram-order-draft.ts) — potong batch otomatis saat order dibuat.
- [telegram-data.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/lib/telegram-data.ts) & [telegram-bot.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/lib/telegram-bot.ts) — otomatis sisipkan **Alert Expired FEFO (`<= 7 hari`)** di Briefing Pagi **`08.00 WIB`** (`/pagi`) + command manual **`/expired`**.

## Temuan / Catatan Data
- **0 perubahan atau penghapusan pada data stok lama.** Tabel `StockBatch` murni aditif & terpisah.
- Tahap opsional berikutnya: tambahkan input **`Tanggal Expired (opsional)`** di modal Restok `/stock` dan daftar batch per bahan agar tim bisa input tanggal kedaluwarsa langsung dari UI.

## Hasil Verifikasi
- `npx prisma db push` + `prisma generate`: dijalankan.
- `npx tsc --noEmit` + `npx next build`: dijalankan.
- Uji browser UI/UX: N/A (belum ada perubahan tampilan UI).

## Status Git / Deploy
- Siap commit & push ke `origin/main` (auto-deploy Vercel `sin1`).
