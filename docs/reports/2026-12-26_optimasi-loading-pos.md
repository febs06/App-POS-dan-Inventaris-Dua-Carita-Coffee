# Laporan Optimasi Loading POS & App Shell

- **Tanggal:** 2026-12-26
- **Judul Tugas:** Optimasi Loading Awal `/pos` dan Konsolidasi Request App Shell (`GET /api/shell`)

## Ringkasan Masalah / Tujuan

Pada setiap pemuatan halaman internal (khususnya `/pos`), komponen shell (`TopNav.tsx` dan `Sidebar.tsx`) menembakkan 4 request terpisah (`/api/events`, `/api/stock`, dan 2x `/api/settings`), sementara halaman `/pos` selalu menembakkan 3 request tambahan (`/api/events`, `/api/categories`, `/api/products`) di setiap mount meskipun cache `sessionStorage` baru saja ditulis. Tujuan perubahan ini adalah memangkas request berlebih dan mempercepat waktu muat `/pos` tanpa mengubah logika bisnis, QRIS Dinamis, alur checkout, maupun desain visual.

## Perubahan yang Dilakukan

1. **[src/app/api/shell/route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/shell/route.ts)** *(baru)*
   - Membuat endpoint `GET /api/shell` yang menjalankan 3 query Prisma ringan secara paralel (`Promise.all`): `activeEvent` (`status: "ongoing"`), `storeSetting`, dan `lowStockCount` (hanya menyeleksi kolom stok & resep produk aktif tanpa menarik `stockLog` maupun alokasi event).
   - Mengembalikan JSON `{ activeEvent, storeSetting, lowStockCount }` dengan header `Cache-Control: private, max-age=15, stale-while-revalidate=30`.
2. **[src/components/TopNav.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/components/TopNav.tsx)**
   - Mengganti 3 fetch terpisah (`/api/events`, `/api/stock`, `/api/settings`) menjadi satu fungsi `fetchShell()` ke `/api/shell`.
   - Tetap mempertahankan cache `localStorage` (`store_settings`) untuk initial paint instan, menyimpan hasil terbaru ke `localStorage`, dan memancarkan event `store-settings-updated`.
   - Menghubungkan listener `event-updated` & `settings-updated` ke `fetchShell()` serta `cashier-updated` ke `loadCashier()`.
3. **[src/components/Sidebar.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/components/Sidebar.tsx)**
   - Menghapus request duplikat `fetch("/api/settings")`.
   - Membaca `store_settings` dari `localStorage` saat mount dan menyinkronkan perubahan lewat listener `store-settings-updated` serta `storage`.
4. **[src/app/pos/page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/pos/page.tsx)**
   - Menambahkan timestamp `pos_cache_ts` di `sessionStorage`. Jika `pos_cache_evs`, `pos_cache_cats`, dan `pos_cache_prods` tersedia serta berumur `< 30 detik`, state langsung dihidrasi tanpa refetch ulang di mount.
   - Jika cache kosong atau stale (`>= 30 detik`), 3 loader (`loadEvents`, `loadCategories`, `loadProducts`) dijalankan paralel dengan `Promise.allSettled`, dan `pos_cache_ts` hanya diperbarui bila ketiganya berhasil.
   - Listener `event-updated` tetap memaksa refresh `loadEvents()` tanpa terhalang usia cache.

## Perbandingan Jumlah Request (Before vs After)

| Skenario | Sebelum | Sesudah | Penghematan |
| --- | --- | --- | --- |
| App Shell (`TopNav` + `Sidebar`) per page load | 4 request (`/api/events`, `/api/stock`, 2x `/api/settings`) | 1 request (`/api/shell`, cached 15s) | -75% (-3 request) |
| `/pos` initial load (cache kosong / > 30 detik) | 7 request total (4 shell + 3 POS) | 4 request total (1 shell + 3 POS paralel) | -43% (-3 request) |
| `/pos` navigasi balik / reload dalam < 30 detik | 7 request total (4 shell + 3 POS) | 1 request total (1 shell, 0 POS refetch) | -86% (-6 request) |

## Hasil Verifikasi

- **`npx tsc --noEmit`**: Lulus (`exit code 0`, 0 TypeScript error).
- **`npx next build`**: Lulus (`exit code 0`, compile 2.4s, TypeScript 6.3s, 40/40 route termasuk `ƒ /api/shell` berhasil dibangun).
- **`GET http://localhost:3000/api/shell`**:
  - **HTTP Status:** `200 OK`
  - **Header `Cache-Control`:** `private, max-age=15, stale-while-revalidate=30`
  - **JSON Keys:** `activeEvent`, `storeSetting` (`storeName`, `tagline`, `logoUrl`), `lowStockCount` (`6` pada DB saat pengujian)
  - **Response Time:** `5320 ms` (cold compile pertama di dev server) / `2385 ms` (warm request berikutnya di dev server ke Neon DB)

## Status Git / Deploy

- Perubahan tersimpan di workspace lokal (`c:\Users\febri\.gemini\antigravity-ide\scratch\booth-pos-po`), belum di-commit atau di-push ke `main`.


## Hasil Uji UI/UX Browser (`http://localhost:3000/pos`, `1280x800`)
- TopNav merender logo, nama toko, tagline, pill `Booth Mandiri`, dan badge stok menipis (`⚠ 6`) dengan bersih.
- Network log memakai `GET /api/shell` (HTTP `200`) tanpa `/api/stock` atau `/api/settings`.
- Sidebar rail kiri + popover `Menu Tambahan` tampil rapi tanpa flicker.
- Semua 7 kartu produk dan 6 gambar termuat utuh. **0 console error**, **0 HTTP 4xx/5xx error**, **0 horizontal overflow**.
- Catatan: `GET /api/shell` terlihat 2× saat dev reload akibat React StrictMode (normal di `next dev`).
