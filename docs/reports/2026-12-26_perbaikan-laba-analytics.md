# Laporan Perubahan — Perbaikan Perhitungan Laba & Margin `/analytics`

- **Tanggal:** 2026-12-26
- **Judul Tugas:** Perbaiki perhitungan `Laba` di kartu `TOTAL OMZET` dan tambahkan rincian `Laba` & `Margin %` per event/kegiatan pada `/analytics` (dikerjakan lewat `swarm`: `author` + `verifier`, tanpa mengubah DB).

## Ringkasan Masalah / Tujuan
Sebelumnya angka `Laba` pada `/analytics` menampilkan `Rp 3.157.922` (`22%` dari omzet `Rp 14.365.000`), sehingga beberapa event tampak rugi besar (mis. `MOKAZAR`, `CONEXT`, `PRABASWARA`, `Bazar PMI`). Penyebabnya:
1. 114 `OrderItem` tanpa `variantId` fallback ke `Product.cost` (HPP **Botol 1.000 ML** `Rp 24.841–36.652`), bukan varian Cup Reguler (`Rp 6.072–9.240`).
2. 26 `OrderItem` historis lump-sum (`Dua Carita Signature` harga `Rp 15.000`–`Rp 1.500.000`) tidak cocok ke 1 varian.
3. 92 order aktif (`Rp 2.921.000`) tanpa `OrderItem` dihitung bermodal `Rp 0`.

## Perubahan yang Dilakukan
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/analytics/route.ts)
  - Ambil `productVariant` beserta `ingredients.rawMaterial`; hitung HPP resep live (`amount × rawMaterial.costPerUnit`), fallback ke `variant.cost` bila varian tanpa resep.
  - Klasifikasi setiap order/item aktif (tanpa fallback ke `Product.cost`):
    - **P1 (122 item):** `variantId` cocok.
    - **P2 (88 item):** `variantId` null → cocokkan `productId + price` (prioritas `Cup` jika seri).
    - **P3 (26 item lump-sum):** masukkan ke `estimatedRevenue`.
    - **P4 (92 order tanpa item):** masukkan ke `estimatedRevenue`.
  - Hitung `avgHppRatio = matchedCost / matchedRevenue`, terapkan untuk `estimatedCost = estimatedRevenue * avgHppRatio`. Diskon tetap mengurangi laba (`grossProfit = totalRevenue - totalCost`).
  - Tambahkan field baru pada `summary` (`totalCost`, `profitMarginPct`, `hasEstimatedCost`, `estimatedRevenue`, `matchedRevenue`, `avgHppRatioPct`) dan `eventComparison[]` (`cost`, `profit`, `marginPct`, `hasEstimatedCost`) tanpa menghapus field lama.
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/analytics/page.tsx)
  - Kartu `TOTAL OMZET` menampilkan `Laba: Rp 6.499.465 (45.2%)` dan teks bantuan *"Termasuk estimasi HPP (data lama tanpa rincian item)"*.
  - Section `3. Perbandingan Omzet Antar Event Bazaar`: Tooltip diperkaya (Omzet, Modal/HPP, Laba, Margin %, tanda `*est.`) + tabel responsif Oxblood (`overflow-x-auto`) di bawah grafik.
  - Label `this_month` / `last_month` pada dropdown `Rentang Waktu` dibuat dinamis via `Intl.DateTimeFormat("id-ID")`.

## Temuan / Catatan Data
- **0 mutasi DB.** Seluruh perubahan murni logic & tampilan; DB Neon tidak disentuh.
- Rekonsiliasi terhadap backup lokal `backups/backup_2026-12-26_204257.json`:
  - `totalRevenue`: `Rp 14.365.000` | `totalDiscount`: `Rp 240.000`
  - `matchedRevenue`: `Rp 7.691.000` | `matchedCost`: `Rp 4.141.994` (`avgHppRatio`: `53.9%`)
  - `estimatedRevenue`: `Rp 6.914.000` | `estimatedCost`: `Rp 3.723.540`
  - Rekonsiliasi: `matchedRevenue + estimatedRevenue = 14.605.000 == totalRevenue + totalDiscount` (selisih `0`)
  - `totalCost`: `Rp 7.865.535` | **`grossProfit`: `Rp 6.499.465` (`45.2%`)**
- Rincian per event (0 event rugi):
  - `Non-Event / PO Lepas` (179): rev `Rp 10.117.000` | HPP `Rp 5.419.329` | laba `Rp 4.697.671` (`46.4%`, `*est.`)
  - `MOKAZAR` (5): rev `Rp 1.368.000` | HPP `Rp 795.322` | laba `Rp 572.678` (`41.9%`)
  - `Bazar PMI` (34): rev `Rp 926.000` | HPP `Rp 507.754` | laba `Rp 418.246` (`45.2%`, `*est.`)
  - `PRABASWARA` (2): rev `Rp 828.000` | HPP `Rp 496.203` | laba `Rp 331.797` (`40.1%`)
  - `Bazar Excpo` (30): rev `Rp 434.000` | HPP `Rp 250.826` | laba `Rp 183.174` (`42.2%`)
  - `ACC FEST 2026` (26): rev `Rp 386.000` | HPP `Rp 221.968` | laba `Rp 164.032` (`42.5%`)
  - `CONEXT` (17): rev `Rp 306.000` | HPP `Rp 174.133` | laba `Rp 131.867` (`43.1%`)
- Catatan edge-case minor (non-blocking): jika rentang tanggal tertentu hanya berisi order tanpa rincian item (`matchedRevenue === 0`), `avgHppRatio` fallback ke `0`.

## Hasil Verifikasi
- **Swarm `verifier`:** **PASS** (diff read-only, 0 mutasi DB, rekonsiliasi angka 0 selisih).
- **`npx tsc --noEmit`:** Lolos (exit code `0`).
- **`npx next build`:** Lolos (exit code `0`, 40/40 static pages).
- **Uji Browser Desktop (`1280x800`) & Mobile (`390x844`) pada `http://localhost:3000/analytics`:**
  - Kartu `TOTAL OMZET` menampilkan `Rp 14.365.000`, `Laba: Rp 6.499.465 (45.2%)`, dan teks bantuan estimasi.
  - Dropdown bulan dinamis menampilkan `Bulan Ini (Desember 2026)` & `Bulan Lalu (November 2026)`.
  - Bar chart & tabel 7 event ter-render rapi; semua laba positif (`40.1%–46.4%`).
  - Mobile `390x844`: horizontal scroll hanya di dalam wrapper tabel, 0 page-level overflow.
  - 0 console error, 0 runtime error, 0 failed network request.

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**
