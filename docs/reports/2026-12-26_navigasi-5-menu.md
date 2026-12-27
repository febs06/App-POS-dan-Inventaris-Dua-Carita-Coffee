# Laporan Refactor Navigasi 5-Menu Editorial (1-Shell)

- **Tanggal:** 2026-12-26
- **Judul Tugas:** Penyederhanaan Navigasi 3-Bar Floating Pill menjadi 1 Editorial App Shell (5 Menu Utama)

## Ringkasan Masalah / Tujuan

Sebelumnya navigasi aplikasi internal terpecah menjadi 3 bar terpisah (floating TopNav capsule, slim Left Rail + popover, dan floating Bottom Dock + dual-mode toggle Kasir/Inventaris), yang terasa ramai dan membingungkan untuk perpindahan antar halaman. Refactor ini menyatukan navigasi menjadi satu shell editorial yang tenang, flat, dan konsisten dengan identitas Dua Carita Coffee (Deep Burgundy `#5C110F` & krem `#FAF8F5`) dengan 5 menu utama sambil mempertahankan seluruh rute, guard RBAC, serta sinkronisasi tunggal `GET /api/shell`.

## Perubahan yang Dilakukan

1. **[src/components/Sidebar.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/components/Sidebar.tsx)**
   - Mengganti floating left rail + popover + floating bottom dock + mode toggle menjadi:
     - **Desktop (`md:`+):** Sidebar kiri flat tetap (`w-[220px]`, `border-r`) dengan header brand `h-14`, 5 menu utama (**Kasir**, **Pesanan**, **Menu & Stok**, **Keuangan**, **Pengaturan**), aksen aktif `#5C110F` + tint burgundy, sub-link terindentasi hanya pada grup aktif, serta footer profil kasir & tombol logout.
     - **Mobile (`< md`):** Bottom tab bar flat sticky (`rounded-none`, garis indikator atas aktif, maksimal 5 tab).
   - Mempertahankan filter role: akun non-`OWNER`/`MANAGER` (mis. `KASIR`/`BARISTA`) hanya melihat **Kasir** dan **Pesanan**.
   - Tanpa fetch API duplikat: membaca `store_settings` dari `localStorage` dan mendengarkan `store-settings-updated` / `storage`.
2. **[src/components/TopNav.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/components/TopNav.tsx)**
   - Menyederhanakan header menjadi flat bar ramping (`h-14`, `border-b`) dengan logo/brand di mobile, judul halaman aktif, badge event aktif (`rounded-md`, hairline border), tautan peringatan stok rendah (`/stock?openWa=true`), dan kontrol kasir/logout.
   - Menambahkan strip sub-navigasi horizontal scrollable (`overflow-x-auto no-scrollbar`) tepat di bawah TopNav pada mobile ketika grup aktif memiliki sub-link.
   - Mempertahankan satu pemanggilan `fetchShell()` ke `GET /api/shell` saat mount dan event `event-updated` / `settings-updated`.
3. **[src/components/AppLayout.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/components/AppLayout.tsx)**
   - Menghapus state drawer `sidebarOpen` serta padding/offset usang milik floating rail & dock lama.
   - Menyesuaikan kanvas utama (`#FAF8F5` / `dark:#110D0D`) dengan offset desktop `md:pl-[220px]` dan ruang bawah mobile `pb-16 md:pb-6`, sambil menjaga seluruh guard autentikasi & RBAC.

## Struktur 5 Menu Utama & Sub-Link

| Menu Utama | Rute Default | Sub-Link | Akses Role |
| --- | --- | --- | --- |
| **Kasir** | `/pos` | — | Semua role |
| **Pesanan** | `/bazaar-orders` | Booth (`/bazaar-orders`), Pre-Order (`/po`) | Semua role |
| **Menu & Stok** | `/stock` | Bahan & Stok (`/stock`), Produk (`/products`) | OWNER / MANAGER |
| **Keuangan** | `/finance` | Ringkasan (`/dashboard`), Buku Kas (`/finance`), Laporan (`/reports`), Analitik (`/analytics`) | OWNER / MANAGER |
| **Pengaturan** | `/events` | Event (`/events`), Pelanggan (`/customers`), Supplier (`/suppliers`), Voucher (`/vouchers`), Toko (`/settings`) | OWNER / MANAGER |

## Hasil Verifikasi

- **`npx tsc --noEmit`**: Lulus (`exit code 0`, 0 TypeScript error).
- **`npx next build`**: Lulus (`exit code 0`, compile 2.7s, TypeScript 3.5s, 40/40 route berhasil dibangun tanpa error).
- **Catatan UI/UX Browser**: Verifikasi kali ini difokuskan pada build & typecheck sesuai brief; pemeriksaan visual browser dapat dilakukan langsung pada `http://localhost:3000` (desktop `md:`+ dan mobile `< md`).

## Status Git / Deploy

- Perubahan tersimpan di workspace lokal (`c:\Users\febri\.gemini\antigravity-ide\scratch\booth-pos-po`), belum di-commit atau di-push ke `main`.


## Uji UI/UX Browser & Bug yang Diperbaiki
- **Temuan awal (Desktop `1280x800`):** `<header>` (`TopNav`) dan `<main>` masih di `x=0` sehingga tertutup `220px` sidebar kiri.
- **Perbaikan (`src/components/AppLayout.tsx`):** Shell diubah ke `md:flex` dengan spacer eksplisit `w-[220px] shrink-0` dan padding konten `pt-6 md:pt-7 pb-20 md:pb-8`.
- **Hasil verifikasi ulang:**
  - Desktop `1280x800` (`/pos` & `/stock`): `aside x=0 (w=220)`, `header x=220`, `main x=220`. Semua judul, dropdown `Event Kasir`, kartu produk, dan kartu `Nilai Inventori Bahan` tampil utuh. **0 overflow horizontal**, **0 console/4xx/5xx error**.
  - Mobile `390x844` (`/stock` & `/pos`): Bottom tab bar 5 menu rapi, sub-nav strip horizontal `Bahan & Stok | Produk` jelas, jarak atas ke `<h1>` **`24.8px`**, **0 overflow horizontal**.
