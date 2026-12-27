# Laporan Migrasi Database — Neon Ohio (`us-east-2`) → Singapore (`aws-ap-southeast-1`)

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Backup penuh DB Ohio, buat proyek Neon baru di **Singapore (`aws-ap-southeast-1`)**, salin schema & seluruh 21 tabel, verifikasi paritas 100%, uji latensi & QA API live.

## Ringkasan Masalah / Tujuan
Sebelumnya `.env` lokal & live Netlify terhubung ke Neon region **Ohio (`aws-us-east-2`)**, menyebabkan latensi tinggi dari Indonesia (`SELECT 1` ~`2,9s`). Migrasi dilakukan dengan **DB Ohio tetap utuh & read-only** sebagai cadangan *rollback*.

## Perubahan yang Dilakukan
- **Backup penuh pra-migrasi (read-only dari Ohio):** [backup_2026-12-27_pre_sg_migration.json](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/backups/backup_2026-12-27_pre_sg_migration.json) (`1.592.007` bytes, `3.559` record, 21 tabel).
- **Backup `.env` Ohio lokal:** `.env.ohio.backup` *(gitignored, jangan di-commit)*.
- **Proyek Neon Singapore baru:** `dua-carita-coffee-sg` (`delicate-boat-79475503`, `aws-ap-southeast-1`, Postgres `18`, host `ep-orange-haze-brm8ceia-pooler.c-6.ap-southeast-1.aws.neon.tech`).
- **Schema:** `prisma db push --skip-generate` sukses ke Singapore (`9,95s`).
- **Impor data:** seluruh 21 tabel disalin dalam urutan dependency FK (`skipDuplicates: true`).
- **Switch `.env` lokal:** `DATABASE_URL` & `DATABASE_URL_UNPOOLED` kini mengarah ke Singapore *(kredensial tidak dicatat di report)*.
- **Restart server preview:** `npx next start -p 3001` aktif terhubung ke Singapore (terekspos sementara via Cloudflare tunnel `https://programmer-increasing-lil-latex.trycloudflare.com`).
- **DB Ohio (`us-east-2`) & proyek lama `shiny-bird-53036663`:** **100% tidak diubah / tidak dihapus.**

## Hasil Verifikasi Paritas (21 Tabel, `0` Selisih)
- Total record: Ohio **`3.559`** === Singapore **`3.559`** (`mismatches = 0`).
- `Order Revenue (non-void)`: **`Rp 14.365.000`** === **`Rp 14.365.000`** (`OK`).
- `Order Discount`: **`Rp 240.000`** === **`Rp 240.000`** (`OK`).
- `Payment Total`: **`Rp 14.320.000`** === **`Rp 14.320.000`** (`OK`).
- `CashRecord CASH final`: **`Rp 755.000`** (`194` baris).
- `CashRecord QRIS final`: **`Rp 1.341.710`** (`213` baris).
- `RabItem Total`: **`Rp 4.301.607`** === **`Rp 4.301.607`** (`OK`).
- `Employee pinHash parity`: **`100% identical`**.

## Benchmark Latensi (Warm)
- `SELECT 1`: Ohio **`2.930ms`** → Singapore **`117ms`** (**~25× lebih cepat**)
- `products + variants`: Ohio **`1.201ms`** → Singapore **`266ms`** (**~4,5× lebih cepat**)

## QA API Live (`http://localhost:3001` → Singapore)
- `GET /api/settings`: `200 OK` (`142ms`) — `Dua Carita Coffee`
- `GET /api/vouchers`: `200 OK` (`164ms`) — `2`
- `GET /api/rab`: `200 OK` (`170ms`) — `50`
- `GET /api/customers`: `200 OK` (`233ms`) — `40`
- `GET /api/events`: `200 OK` (`292ms`) — `7`
- `GET /api/cashflow`: `200 OK` (`667ms`) — `CASH Rp 755.000`, `QRIS Rp 1.341.710`, `Total Rp 2.096.710`
- `GET /api/analytics?range=all`: `200 OK` (`1.869ms`) — `Rp 14.365.000`, laba `Rp 6.499.465` (`45.2%`)
- `GET /api/products`: `200 OK` (`1.503ms`) — `7`
- `GET /api/raw-materials`: `200 OK` (`891ms`)
- `GET /api/suppliers`: `200 OK` (`1.465ms`) — `7`
- `GET /api/shell`: `200 OK` (`1.363ms`) — `lowStock=6`
- `GET /api/employees`: **`401 OK`** (proteksi autentikasi aktif)

## Langkah Selanjutnya (Belum Dilakukan)
- **Live Netlify (`duacaritacoffee.netlify.app`)** masih memakai **DB Ohio**. Setelah siap *cutover* (saat tidak ada transaksi aktif), perbarui `DATABASE_URL` & `DATABASE_URL_UNPOOLED` di **Netlify Environment Variables** ke Singapore lalu redeploy.
- **Catatan Penting:** selama masa transisi, lokal (`.env` Singapore) dan live Netlify (Ohio) sementara terpisah — jangan mencatat transaksi riil di lokal sebelum Netlify ikut dipindahkan.
- **Peringatan Keamanan:** `backups/` dan `.env.ohio.backup` berisi data sensitif — **jangan** di-commit ke Git.
