# Agenda Diskusi Tim — Senin, 28 Desember 2026

Catatan pembahasan untuk evaluasi akhir tahun 2026 dan rencana awal 2027 **Dua Carita Coffee**.

---

## 1. Operasional & Stok (Prioritas Terdekat)
- **Restock data bahan baku di sistem:**
  - `Air Demineral` di DB saat ini tercatat **`593 ml`** (membatasi `Botol 1.000 ML` jadi 1 botol dan `Botol 250 ML` jadi 4–5 botol).
  - `Gula Pasir` tercatat **`185 g`** (membatasi `Heavenly Matcha` Cup Reguler jadi 7 cup).
- **Review fitur baru `Stok Produk Jadi` otomatis per varian:**
  - Sudah diperbaiki di lokal (`/stock` → tab `Stok Produk Jadi`), lengkap dengan bahan pembatas dan dropdown varian untuk penyesuaian manual.
  - Putuskan: langsung `commit` & `push` ke live Netlify atau ada revisi tambahan dari Revan?
- **Closing akhir tahun 2026:**
  - Update hasil **Stock Opname** penutup (dari tim yang memegang stok).
  - Review 50 item `RAB` (Mei–September 2026) yang masih berstatus `PLANNED`.
  - Cek & samakan nama menu `Matcha Latte` → **`Heavenly Matcha`** di desain Canva *Price List*.
  - Pastikan jadwal *launching* **`Midnight Choco`** (kapan didaftarkan ke POS).

## 2. Domain, Struktur Web & SEO
- **Budget domain custom:**
  - Pilih ekstensi & registrar: `.com` (~Rp 150rb–200rb/thn), `.id` (~Rp 200rb–250rb/thn), atau `.my.id` (~Rp 15rb–30rb/thn).
  - Catatan: **belum perlu VPS** (Netlify + Neon gratis masih sangat cukup).
- **Struktur web internal vs landing page:**
  - Tetap **1 repo & 1 DB** (tidak dobel maintenance).
  - Pilih tetap pakai `/login` → `/pos` atau pisah subdomain `pos.duacaritacoffee.com`.
- **Visibilitas pencarian (Google):**
  - Pasang link website di bio Instagram `@duacaritacoffee`.
  - Daftar **Google Business Profile (Google Maps)** gratis + siapkan **Google Search Console** (`sitemap.ts`, `robots.ts`, meta SEO, JSON-LD).

## 3. Rencana & Prioritas Awal 2027
- **Customer Auth + Self-Order:** Kapan mulai dikerjakan agar pelanggan bisa pesan langsung tanpa WA manual (nyambung ke **QRIS Dinamis** yang sudah jalan di Jago/DANA/GoPay/BCA).
- **Wedding Package (Bronze 300 / Silver 600 / Gold 1.150 cups):** Kunci simulasi HPP, margin, dan harga jual *Early Bird*.
- **Peralatan booth (opsional):** Apakah perlu bikin layar pembeli QRIS Dinamis DIY?
  - Rakit sendiri (ESP32 Type-C + TFT 2.8" non-touch + jumper): ~**Rp 164rb–188rb** (belum ongkir & kabel data).
  - All-in-one (CYD 2.8" + casing): **Rp 270rb**.
- **Alat kerja tim:** Tetap pakai **WA grup** untuk komunikasi cepat hari-H; mulai pakai **Notion gratis** untuk SOP resep, jadwal konten, dan arsip event (belum perlu Slack).
- **Bot / AI Agent (parkir dulu):** Apakah di 2027 butuh bot notif internal Telegram (cek stok/omzet otomatis).

## 4. Keputusan Cepat yang Harus Keluar Hari Senin
- [ ] Setuju `commit` & `push` perbaikan `/stock` + cleanup folder ke `main`?
- [ ] Jadwal restock & finalisasi Stock Opname akhir tahun.
- [ ] Keputusan beli domain (`.com` / `.id` / `.my.id`) & nama domain final.
- [ ] Prioritas Q1 2027: **Customer Auth**, **Wedding Package HPP**, atau **SEO + Google Maps** dulu?
