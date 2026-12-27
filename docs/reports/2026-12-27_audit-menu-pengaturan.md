# Laporan Audit Menyeluruh — Menu Pengaturan (`2026-12-27`)

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Audit menyeluruh (read-only) seluruh 5 halaman di bawah menu **Pengaturan** (`/events`, `/customers`, `/suppliers`, `/vouchers`, `/settings`) beserta seluruh API terkait (via `swarm`: `author` + `verifier` + QA browser desktop & mobile).

## Ringkasan Masalah / Tujuan
Memeriksa keamanan API, bug validasi/data, konsistensi UX, dan gap dibanding standar **Velvet Oxblood** (`/pos`, `/bazaar-orders`, `/po`, `/products`, `/stock`, `/finance`, `/reports`, `/analytics`, `/dashboard`).

## Perubahan yang Dilakukan
- **Tidak ada** (audit read-only; 0 file kode diubah, 0 mutasi DB).

## Temuan Per Halaman

### 1. `/settings` & `/api/settings` & `/api/employees` (**Prioritas Keamanan Tertinggi!**)
- **Critical (Keamanan):**
  - `GET /api/employees` (`employees/route.ts:9-15`): request tanpa login (`sessionUser === null`) tetap dapat mengambil daftar seluruh staf, email, dan role. *(Catatan positif: `pin`/`pinHash` sudah disembunyikan lewat `select`.)*
  - `POST` & `PUT /api/employees` (`employees/route.ts:36-198`): **tanpa pengecekan autentikasi/role** — siapa pun bisa membuat akun `OWNER` atau mereset password owner.
  - `POST /api/settings` (`settings/route.ts:32-62`): **tanpa pengecekan autentikasi/role**, dan file memakai `new PrismaClient()` (`:2-4`) alih-alih singleton `@/lib/prisma`.
- **Medium/Minor:**
  - Tidak ada `Cache-Control: no-store` pada `GET /api/settings` & `GET /api/employees`; `PUT /api/employees` tanpa `P2025` (`404`) & `P2002` (`409`); client telan `!res.ok`; `flex` langsung pada `<td>` (`settings/page.tsx:565`).
  - **UI/UX:** tema lama `#191414`, modal karyawan non-Oxblood tanpa sticky header/footer, tabel staf (`683px`) overflow horizontal di mobile `390x844`, 2 tab menumpuk vertikal di mobile.

### 2. `/events` (`src/app/events/page.tsx`, `src/app/api/events/route.ts`)
- **Critical/High:**
  - `Cache-Control: public, s-maxage=10, stale-while-revalidate=59` bertentangan dengan `dynamic = "force-dynamic"`.
  - Tidak ada validasi `Invalid Date` atau `endDate < startDate` pada `POST`/`PUT`.
  - Silent `!res.ok` saat `DELETE`.
- **Medium/UI:** tidak ada `P2025`/`P2003` (`404`/`409`) & allowlist `status`; tanggal UTC `toISOString().slice(0, 10)`; konflik HTML5 `max={p.stock}` saat `p.stock <= 0` di modal alokasi; tema lama `#191414` + 2 modal non-Oxblood.

### 3. `/customers` (`src/app/customers/page.tsx`, `src/app/api/customers/route.ts`)
- **Critical/High:** tidak ada `Cache-Control: no-store`; pencarian `contains` kurang `mode: "insensitive"` di PostgreSQL; silent `!res.ok` saat `DELETE`.
- **Medium/UI:** tidak ada `P2025`/`P2003` & cek duplikasi nomor HP; normalisasi WA lupa prefix `8xxx`; `formatDateTime().split(",")[0]` rapuh; ikon telepon hijau tetap muncul pada kontak tanpa WA; tinggi mobile **`10.046,6px`** (40 kartu besar menumpuk vertikal); modal `#191414`.

### 4. `/suppliers` (`src/app/suppliers/page.tsx`, `src/app/api/suppliers/route.ts`)
- **Critical/High:** tidak ada validasi `Number.isFinite`/`>= 0` pada `qty`, `price`, `newPrice`; `create_item` & `update_price` tanpa `prisma.$transaction`; cek keunikan `code` mengabaikan `.trim().toUpperCase()`.
- **Medium/UI:** tidak ada `Cache-Control: no-store`; normalisasi WA lupa `8xxx`; silent `!res.ok`; badge `Bahan Baku` wrap 2 baris di desktop; **tabel Tab 2 (`685px`) & Tab 3 (`702px`) overflow di mobile**; 3 tombol tab menumpuk vertikal di mobile; modal `#191414`.

### 5. `/vouchers` (`src/app/vouchers/page.tsx`, `src/app/api/vouchers/route.ts`)
- **Critical/High:** tidak ada `Cache-Control: no-store`; tidak ada validasi `NaN`/`Infinity`, negatif, `percentage > 100`, `Invalid Date`, `endDate < startDate` (termasuk `GET ?validate=`); silent `!res.ok` pada toggle aktif & `DELETE`.
- **Medium/UI:** tidak ada `P2025`/`P2003` & allowlist `type`; `minPurchase = 0` / `usageLimit = 0` berubah jadi `null`; tanggal UTC; kontras nominal diskon pada voucher kedaluwarsa redup; modal `#191414`.

## Hasil Verifikasi
- **Swarm `author` & `verifier`:** Audit read-only selesai (0 edit, 0 mutasi DB).
- **Browser QA (`1280x800` & `390x844`):** `0` horizontal overflow halaman, `0` console/runtime error, `0` HTTP `>= 400` di seluruh 5 route.

## Status Git / Deploy
- **Read-only audit** — hanya menambah file report ini.
