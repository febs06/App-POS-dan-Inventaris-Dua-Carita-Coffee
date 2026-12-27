# Laporan Audit Menyeluruh — Menu Keuangan (`2026-12-27`)

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Audit menyeluruh (read-only) seluruh 4 halaman di bawah menu **Keuangan** (`/dashboard`, `/finance`, `/reports`, `/analytics`), termasuk API `/api/cashflow`, `/api/rab`, `/api/analytics`, dan verifikasi saldo `backup_2026-12-26_204257.json` (via `swarm`: `author` + `verifier` + QA browser desktop & mobile).

## Ringkasan Masalah / Tujuan
Memeriksa integritas data/keuangan, bug logika/API, performa/pagination, dan gap UI/UX dibanding standar **Velvet Oxblood** (`/pos`, `/bazaar-orders`, `/po`, `/products`, `/stock`) di seluruh menu **Keuangan**.

## Perubahan yang Dilakukan
- **Tidak ada** (audit read-only; 0 file kode diubah, 0 mutasi DB).

## Temuan Data DB (`backup_2026-12-26_204257.json`)
- **`CashRecord` `CASH`:** 194 baris, saldo awal `0`, saldo akhir **`Rp 755.000`** — **0 selisih running balance**.
- **`CashRecord` `QRIS`:** 213 baris, saldo awal `499.255`, saldo akhir **`Rp 1.341.710`** — **0 selisih running balance**.
- **`RabItem`:** 50 baris, total `Rp 4.301.607` — terdapat **2 baris** di mana `qty × unitPrice !== totalPrice`.

---

## Temuan Per Halaman

### 1. `/finance` (`src/app/finance/page.tsx`, `src/app/api/cashflow/route.ts`, `src/app/api/rab/route.ts`)
- **Bug Critical:**
  - Fallback angka & tanggal **palsu** hardcoded (`|| 1075216`, `|| 55000`, `|| 1020216`, label statis `Saldo Kas Fisik (14/9)` / `Rekening QRIS (15/9)` di `finance/page.tsx:585-621`).
  - Fallback **RAB Agustus 2026 palsu** hardcoded (`391000`, `315000`, `2184607`, rincian pendana `794107`/`638000`/`529500`/`223000` di `finance/page.tsx:1106-1228`).
  - Tidak ada `Cache-Control: no-store` pada `GET /api/cashflow` & `GET /api/rab`.
  - Error `DELETE` kas/RAB ditelan diam-diam tanpa feedback di UI (`finance/page.tsx:439-456`).
- **Bug Medium & Minor:**
  - `GET /api/cashflow` kurang tie-breaker `createdAt: "asc"` (beda dengan `recalculateAccountRunningBalances`).
  - `POST /api/cashflow` kurang validasi `Number.isFinite`, `Invalid Date`, & allowlist `type`.
  - `DELETE /api/cashflow` mengembalikan `200 OK` untuk ID tidak ditemukan (seharusnya `404`).
  - `POST /api/rab` hardcode `year: 2026` & `standardRabMonths` hanya 2026; kurang `Number.isFinite`/`>= 0`; `DELETE` tanpa `P2025` → `404`.
  - Tanggal default Kas pakai UTC (`toISOString().split("T")[0]`).
  - Export CSV pakai `encodeURI` (rusak bila teks mengandung `#`/`&`); seharusnya `Blob`.
  - `formCashier` tidak mengambil `active_cashier`; tombol hapus pakai `opacity-0 group-hover:opacity-100` (sulit diakses di HP).
- **UI/UX Browser (`1280x800` & `390x844`):**
  - Masih dark charcoal `#191414` (belum Velvet Oxblood).
  - **Tab 1 (`Arus Kas`) setinggi `26.437,9px` (desktop) / `27.433,3px` (mobile)** karena merender seluruh **407 baris** sekaligus tanpa pagination/limit.
  - Tabel kas (`1.043,1px`) overflow horizontal bahkan di **desktop `1280x800`** (kontainer `988,8px`).
  - Tab mobile wrap 2 baris; modal `Catat Transaksi` & `Tambah RAB` masih `#191414` tanpa sticky header/footer dan tanpa dark `<option>`.

