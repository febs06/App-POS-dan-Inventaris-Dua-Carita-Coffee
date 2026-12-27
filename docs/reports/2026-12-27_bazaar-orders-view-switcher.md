# Laporan Perubahan — `/bazaar-orders` Tombol `View` Switcher (`List` / `Card`)

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Tambah tombol dropdown **`View`** ala File Manager pada `/bazaar-orders` untuk berganti antara tampilan **`List (Simpel)`** dan **`Card (Lengkap)`** (tersimpan di `localStorage`).

## Ringkasan Masalah / Tujuan
User meminta tombol `View` seperti di File Manager agar pengguna bisa memilih tampilan ringkas per baris (**`List (Simpel)`**) atau tampilan kartu 3 kolom lengkap dengan rincian item (**`Card (Lengkap)`**).

## Perubahan yang Dilakukan
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/bazaar-orders/page.tsx)
  - Tambah state `viewMode` (`"list" | "card"`, default `"list"`) & `isViewMenuOpen` dengan persistensi `localStorage` (`"bazaar_orders_view_mode"`).
  - Tambah tombol **`View`** di sebelah kolom pencarian (sejajar 1 baris di desktop & mobile `390x844`), membuka floating menu **Oxblood `#3f0e0b`** dengan indikator titik aktif (`List (Simpel)` / `Card (Lengkap)`).
  - Tambah render grid **`Card (Lengkap)`** frosted Oxblood (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4`) menampilkan kode order, waktu, badge status, pelanggan, event, daftar item + harga + catatan italic `#F5C6C0`, total, metode bayar inline, tombol `Selesai` (bila `diproses`), dan tombol `Struk`.

## Temuan / Catatan Data
- **0 mutasi DB / 0 perubahan API.**

## Hasil Verifikasi (QA Lengkap)
- **`npx tsc --noEmit`:** Lolos (exit code `0`).
- **`npx next build`:** Lolos (exit code `0`, 40/40 static pages).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`) pada `http://localhost:3000/bazaar-orders`:**
  - Search bar + tombol `View` sejajar **1 baris** di desktop (`w=256 + 90.35px`) & mobile (`w=254.45 + 90.35px`, `x+w=368.8px <= 390px`).
  - Menu floating Oxblood `#3f0e0b` terbuka rapi dengan dot aktif.
  - Mode **`Card (Lengkap)`**: grid 3 kolom (desktop) / 1 kolom (mobile), item + harga + catatan `#F5C6C0` + total + metode bayar + `Struk` lengkap.
  - **Persistensi `localStorage` teruji:** reload tetap di mode `Card (Lengkap)`, lalu dikembalikan ke default `List (Simpel)`.
  - `0` horizontal overflow, `0` clipped text, `0` console/runtime error, `0` HTTP `>= 400`.

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**
