# Laporan Perubahan — `/bazaar-orders` List Per-Baris + Tombol `Detail` & Struk Oxblood `#3f0e0b`

- **Tanggal:** 2026-12-26
- **Judul Tugas:** Ubah daftar pesanan `/bazaar-orders` menjadi **list per baris ringkas dengan tombol `Detail`** (expand/collapse), dan selaraskan frame modal **`ReceiptModal`** ke tema **Oxblood `#3f0e0b`** (via `swarm`: `author` + `verifier`, diikuti QA browser desktop & mobile).

## Ringkasan Masalah / Tujuan
1. User meminta daftar pesanan pada `/bazaar-orders` diubah menjadi **per baris** agar lebih ringkas, serta menambahkan **tombol `Detail`** untuk melihat rincian pesanan dengan jelas.
2. Frame luar `ReceiptModal` (Struk Kasir Booth) sebelumnya masih memakai warna gelap biru/slate (`bg-slate-900`), belum selaras dengan tema Oxblood `#3f0e0b` di `/pos` dan `/bazaar-orders`.

## Perubahan yang Dilakukan
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/bazaar-orders/page.tsx)
  - Ganti grid kartu 3 kolom menjadi **1 kontainer list frosted Oxblood tunggal** (`bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10`).
  - Tambah state `expandedOrderId` dan tombol **`Detail`** (`ChevronDown` berputar + `aria-expanded`).
  - **Desktop (`md+`):** 1 baris rapi (kode order/waktu/pelanggan/event, `{itemCount} cup` + metode inline + badge status, total putih tebal + `Detail` + `Selesai` jika `diproses` + `Struk`).
  - **Mobile (`390x844`):** 2 sub-baris kompak (kode + pelanggan + badge status; total + metode + cup + `Detail` + `Selesai` opsional + ikon `Struk`).
  - **Panel rincian (`Detail`):** `bg-black/25 border-t border-white/10` menampilkan timestamp, pelanggan, event/lokasi, daftar item + harga, serta catatan italic `#F5C6C0`.
- [ReceiptModal.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/components/ReceiptModal.tsx)
  - Frame luar modal diselaraskan ke **Oxblood `#3f0e0b`** (`border-white/15 rounded-xl shadow-[0_30px_80px_rgba(0,0,0,0.6)]`), backdrop `bg-black/70 backdrop-blur-xs`.
  - Header & footer memakai `bg-black/20 border-white/15`, ikon cek `text-emerald-300`, judul `#FBF7F4`.
  - Area preview membungkus kertas struk thermal 58mm putih bersih (`#printable-receipt`) di dalam `bg-black/15 p-4` tanpa mengubah CSS cetak `@media print`.
  - Footer: **`Cetak Struk`** putih solid (`text-[#4C0908] font-bold rounded-lg whitespace-nowrap`) dan **`Kirim WhatsApp`** (`bg-emerald-600 hover:bg-emerald-500 rounded-lg whitespace-nowrap`).

## Temuan / Catatan Data
- **0 mutasi DB / 0 perubahan API.**
- Catatan minor non-blocking dari `verifier`: `ReceiptModal.tsx:170` memakai inline `style={{ backgroundColor: "#3f0e0b", color: "#FBF7F4" }}` yang memiliki spesifisitas lebih tinggi daripada `print:bg-white print:text-black` — `#printable-receipt` tetap putih murni, tetapi jika mencetak dengan opsi *Background graphics* aktif, inline style bisa dihapus agar frame luar ikut putih.

## Hasil Verifikasi (QA Lengkap)
- **Swarm `verifier`:** **PASS** (hanya `src/app/bazaar-orders/page.tsx` dan `src/components/ReceiptModal.tsx` diubah, 0 mutasi DB).
- **`npx tsc --noEmit`:** Lolos (exit code `0`).
- **`npx next build`:** Lolos (exit code `0`, 40/40 static pages).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`) pada `http://localhost:3000/bazaar-orders`:**
  - Daftar pesanan tampil rapi per baris di 1 kontainer frosted tunggal (desktop 1 baris, mobile 2 sub-baris kompak).
  - Tombol **`Detail`** (`DIR-261208-7899`) lolos uji expand & collapse (menampilkan timestamp `8 Des 2026, 13.04`, pelanggan, `ACC FEST 2026 (IKOPIN)`, `1x Dua Carita Signature` `Rp 10.000`, `Catatan: Cup Reguler • extra sugar`).
  - Modal **`Struk` (`ReceiptModal`)** terverifikasi berwarna **Oxblood `#3f0e0b`** (`rgb(63, 14, 11)`), header/footer `bg-black/20`, kertas thermal putih bersih & terbaca, serta tombol `Cetak Struk` & `Kirim WhatsApp` sejajar **1 baris** di mobile `390x844` (`155.6×36px`).
  - 0 horizontal overflow, 0 teks terpotong, 0 console/runtime error, API (`/api/shell`, `/api/events`, `/api/orders`, `/api/settings`) `200 OK`.

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**
