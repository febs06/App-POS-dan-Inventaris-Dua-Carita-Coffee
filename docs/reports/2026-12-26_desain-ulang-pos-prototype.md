# Laporan Desain Ulang POS — Velvet Oxblood Frosted & Canva `OUR MENU`

- **Tanggal:** 2026-12-26
- **Judul Tugas:** Desain Ulang Visual Halaman `/pos` dan `PosProductModal` ke Velvet Oxblood Frosted, Daftar Editorial Canva `OUR MENU`, dan CTA Putih Kontras Tinggi

## Ringkasan Masalah / Tujuan

Untuk menyatukan identitas visual kasir `/pos` dengan estetika Instagram & Landing Page Dua Carita Coffee, halaman `/pos` dan modal kustomisasi produk `PosProductModal` diselaraskan ke palet **Velvet Oxblood Frosted**: kanvas oxblood penuh dengan daftar menu editorial bergaris titik (*leader line*), panel struk & bar keranjang oxblood frosted translusen, serta modal produk oxblood ringkas dengan tombol aksi utama putih pekat (`#FFFFFF` / teks `#4C0908`). Seluruh logika bisnis, API, kalkulasi keranjang/voucher, validasi stok `maxStock`, QRIS Dinamis, dan alur checkout tetap 100% utuh.

## Perubahan yang Dilakukan

1. **[src/app/pos/page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/pos/page.tsx)** *(visual JSX only)*:
   - **Kanvas Velvet Oxblood Full-Bleed:** Wrapper luar menyatu penuh dengan `<main>` `AppLayout` (`min-h-[calc(100vh-56px)]`) dengan gradien radial velvet oxblood (`#5E1210` → `#340908` → `#210505`) dan teks `#FBF7F4`.
   - **Toolbar & Tab Kategori Gelap Translusen:** Dropdown event dengan `<option>` gelap terbaca, tautan `Pesanan Bazaar`, input pencarian translusen, serta tab kategori bergaris bawah putih (`border-b-2 border-[#FBF7F4]`).
   - **Daftar Editorial Canva `OUR MENU`:** Baris penuh dikelompokkan per kategori (`Coffee`, `Non Coffee`, `Add On` di akhir saat tab `Semua` aktif), thumbnail persegi tajam (`h-12 w-12 sm:h-14 sm:w-14`), nama produk penuh tanpa terpotong, garis titik editorial (`border-dotted border-white/30`), harga rata kanan `tabular-nums`, dan badge perhatian/keranjang inline (`Habis`, `N/M`, `Sisa N`, `Nx`).
   - **Panel Struk, Mobile Floating Bar, & Mobile Bottom Sheet (Oxblood Frosted):**
     - Mengganti permukaan kertas krem menjadi oxblood frosted translusen (`bg-[#1C0505]/75` desktop, `/85` mobile bar, `/95` mobile sheet, `backdrop-blur-md border-white/15 text-[#FBF7F4]`).
     - Pemisah `border-dashed border-white/15`, header `STRUK PESANAN`, kontrol qty & input catatan/diskon berlatar gelap translusen dengan teks putih terbaca.
     - Total harga putih tebal (`text-2xl font-bold text-white tabular-nums`) dan tombol CTA utama putih pekat (`bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold`) pada `Proses Bayar` & `Bayar / Lihat`.
   - **Checkout Modal:** Kelas eksplisit `text-[#1B1412] dark:text-[#F5EFE6]` pada backdrop agar tidak mewarisi warna terang kanvas oxblood.

2. **[src/components/PosProductModal.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/components/PosProductModal.tsx)** *(visual JSX only)*:
   - **Container Modal Deep Oxblood:** Latar `#240707` (`border-white/15`, `rounded-t-xl sm:rounded-xl`, `shadow-[0_30px_80px_rgba(0,0,0,0.6)]`).
   - **Header & Harga Putih Tajam:** Nama produk `#FBF7F4`, harga `#FFFFFF`, tag varian `bg-white/10 text-white/85 rounded-md`, dan tombol tutup `X` bulat.
   - **Selector Kemasan & Ukuran Ringkas:** Kemasan horizontal segmented (`py-2.5 px-3 rounded-lg`, aktif putih + teks `#4C0908`); kartu ukuran `rounded-lg p-3` dengan teks stok halus (`Sisa N` / `Habis` rose, menggantikan badge neon hijau).
   - **Qty Stepper, Quick Notes & Footer:** Stepper `bg-white/[0.06] border-white/15`, chip catatan `rounded-md` (aktif putih), textarea oxblood translusen, total putih tebal, `Batal` tenang, dan CTA solid putih `Tambah Pesanan`. Menghapus import `Check` yang tidak terpakai.

