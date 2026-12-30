# Laporan Implementasi — Mini-Gateway GoBiz + Kode Unik (`2026-12-30`)

- **Tanggal:** 2026-12-30
- **Judul Tugas:** Membangun backend **Mini-Gateway GoBiz + Kode Unik** (Rp 0 biaya MDR) menggunakan Netlify Blobs + webhook MacroDroid/Tasker untuk konfirmasi pembayaran QRIS otomatis ke DB & grup Telegram.

## Ringkasan Masalah / Tujuan
Memberikan opsi konfirmasi pembayaran QRIS otomatis tanpa mendaftar Payment Gateway berbayar (Midtrans/Xendit) dengan memanfaatkan notifikasi pembayaran masuk di HP Android GoBiz.

## Perubahan yang Dilakukan
- [qris-gateway.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/lib/qris-gateway.ts) — penyimpanan intent kode unik sementara di Netlify Blobs (`qris-mini-gateway`, `ap-southeast-1`, `consistency: "strong"`), lock atomik `onlyIfNew` / `onlyIfMatch` (ETag), parser nominal Rupiah Indonesia (`Rp15.037`, `Rp 15.037,00`, dll.), pencatatan `Payment` idempoten bila terhubung `orderId`, dan auto-notifikasi ke grup Telegram.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/payments/gobiz-webhook/route.ts) — `POST /api/payments/gobiz-webhook` (terproteksi header `x-qris-secret` via `timingSafeEqual`).
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/payments/qris-intent/route.ts) — `POST /api/payments/qris-intent` (membuat nominal unik `base + 1..299`, TTL 15 menit, payload QRIS dinamis).
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/payments/qris-status/route.ts) — `GET /api/payments/qris-status?expectedAmount=...` (polling status `pending`/`paid`/`expired`).
- [GOBIZ_MINI_GATEWAY_SETUP.md](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/docs/GOBIZ_MINI_GATEWAY_SETUP.md) — panduan setup **MacroDroid** di Android (Notification Received → HTTP Request POST).

## Temuan / Catatan Data
- **Migrasi storage dari Netlify Blobs → tabel baru `QrisIntent` di Neon Singapore:** `@netlify/blobs` v11 `store.get()` mengalami timeout di runtime site Netlify ini bahkan setelah upgrade `NODE_VERSION = "22"` (`12dbe55`). Atas izin user, dibuat 1 tabel terpisah `QrisIntent` (`prisma/schema.prisma`, `UNIQUE` pada `expectedAmount`, lock atomik `updateMany`). **0 perubahan pada tabel keuangan/order/stok lama.**
- **Uji end-to-end live berhasil (`TES-QRIS-02`, `Rp 1.174`):**
  - `POST /api/payments/qris-intent` → `200 OK` (`expectedAmount: 1174`, `uniqueCode: 174`).
  - User bayar `Rp 1.174` ke QRIS GoPay Merchant Dua Carita Coffee → notifikasi ditangkap **MacroDroid** (`GoPay` + `GoPay Merchant`, setelah toggle ulang `Membaca, membalas & mengontrol notifikasi` di HyperOS) → webhook mengunci `QrisIntent.status = "paid"` (`paidAt: 2026-12-30T10:41:27.659Z`) → pesan konfirmasi otomatis terkirim ke grup Telegram Dua Carita Coffee.
- **Integrasi UI `/pos`:**
  - `POST /api/payments/qris-intent` sekarang juga menerima cookie `session_token` kasir (tanpa membocorkan `TELEGRAM_WEBHOOK_SECRET` ke browser).
  - Panel QRIS di `src/app/pos/page.tsx` memiliki toggle **`Auto-Cek: ON/OFF`**, menampilkan nominal unik terkunci (`expectedAmount`), status **`Menunggu pembayaran...`** / **`Pembayaran ... Diterima!`** (polling tiap 3 detik ke `/api/payments/qris-status`), dan tombol **`Unduh QRIS`** otomatis memakai nominal unik tersebut.

## Hasil Verifikasi
- **`npx tsc --noEmit`:** lolos (`0` error).
- **`npx next build`:** lolos (`0` error).
- **Uji end-to-end pembayaran nyata (`Rp 1.174`):** **BERHASIL** (`status: "paid"` + notif Telegram masuk).
- **Uji browser UI/UX `/pos`:** menunggu verifikasi visual pasca-deploy.

## Status Git / Deploy
- Commit `4de70fd` (backend `QrisIntent` di Neon) sudah live & terverifikasi.
- Integrasi UI `/pos` + session auth `qris-intent` siap commit & push ke `origin/main`.
