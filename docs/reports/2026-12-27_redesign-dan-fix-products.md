# Laporan Perubahan — Fase 1: Redesign Velvet Oxblood & Perbaikan Bug `/products`

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Perbaikan bug API/HPP/UI dan redesign `/products` ke standar **Velvet Oxblood** (list per baris + tombol `Detail`, modal `#3f0e0b` sticky header/footer) — via `swarm`: `author` + `verifier` + QA browser desktop & mobile.

## Ringkasan Masalah / Tujuan
Menindaklanjuti audit [2026-12-27_audit-stock-dan-products.md](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/docs/reports/2026-12-27_audit-stock-dan-products.md): stale `Cache-Control` pada API katalog, `DELETE` tanpa proteksi FK `P2003` & silent error di UI, `PUT` resep tanpa `$transaction`, `maxProducible` salah saat `amount <= 0`/bahan hilang, prefix ganda `Rp Rp`, harga/cost `0` tertimpa, HPP tampil dari `v.cost` tersimpan (bukan `calculatedHpp`), tabel 9 kolom overflow di mobile, dan modal `#191414` tanpa sticky header/footer.

## Perubahan yang Dilakukan
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/products/route.ts)
  - `GET`: `Cache-Control: no-store`; `maxProducible = 0` bila bahan hilang atau `amount <= 0`.
  - `POST`/`PUT`: validasi `Number.isFinite` (`400`), default varian Botol pakai `parsedStock`, dan `PUT` dibungkus `prisma.$transaction`.
  - `DELETE`: tangkap `P2003` → `409` pesan ramah bahasa Indonesia.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/categories/route.ts)
  - `GET`: `Cache-Control: no-store`.
  - `DELETE`: cek `prisma.product.count` & tangkap `P2003` → `409` pesan ramah.
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/products/page.tsx)
  - Fix prefix ganda `Rp Rp`, penanganan nilai `0` (`Number.isFinite`), alert error saat `DELETE` gagal, teks upload `maks. 10MB`, hapus dead state `autoCalcCost`.
  - Tampilkan `{v.packaging} {v.size}` dan **HPP live (`calculatedHpp`)** untuk `HPP` & `Margin` (dengan tanda `*` + tooltip bila beda dari `v.cost` tersimpan).
  - Redesign **Velvet Oxblood**: slim 1-row toolbar, hairline stat strip (`Total Menu`, `Aktif`, `Kategori`), underline tabs, filter/search ramping dengan `DARK_OPTION_STYLE`, **list per baris + `Detail` toggle** (0 scroll horizontal tabel di mobile), dan tab kategori seragam.
  - Modal Product & Category → **Oxblood `#3f0e0b`** dengan sticky `bg-black/20` header/footer, resep mobile 2 baris agar `gram`/`ml` tidak terpotong, 0 `rounded-full`.

## Temuan / Catatan Data
- **0 mutasi DB.**
- Catatan minor mobile (`390x844`): teks rentang harga panjang (mis. `Rp 13.000 – Rp 55.0...`) terpotong elipsis ringan karena sebaris dengan badge `Siap`, `Detail`, `Edit`, `Hapus`.

## Hasil Verifikasi (QA Lengkap)
- **Swarm `verifier`:** **PASS** (hanya 3 file tersebut diubah, 0 mutasi DB).
- **`npx tsc --noEmit`:** Lolos (exit code `0`).
- **`npx next build`:** Lolos (exit code `0`, 40/40 static pages).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`) pada `http://localhost:3000/products`:**
  - Tinggi halaman: Desktop `1.171px` → **`813.4px`**, Mobile `1.371px` → **`1.259.3px`** (0 horizontal scroll tabel).
  - Kolom desktop sejajar presisi (`Siap` `935.3px`, `Aktif` `986.3px`, `Detail` `1059px`, `Edit` `1136.5px`).
  - `Detail` (`Aren Latte`): `{packaging} {size}`, kapasitas porsi, `Harga`, `HPP` live, `Margin` tampil rapi tanpa scroll horizontal.
  - Modal `Edit Menu Produk` & `Tambah Menu`: frame `#3f0e0b`, sticky header/footer (`Simpan Menu` terlihat di `y=711.6px` desktop / `y=754.2px` mobile), `0` `Rp Rp`, `maks. 10MB`, baris resep mobile **0 clipping**.
  - `0` horizontal overflow, `0` console/runtime error, `0` HTTP `>= 400` (`50/50` request sukses).

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**