## Pembaruan Lanjutan — Pembersihan Panel `Struk` (2-Baris Ringkas)

- **[src/app/pos/page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/pos/page.tsx)** *(desktop panel & mobile sheet)*:
  - **Baris Item 2-Baris Ringkas:** Baris 1 menampilkan nama produk klik-untuk-edit + stepper qty inline (`h-6 w-6`) + subtotal rata kanan `tabular-nums`; Baris 2 menampilkan satu baris meta halus (`sizeLabel · notes · qty× harga`, catatan hanya saat ada, harga satuan hanya saat `qty > 1`, peringatan amber `Maks N` saat di batas stok) + tombol ikon Edit & Hapus. Menghapus kotak `<input placeholder="Catatan..." />` yang sebelumnya selalu terbuka di tiap baris.
  - **Ringkasan & Header Bebas Duplikasi:** Header diringkas menjadi `Struk` + badge jumlah + `Kosongkan`; tombol diskon menjadi `Diskon / Voucher` tanpa `+` ganda; baris `Subtotal` & `Diskon` hanya muncul saat `discountAmount > 0`; tombol CTA diringkas menjadi `Proses Bayar` tanpa mengulang nominal total.

## Hasil Verifikasi

- **`npx tsc --noEmit`**: Lulus (`exit code 0`, 0 TypeScript error).
- **`npx next build`**: Lulus (`exit code 0`, compile 1.33s, TypeScript 2.8s, 40/40 route berhasil dibangun tanpa error).
- **Integritas Logika**: Nol perubahan pada API fetch, kalkulasi keranjang/voucher, validasi `maxStock`, QRIS Dinamis, maupun handler checkout.

## Status Git / Deploy

- Perubahan tersimpan di workspace lokal (`c:\Users\febri\.gemini\antigravity-ide\scratch\booth-pos-po`), belum di-commit atau di-push ke `main`.


## Hasil Uji UI/UX Browser — Oxblood Frosted & `PosProductModal`
- **`PosProductModal` (`Aren Latte`):** permukaan `#240707`, harga putih bersih (`Rp 55.000` / `Rp 13.000`), segmented button `Botol`/`Cup` ramping dengan aktif putih `#FFFFFF`, teks `Sisa 1` / `Sisa 4` / `Sisa 6` halus (tanpa pill hijau `✓`), chip catatan `rounded-md`, textarea kontras jelas, tombol `Tambah Pesanan` putih solid. Switch `Botol` → `Cup` → `Botol` & tambah ke keranjang berjalan normal.
- **Panel Keranjang Oxblood Frosted (`1280x800`):** `#1C0505/75`, `border-dashed border-white/15`, total putih besar, tombol `Proses Bayar` putih solid, input voucher gelap dengan teks putih terbaca jelas. Keranjang dikosongkan (`Kosongkan`) tanpa submit.
- **Mobile (`390x844`):** baris terakhir (`Add On` → `Cup Rp 2.000`, bawah `y=680.2px`) bersih di atas bar keranjang mengambang (`y=697.9px`, jarak **`17.7px`**). **0 overflow**, **0 console/4xx/5xx error**.


## Hasil Uji UI/UX Browser — `Struk` 2 Baris Ringkas
- **`Aren Latte` (Botol 1.000 ML):** 2 baris bersih (`Aren Latte` + `[-] 1 [+]` + `Rp 55.000`, lalu `Botol 1.000 ML · Maks 1` + ikon Edit/Hapus).
- **`Caffe Latte` (Botol 1.000 ML, `Pisah Es`):** `· Pisah Es` tampil **1× saja** tanpa kotak input catatan terbuka.
- **`Diskon / Voucher`:** 1 ikon `+` saja, baris `Subtotal` tersembunyi saat tanpa diskon, tombol bertuliskan **`Proses Bayar`** bersih.
- **`Kosongkan`:** kembali ke `0` item tanpa submit. **0 overflow**, **0 console/4xx/5xx error**.