### 2. `/dashboard` (`src/app/dashboard/page.tsx`)
- **Bug Critical:**
  - Kartu KPI **`PO Belum Diambil`** bohong bila ada >5 PO aktif (`pendingPO.slice(0, 5)` lalu menampilkan `pendingPO.length`!).
  - Bug UTC vs WIB pada **`Omzet Hari Ini`** (`toISOString().split("T")[0]`).
- **Bug Medium & Minor:**
  - Keterangan stok menipis `"Stok tersisa <= 10 unit"` bertentangan dengan data tampil (`17–63 pcs`, berbasis `minStock` / resep).
  - Pelanggan tanpa HP tampil **`Bu Wiska ()`**.
  - Cache `sessionStorage` `"dashboard_cache"` tanpa TTL/invalidation.
- **UI/UX Browser:** Masih charcoal lama `#191414`, radius lama `rounded-[20px]` & `rounded-full`. Tinggi: `1.765,2px` desktop / `3.342,6px` mobile. `ReceiptModal` sudah `#3f0e0b`.

### 3. `/reports` (`src/app/reports/page.tsx`)
- **Bug Critical (Integritas Math!):**
  - **`totalHpp`** masih memakai bug lama (`item.variant?.cost ?? item.product?.cost ?? 0` dan order tanpa item = `0` HPP — **berbeda** dengan `/analytics`!).
  - **`qrisTotal` / `cashTotal`** ikut menghitung **order `VOID`**, melewatkan metode **`TRANSFER`**, dan menghitung persentase dari `qris + cash` bukan total pembayaran!
- **Bug Medium & Minor:**
  - State `startDate` / `endDate` mati (dikirim ke API tapi tidak ada input tanggal di UI).
  - `loadEvents()` dipanggil ulang tiap ganti filter.
  - Silent `!res.ok` pada `loadReports` & `handleUpdateStatus`; tidak ada `cache: "no-store"`.
  - 3 tombol aksi masih `rounded-full`; tidak ada tombol export CSV; header `print:` hardcode `DUA CARITA COFFEE`.
- **UI/UX Browser:**
  - Masih charcoal lama `#191414`.
  - **Tinggi halaman `23.173px` (desktop) / `24.226px` (mobile)** karena merender seluruh **293 transaksi** tanpa pagination.
  - **Tabel `1.075,7px` meluber dari kontainer `988,8px` di desktop `1280x800`** — kolom **`Aksi` (Struk)** terpotong ke kanan!
  - Dropdown filter membungkus 2 baris di desktop & mobile; `optCls: null`.

### 4. `/analytics` (`src/app/analytics/page.tsx`, `src/app/api/analytics/route.ts`)
- **Bug Critical / High:**
  - Range `"2026"` hardcoded & selector tahun hanya `2026`/`2025`/`2024` (**tidak ada `2027` / dinamis**!).
  - **UTC date shift** pada tren harian (`toISOString().split("T")[0]`).
  - Fallback `avgHppRatio = 0` bila rentang tanggal hanya berisi order tanpa rincian item (margin palsu `100%`).
- **Bug Medium & Minor:**
  - Tidak ada `Cache-Control: no-store`; `fetchAnalytics` menelan error `500` tanpa cek `res.ok`.
  - `yearOrders` ikut mengambil relasi `items.product` yang tidak dipakai (beban DB ekstra).
  - `paymentDistribution` membuang metode bayar selain `qris`/`cash`/`transfer`.
- **UI/UX Browser:**
  - Masih charcoal lama `#191414` (belum Velvet Oxblood).
  - **Kontras Chart & Legend buruk di dark mode:** batang/garis `#5C110F` & legend gelap (`Total Omzet`, `Omzet Bersih`, `Pre-Order (PO)`) hampir tak terbaca di atas `#191414`!
  - Label bar pertama (`Non-Event / PO Lepas`) di Chart 3 tersembunyi/terpotong. `CartesianGrid` masih `#ece7e1` terang.

## Hasil Verifikasi
- **Swarm `author` & `verifier`:** Audit read-only selesai (0 edit, 0 mutasi DB).
- **Browser QA (`1280x800` & `390x844`):** `0` console/runtime error dan `0` HTTP `>= 400` pada seluruh 4 route.

## Status Git / Deploy
- **Read-only audit** — hanya menambah file report ini.
