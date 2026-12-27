# Laporan Perbaikan: Stok Produk Jadi Otomatis per Varian

- **Tanggal:** 2026-12-26
- **Status:** Selesai di lokal (menunggu konfirmasi commit & push ke `main`)

## Ringkasan Masalah / Tujuan
Laporan dari Revan (via WhatsApp):
1. Meminta angka **Stok Produk Jadi** dihitung otomatis dari stok bahan baku & kemasan per ukuran/varian (`Botol 1.000 ML`, `Botol 250 ML`, `Cup Reguler`, dll.).
2. Sempat tidak bisa menginput order karena stok terbaca habis, padahal stok fisik bahan baku & kemasan dinilai aman.
3. Input manual stok produk jadi sebelumnya hanya bisa untuk seluruh ukuran (produk induk), belum bisa memilih per ukuran/varian.

## Akar Masalah & Temuan Data (Live DB)
- Validasi order (`POST /api/orders`, `/pos`, `/po`) **tidak** memblokir berdasarkan `Product.stock` / `ProductVariant.stock` manual, melainkan berdasarkan **`RawMaterial.stock` (`maxProducible`)**.
- Di database saat pengecekan, **`Air Demineral`** hanya tercatat **`593 ml`**, sehingga kapasitas otomatis semua menu turun:
  - `Botol 1.000 ML` → maksimal **1 botol**
  - `Botol 250 ML` → maksimal **4–5 botol**
  - `Cup Reguler` → maksimal **5–6 cup** *(khusus `Heavenly Matcha` dibatasi `Gula Pasir` 185 g → 7 cup)*
- `ProductVariant.stock` lama juga memiliki angka minus pada beberapa varian botol 250 ML (`Aren Latte -32`, `Hazelnut Latte -13`, `Caffe Latte -6`), tetapi angka tersebut tidak dipakai sebagai pemblokir selama resep bahan baku tersedia.

## Perubahan yang Dilakukan
1. **[src/app/api/stock/route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/stock/route.ts)**
   - `GET /api/stock`: Mengambil `variants` aktif beserta resep (`ingredients` -> `rawMaterial`), menghitung `maxProducible`, `isAvailableByIngredients`, dan `limitingIngredient` per varian secara otomatis.
   - Peringatan `lowStockProducts` diperbarui agar berbasis kesiapan bahan baku aktual (`!productAvailable || maxProducible <= 3`).
   - `POST /api/stock`: Mendukung parameter opsional `variantId` agar penyesuaian stok manual dapat memperbarui `ProductVariant.stock` per ukuran sekaligus tetap mencatat log.
2. **[src/app/stock/page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/stock/page.tsx)**
   - Tab **`Stok Produk Jadi`**: Menampilkan kapasitas produksi **otomatis dari bahan baku** per ukuran (`Botol 1.000 ML`, `Botol 250 ML`, `Cup Reguler`) dengan indikator warna (`Siap` / `Menipis` / `Habis`).
   - Menampilkan **bahan pembatas** (contoh: `Batas: Air Demineral (sisa 593 ml)`) di tiap kartu produk.
   - Modal **`Restock / Koreksi Stok Produk`**: Menambahkan dropdown **`Varian / Ukuran (Opsional)`** dan tombol **`Sesuaikan`** langsung di setiap kartu produk.

## Hasil Verifikasi
- `npx tsc --noEmit`: **Lolos (0 error)**
- `npm run build`: **Lolos (0 error, 39/39 route)**
- Uji UI/UX Browser (`http://localhost:3000/stock`, desktop `1280x800`):
  - Tab `Stok Produk Jadi (7)`: Baris kapasitas otomatis per varian (`Botol 1.000 ML`, `Botol 250 ML`, `Cup Reguler`) rapi dan terbaca jelas dengan warna indikator (`amber` / `emerald`).
  - Badge `Otomatis dari Bahan Baku` dan teks `Batas: <nama bahan>` tampil bersih tanpa terpotong/tumpang tindih.
  - Modal `Restock / Koreksi Stok Produk` (tombol `Sesuaikan`): Dropdown `Varian / Ukuran (Opsional)` tampil utuh dan memuat angka otomatis + manual tiap varian.
  - **0 overflow horizontal**, **0 console error**, **0 API 4xx/5xx error**.
  - Catatan minor: kartu `Cup` (1 varian) punya ruang kosong di atas/bawah baris tunggal karena mengikuti tinggi kartu 3-varian di sebelahnya.

## Tindak Lanjut
- Restock angka **`Air Demineral`** (dan `Gula Pasir` bila perlu) di tab **`Inventory Bahan Baku`** sesuai stok fisik aktual.
- Commit dan push perubahan ke `main` agar live di Netlify.
