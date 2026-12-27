# Laporan Perubahan — Redesign Velvet Oxblood & Perbaikan Bug `/po`

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Audit menyeluruh, perbaikan 5 bug, redesign **Velvet Oxblood list-row + tombol `Detail`**, dan penyelarasan modal `Input Order PO Baru` & `Catat Pelunasan PO` ke **Oxblood `#3f0e0b`** dengan sticky header/footer pada `/po` (via `swarm`: `author` + `verifier`, diikuti QA browser lengkap desktop & mobile).

## Ringkasan Masalah / Tujuan
Audit awal `/po` menemukan:
1. **Duplikasi item:** tutup lalu buka ulang modal `Input Order PO Baru` menggandakan item (`Rp 55.000` → `Rp 110.000`) karena `handleAddItem()` dipanggil tanpa guard.
2. **Urutan terbalik:** `sort=asc` menaruh pesanan Sep 2026 di paling atas, sedangkan pesanan aktif/belum lunas terbaru (Des 2026) berada di paling bawah.
3. **Bug form kecil:** `cashierName` hanya membaca `localStorage` (lupa `sessionStorage`), dan input `qty` belum di-clamp minimal `1`.
4. **Tampilan data kosong:** pelanggan tanpa WA menampilkan `()`, dan `PO-260929-3098` (Naura) tidak menampilkan keterangan item kosong.
5. **Visual & kepadatan:** tema lama charcoal `#191414`, 47/48 kartu terpisah membuat tinggi halaman **`6.816px` (desktop)** / **`14.405px` (mobile)**; modal PO belum sticky header/footer (tombol simpan di luar layar `1280x800`), dan toggle mobile membungkus 2 baris.

## Perubahan yang Dilakukan
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/po/page.tsx)
  - **Perbaikan bug:**
    - Reopen guard: `if (poItems.length === 0) handleAddItem(); setIsNewPoOpen(true);`.
    - Urutan default diubah dari `sort=asc` → **`sort=desc`** (terbaru di atas).
    - `cashierName`: `sessionStorage.getItem("active_cashier") || localStorage.getItem("active_cashier")`.
    - `qty` di-clamp `Math.max(1, parseInt(String(value), 10) || 1)`.
    - Guard nomor WA kosong (hilangkan `()` kosong) + fallback italic *`Belum ada rincian item`* di panel `Detail`.
  - **Redesign Velvet Oxblood:**
    - Kanvas full-bleed radial gradasi `#5E1210 → #340908 → #210505` (seragam `/pos` & `/bazaar-orders`).
    - Slim 1-row toolbar (`Pre-Order (PO)` + tombol putih solid `Input PO Baru`).
    - 1 hairline stat strip tanpa kotak individual (`Total PO`, `Aktif`, `Belum Lunas`, `Omzet PO`).
    - Filter & search ramping dengan `DARK_OPTION_STYLE` (`#2B0707`/`#FBF7F4`) pada seluruh `<option>`.
    - Daftar **list per baris ringkas** di 1 kontainer frosted (`bg-[#1C0505]/65 divide-y divide-white/10`) + tombol **`Detail`** (expand/collapse rincian lengkap & tombol aksi: status select, `Selesai`, `Pelunasan`, `Batalkan`, `Hapus`).
    - Modal **`Input Order PO Baru`** & **`Catat Pelunasan PO`** diselaraskan ke **Oxblood `#3f0e0b`**, `bg-black/20` sticky header & sticky footer (`<form className="flex flex-col flex-1 min-h-0">`), `[color-scheme:dark]` pada `datetime-local`, toggle mobile 1 baris (`Kontak`/`+ Baru`, `DP`/`Lunas`/`Nanti`), dan 0 `rounded-full` tersisa.

## Temuan / Catatan Data
- **0 mutasi DB / 0 perubahan API.**
- Ringkasan stat strip live: `TOTAL PO: 48 order`, `AKTIF: 1`, `BELUM LUNAS: 1`, `OMZET PO: Rp 3.087.000`.
- Catatan minor non-blocking: dev HUD mencatat beberapa `net::ERR_ABORTED` awal pada `/api/events` & `/api/products?activeOnly=true` saat mount/reload cepat dev-mode, namun fetch final seluruhnya `200 OK`.

## Hasil Verifikasi (QA Lengkap)
- **Swarm `verifier`:** **PASS** (hanya `src/app/po/page.tsx` diubah, 0 mutasi DB, seluruh 5 bug fix & design tokens terverifikasi).
- **`npx tsc --noEmit`:** Lolos (exit code `0`).
- **`npx next build`:** Lolos (exit code `0`, 40/40 static pages).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`) pada `http://localhost:3000/po`:**
  - **Tinggi halaman turun drastis:** Desktop `6.816px` → **`3.177px` (`-53%`)**, Mobile `14.405px` → **`4.480px` (`-69%`)**.
  - Urutan terbaru di atas (`PO-261222-1706`, `PO-261218-8216`); `0` tanda kurung `()` kosong.
  - Tombol **`Detail`** expand/collapse mulus; `PO-260929-3098` menampilkan *`Belum ada rincian item`*; tidak ada ikon tong sampah orphan di mobile.
  - Modal **`Input Order PO Baru`**: frame `#3f0e0b`, sticky header & footer (`Batal` + `Simpan Order PO` langsung terlihat di `1280x800`), toggle mobile `Kontak`/`+ Baru` & `DP`/`Lunas`/`Nanti` **1 baris**, dan uji buka→tutup→buka ulang tetap **1 item** (`Subtotal: Rp 55.000`).
  - Modal **`Catat Pelunasan PO`** (`PO-261218-8216`): frame `#3f0e0b`, kontras tajam, tombol putih solid `Konfirmasi Lunas`.
  - Modal **`Invoice / WA`** (`ReceiptModal`): frame `#3f0e0b`, kertas thermal putih bersih, tombol 1 baris di desktop & mobile.
  - `0` horizontal overflow, `0` console/runtime error, `0` HTTP error `>= 400`.

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**

## Pembaruan Lanjutan — Perataan Vertikal Badge Status & Pembayaran
- User melaporkan badge `Selesai` dan `Lunas` belum lurus vertikal antar baris karena lebar teks badge dan nominal harga (`Rp 15.000` vs `Rp 1.500.000`) berbeda.
- **Perbaikan di [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/po/page.tsx):** lebar tetap pada badge status (`w-[84px]` desktop / `w-[66px]` mobile), badge pembayaran (`w-[90px]` desktop / `w-[78px]` mobile), kolom item (`w-14`), dan kolom harga (`md:w-[104px]`) dengan `text-center` / `text-right`.
- **Hasil QA:**
  - `npx tsc --noEmit`: lolos (exit code `0`).
  - **Desktop (`1280x800`):** seluruh baris 1–5 + `PO-261127-6742` (`Rp 1.500.000`) sejajar tepat di `x = 698.03px` (status), `x = 790.03px` (pembayaran), tepi kanan harga `1064.03px`.
  - **Mobile (`390x844`):** seluruh baris sejajar tepat di `x = 204.00px` (status) dan `x = 274.00px` (pembayaran).
  - `0` overflow, `0` badge terpotong, `0` console/runtime/API error.
