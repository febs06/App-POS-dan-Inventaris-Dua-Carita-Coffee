# Laporan Perubahan — Fase 3 (Menu Keuangan): Redesign Velvet Oxblood & Fix `/analytics` + `/dashboard`

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Perbaiki bug tanggal WIB, tahun dinamis `2027+`, fallback `avgHppRatio`, kontras chart Recharts dark mode pada `/analytics`, serta KPI `PO Belum Diambil`, tanggal WIB, stok menipis, `()` kosong, dan redesign **Velvet Oxblood** pada `/dashboard` (via `swarm`: `author` + `verifier` + QA browser desktop & mobile).

## Ringkasan Masalah / Tujuan
Menindaklanjuti audit [2026-12-27_audit-menu-keuangan.md](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/docs/reports/2026-12-27_audit-menu-keuangan.md):
- **`/analytics`:** range `"2026"` hardcoded (tidak ada `2027`), UTC date shift di tren harian, fallback `avgHppRatio = 0` saat `matchedRevenue === 0`, `fetchAnalytics` telan error `500`, `yearOrders` ambil relasi `items.product` tak terpakai, dan warna chart/legend `#5C110F` hampir tak terbaca di dark mode.
- **`/dashboard`:** KPI `PO Belum Diambil` terpotong di `5` (`slice(0, 5)` sebelum `.length`), bug UTC vs WIB `Omzet Hari Ini`, teks stok menipis `"<= 10 unit"` beda dengan rule API, `Bu Wiska ()` kosong, cache `sessionStorage` tanpa TTL, dan masih tema lama `rounded-[20px]`/`rounded-full`.

## Perubahan yang Dilakukan
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/analytics/route.ts): `Cache-Control: no-store`, range tahun dinamis + `availableYears` (mencakup **`2027`**), tanggal WIB (`Asia/Jakarta`) di `revenueTrend`, fallback global `avgHppRatio` saat `matchedRevenue === 0`, hapus relasi `items.product` di `yearOrders`, simpan metode bayar tak dikenal, dan palet chart kontras tinggi (`#F5C6C0`, `#34D399`, `#38BDF8`).
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/analytics/page.tsx): `cache: "no-store"` + banner error saat `!res.ok`, dropdown tahun dinamis (`2027+`), hapus import tak terpakai, redesign **Velvet Oxblood** (slim toolbar, hairline stat strip, underline tabs 1 baris), kontras Recharts dark (`CartesianGrid` `rgba(255,255,255,0.10)`, ticks `rgba(251,247,244,0.72)`, tooltip `#2B0707`, legend terang, seri putih/emerald/`#F5C6C0`), dan `interval={0}` + `tickFormatter` pada Chart 3 Event.
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/dashboard/page.tsx): `pendingPoCount = unfulfilledPO.length` terpisah dari `slice(0, 5)`, `getWibDateKey` (`Asia/Jakarta`), subjudul `"Berdasarkan stok minimum / resep"` + `maxProducible ?? stock`, hilangkan `()` kosong, TTL `30s` pada `dashboard_cache` + `cache: "no-store"`, dan redesign **Velvet Oxblood** (`0` `rounded-[20px]`).

## Temuan / Catatan Data
- **0 mutasi DB.**
- Catatan minor mobile (`390x844`): pada Chart 3 (`Perbandingan Omzet Antar Event Bazaar`) di `/analytics`, 7 label sumbu-X `interval={0}` mendatar saling bertumpuk di layar sempit `390px` (tabel lengkap tepat di bawah grafik tetap jelas & rapi; di desktop `1280px` seluruh 7 label tampil bersih).

## Hasil Verifikasi (QA Lengkap)
- **Swarm `verifier`:** **PASS** (hanya 3 file tersebut diubah, 0 mutasi DB).
- **`npx tsc --noEmit`:** Lolos (exit code `0`).
- **`npx next build`:** Lolos (exit code `0`, 40/40 static pages).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`):**
  - **`/analytics`:** Tinggi Tab 1 `1.849,5px` (desktop) / `2.840,3px` (mobile), Tab 2 `1.380,7px` / `1.621,3px`. Dropdown tahun memuat **`Tahun 2027`**. Seluruh 5 chart, legend, axis, dan tooltip kontras tajam; Bar 1 (`Non-Event /…`) tampil di desktop.
  - **`/dashboard`:** Tinggi `1.247,3px` (desktop) / `2.040,2px` (mobile). `PO Aktif (1)` menampilkan `Bu Wiska • 18 Des 2026` (0 `()` kosong), `Stok Menipis` menampilkan `"Berdasarkan stok minimum / resep"`, KPI `Omzet Hari Ini` berbasis WIB.
  - `0` horizontal overflow, `0` console/runtime error, `0` HTTP `>= 400` di kedua halaman.

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**
