# Laporan Audit Menyeluruh — `/stock` & `/products` (`2026-12-27`)

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Audit menyeluruh (read-only) kode, API, logika data, dan UI/UX browser desktop (`1280x800`) & mobile (`390x844`) pada `/stock` dan `/products` (via `swarm`: `author` + `verifier` + browser QA).

## Ringkasan Masalah / Tujuan
Memeriksa bug fungsional, potensi ketidaksesuaian data/HPP/stok, dan gap UI/UX dibanding standar **Velvet Oxblood** (`/pos`, `/bazaar-orders`, `/po`) sebelum merencanakan perbaikan.

## Perubahan yang Dilakukan
- **Tidak ada** (audit read-only; 0 file kode diubah, 0 mutasi DB).

## Temuan / Catatan Data

### A. `/stock` (`src/app/stock/page.tsx`, `src/app/api/stock/route.ts`, `src/app/api/raw-materials/*`)

**Bug Critical:**
1. **Dropdown `filterReason` tidak pernah refresh data:** `stock/page.tsx:142,256,1629-1630` — tidak ada `useEffect` yang memanggil `loadStock()` saat filter berubah.
2. **KPI & alert WA ikut terfilter:** `api/raw-materials/route.ts:67-84` — `totalCount`, `lowStockCount`, dan `totalInventoryValue` dihitung *setelah* filter `search`/`category`, sehingga mengetik pencarian mengubah angka KPI & daftar alert WA.
3. **`allocate_event` tidak mengurangi `Product.stock`:** `api/stock/route.ts:163-179` — mencatat `StockLog` negatif (`"dibawa ke event"`), tetapi tidak meng-update `product.stock` / `variant.stock`.
4. **Duplikasi kategori `Dairy / Susu` vs `Dairy/Susu`:** `stock/page.tsx:866,1076,2467-2468` vs `api/raw-materials/route.ts:46-47` — modal Edit menampilkan dua opsi duplikat.

**Bug Medium & Minor:**
- Duplicate initial fetch: `loadRawMaterials()` terpanggil 3× saat mount (`stock/page.tsx:161-165,180-194`) tanpa debounce pencarian.
- `POST /api/stock` tidak validasi `isNaN(qty)` / restock negatif (`api/stock/route.ts:183-195`).
- `POST /api/raw-materials/mutate`: saldo `CashRecord` hanya `orderBy: { date: "desc" }` tanpa tie-breaker `createdAt`/`seqNo` (`mutate/route.ts:249-265`), dan `priceDiff` mencampur selisih *pack price* vs *unit price* (`mutate/route.ts:127-146,234-236`).
- `isAvailableByIngredients` tetap `true` bila semua bahan memiliki `amount <= 0` (`api/stock/route.ts:39-60`).
- Modal `Restock Produk Jadi` menyembunyikan dropdown `restockEventId` saat alasan `"dibawa ke event"` (`stock/page.tsx:2617-2719`), dan tombol header `Restock Produk Jadi` tidak mereset `restockVariantId` (`stock/page.tsx:669-672`).
- Beberapa input angka (`newRawPackSize`, `newRawPackPrice`, `newRawStock`, `editRawMinStock`, dll.) tanpa guard `min="0"`.
- Tanggal default memakai UTC (`toISOString().split("T")[0]`, bisa selisih 1 hari pada 00:00–06:59 WIB).
- Tab label menampilkan `Produk (0)` sampai Tab 3 pernah dibuka (`stock/page.tsx:180-188,828`).
- `POST /api/raw-materials/opname` selalu menulis `RawMaterialLog` walau `difference === 0` (`opname/route.ts:95-106`).

**Temuan UI/UX Browser (`/stock`):**
- Masih tema dark flat lama (`#191414`), belum Velvet Oxblood (slim toolbar + 1 hairline stat strip + underline tabs).
- File monolitik `2.827` baris; form inline `Input Bahan Baru` makan area atas (`Tab 1` tinggi `3.511px` desktop / `4.841px` mobile).
- **Tab 3 (`Produk (7)`) mobile `390x844` membengkak hingga `11.673px`**, tabel overflow horizontal di wrapper (`870.5px` di Tab 1, `401.2px` di Tab 3).
- **Modal `Restok Bahan & Update Harga`:** masih `#191414`, **header/footer tidak sticky** (`Simpan Restok` di `y=1095px` desktop / `y=1348px` mobile), dan tombol `"Beli per Kemasan (pack)"` wrap **3 baris** di `390px`.
- `<option>` belum memakai styling dark eksplisit; 5 tombol close masih `rounded-full`; input tanggal belum `[color-scheme:dark]`.

