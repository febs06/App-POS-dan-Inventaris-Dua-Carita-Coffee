# Audit UX, Navigasi, & Performa App POS Dua Carita Coffee

- **Tanggal:** 2026-12-26
- **Status:** Proposal perbaikan (belum ada perubahan kode)

## Masalah Utama yang Ditemukan di Kode

### 1. Menu Terlalu Banyak & Navigasi Bertumpuk
Di `src/components/Sidebar.tsx` dan `src/components/TopNav.tsx`:
- Aplikasi memiliki **14 route internal** yang tersebar di **3 navigasi sekaligus**:
  - Top bar (`TopNav`)
  - Left floating rail + popover (`SECONDARY_ROUTES`: 6 halaman)
  - Bottom floating dock (`KASIR_DOCK_ITEMS` 4 item / `INVENTARIS_DOCK_ITEMS` 5 item)
  - Ditambah toggle mode ganda (`kasir` vs `inventaris`)
- Beberapa halaman punya fungsi beririsan:
  - `/bazaar-orders` dan `/po` (sama-sama pesanan)
  - `/dashboard`, `/reports`, dan `/analytics` (sama-sama ringkasan & angka)

### 2. Loading Lama (Banjir Request & Duplicate Fetch)
Setiap membuka `/pos`, browser menembak **7 API request terpisah** dari client (`useEffect`, tanpa SSR):
1. `TopNav` → `GET /api/events`
2. `TopNav` → `GET /api/stock` *(mengambil seluruh produk, varian, resep, bahan baku, 100 log stok, dan 50 alokasi event hanya untuk angka `lowStockCount`)*
3. `TopNav` → `GET /api/settings`
4. `Sidebar` → `GET /api/settings` *(duplikat)*
5. `pos/page.tsx` → `GET /api/events` *(duplikat)*
6. `pos/page.tsx` → `GET /api/categories`
7. `pos/page.tsx` → `GET /api/products?activeOnly=true`

Ditambah koneksi ke Neon US-East-2 dari Indonesia (latensi per query + *cold start*), halaman terasa lambat.

### 3. Tampilan Terasa "Template"
- Hampir semua elemen memakai pola SaaS generik yang sama: `rounded-[20px]` / `rounded-[24px]` / `rounded-full` pill di mana-mana, dock mengambang di bawah + rail di kiri, serta terlalu banyak badge status kecil (`Siap`, `3 Varian`, dll.) di tiap kartu.
- Kontras visualnya terasa terpisah dari karakter editorial oxblood-crimson + krem yang khas di landing page (`/`).

---

## Rekomendasi Perbaikan (Bertahap)

### Prioritas 1 — Percepat Loading (Dampak Paling Terasa)
1. **Satu endpoint ringan untuk shell/header** (mis. `/api/bootstrap?scope=shell`) atau hapus fetch `GET /api/stock` penuh dari `TopNav` — cukup `COUNT` ringan untuk badge peringatan stok.
2. **Hapus duplicate fetch** `/api/events` dan `/api/settings` antar `TopNav`, `Sidebar`, dan `/pos` (share lewat Context atau SWR cache sederhana).
3. **Kirim data awal `/pos` dari Server Component** agar menu & kategori langsung muncul tanpa kedip loading.

### Prioritas 2 — Pangkas Menu dari 14 → 5 Menu Utama
Gunakan **1 navigasi tunggal** (bottom nav di HP / sidebar ramping di desktop, tanpa dock + rail ganda):
1. **Kasir** (`/pos`) — transaksi cepat booth.
2. **Pesanan** (`/orders`) — gabung tab `Booth` & `Pre-Order`.
3. **Menu & Stok** — tab `Produk`, `Bahan Baku`, `Opname`.
4. **Keuangan** — tab `Kas`, `RAB`, `Laporan & Grafik`.
5. **Pengaturan** — tab `Event`, `Pelanggan`, `Supplier`, `Voucher`, `Toko`.

### Prioritas 3 — Bentuk Visual Khas Dua Carita (Bukan Template)
1. Kurangi *pill* dan *border radius* berlebihan — pakai sudut lebih tegas (`rounded-lg`/`rounded-md`), garis pemisah tipis (*hairline*), dan tipografi kuat seperti landing page.
2. Di `/pos`: buang badge dekoratif yang tidak dibutuhkan kasir; tampilkan **foto + nama + harga + indikator habis/sisa** yang bisa diklik dalam 1–2 ketuk.
3. Jaga satu mode warna yang matang (terang krem hangat atau oxblood gelap yang konsisten), bukan campuran kartu abu/putih/burgundy acak.