---

### B. `/products` (`src/app/products/page.tsx`, `src/app/api/products/route.ts`, `src/app/api/categories/route.ts`)

**Bug Critical:**
1. **Stale cache publik pada API katalog:** `api/products/route.ts:109-111` (`s-maxage=10, stale-while-revalidate=59`) & `api/categories/route.ts:16-18` (`s-maxage=60, stale-while-revalidate=300`) — setelah tambah/edit/hapus menu, `loadData()` bisa menerima data lama.
2. **Harga/cost `0` tertimpa saat edit:** `products/page.tsx:311-318,332-337,969,984,1072,1084` memakai `|| ""` / `> 0` fallback.
3. **DELETE produk/kategori tanpa proteksi FK & feedback error:** `api/products/route.ts:436-453`, `api/categories/route.ts:81-100` tidak menangani `P2003`; client (`page.tsx:388-395,443-450`) diam saja saat `!res.ok`.

**Bug Medium & Minor:**
- **Prefix ganda `Rp Rp`:** `products/page.tsx:1212` menulis `Rp {formatRupiah(r.costPerUnit || 0)}`.
- **Tampilan `Modal (HPP)` & `Margin Laba` pakai `v.cost` tersimpan, bukan `calculatedHpp`:** `calculatedHpp` hanya muncul di tooltip (`products/page.tsx:666-684,698-702`), sehingga margin bisa meleset saat harga bahan berubah.
- **Penggantian resep `PUT` tidak memakai `$transaction`:** `api/products/route.ts:323-336` melakukan `deleteMany` lalu insert per baris dalam loop.
- **Badge varian di tabel hanya menampilkan `{v.size}` tanpa `{v.packaging}`** (`Cup` vs `Botol` sulit dibedakan saat ukuran mirip).
- **`POST` default varian** menaruh `stock: 25` (`Botol 250 ML`) & `10` (`Botol 1.000 ML`), mengabaikan `parsedStock` (`api/products/route.ts:183-188`).
- **`maxProducible` salah saat `amount === 0` / bahan hilang:** tetap kembali ke `v.stock` alih-alih `0` (`api/products/route.ts:68-73`).
- **Batas upload tidak cocok:** JS cek `10MB` (`page.tsx:128`), teks UI tulis `maks. 5MB` (`page.tsx:1344`).
- `POST`/`PUT` tidak validasi `Number.isNaN(parsedPrice)` / `isFinite`.
- State `autoCalcCost` (`page.tsx:56`) tidak terpakai (dead code).

**Temuan UI/UX Browser (`/products`):**
- Masih tema dark flat lama (`#191414`), belum Velvet Oxblood.
- **Tabel 9 kolom (`min-w-[900px]`):** Desktop (`1280x800`) kolom `Menu & Foto` sempit (nama 2 kata & `"Satuan: pcs"` wrap 2 baris); Mobile (`390x844`) wajib scroll horizontal (kolom HPP, Margin, Stok, Kesiapan, Status, Edit/Hapus terpotong ke kanan).
- **Modal `Edit Menu Produk`:** masih `#191414`, **header/footer tidak sticky** (`Simpan Menu` di `y=1535px` desktop / `y=1724px` mobile).
- **Card Resep di mobile `390x844`:** `<select>` bahan baku memakan **5 baris** dan **satuan `gram`/`ml` di kanan input jumlah terpotong**. Banyak tombol (`Salin Resep`, `+ Tambah Bahan`, `Ganti Foto`, `Hapus Foto`, dropdown `Aktif`) wrap 2 baris.
- `<option>` belum memakai dark styling; ikon upload memakai `rounded-full` (`page.tsx:1333`).

## Hasil Verifikasi
- **Swarm `author` & `verifier`:** Audit read-only selesai (0 edit, 0 mutasi DB).
- **Browser QA desktop (`1280x800`) & mobile (`390x844`):**
  - `/stock`: 0 horizontal overflow halaman, 0 console/runtime/HTTP>=400 error.
  - `/products`: 0 horizontal overflow halaman, 0 console/runtime/HTTP>=400 error.

## Status Git / Deploy
- **Read-only audit** — hanya menambah file report ini.
