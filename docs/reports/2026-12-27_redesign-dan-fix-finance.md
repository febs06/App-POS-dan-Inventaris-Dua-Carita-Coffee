# Laporan Perubahan — Fase 1 (Menu Keuangan): Redesign Velvet Oxblood & Fix `/finance`

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Hapus fallback angka palsu Sep/Agu 2026, perbaiki API `/api/cashflow` & `/api/rab`, tambah pagination Arus Kas, CSV `Blob`, redesign **Velvet Oxblood** (`list-row + Detail`), dan modal `#3f0e0b` sticky header/footer pada `/finance` (via `swarm`: `author` + `verifier` + QA browser desktop & mobile).

## Ringkasan Masalah / Tujuan
Menindaklanjuti audit [2026-12-27_audit-menu-keuangan.md](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/docs/reports/2026-12-27_audit-menu-keuangan.md): fallback saldo/RAB palsu hardcoded (`1075216`, `55000`, `1020216`, `14/9`, `15/9`, & pendana Agu 2026), tidak ada `Cache-Control: no-store`, `DELETE` error silent & `200 OK` saat ID kosong, `year: 2026` hardcoded, CSV `encodeURI` rusak pada `#`/`&`, tinggi Tab 1 **`26.438px` desktop / `27.433px` mobile** (407 baris tanpa pagination), tabel overflow bahkan di desktop, dan modal `#191414` tanpa sticky header/footer.

## Perubahan yang Dilakukan
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/cashflow/route.ts): `Cache-Control: no-store`, tie-breaker `createdAt: "asc"` di `GET`, allowlist `type` (`"MASUK"|"KELUAR"`), validasi `Number.isFinite` & `> 0` dan `Invalid Date`, serta `404` pada `DELETE` ID tidak ditemukan.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/rab/route.ts): `Cache-Control: no-store`, `availableMonths` dinamis (DB + tahun berjalan + **2027**), parse `year` dinamis dari string `month`, validasi `Number.isFinite` & `>= 0` pada `qty`/`unitPrice`, `P2025` → `404` pada `DELETE`.
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/finance/page.tsx)
  - Hapus seluruh angka & label fallback palsu; semua KPI & filter pendana murni dari data live API.
  - Tambah error `alert()` saat `!res.ok`, tanggal lokal WIB (`getLocalDateString()`), pre-fill `active_cashier` (`sessionStorage`/`localStorage`), export CSV `Blob` + `revokeObjectURL`, dropdown bulan RAB dinamis (`2027+`), dan tombol hapus selalu tampak di mobile.
  - **Velvet Oxblood:** slim 1-row toolbar (`CSV` + `Catat Kas`/`Item RAB`), hairline stat strip live, underline tabs 1 baris (`Arus Kas` / `RAB`), pagination default **50** baris terbaru (`Tampilkan 50 lagi` & `Semua (N)`), **list per baris + `Detail`** (0 scroll horizontal desktop & mobile).
  - Kedua modal (`Catat Kas` & `Item RAB`) → **Oxblood `#3f0e0b`** sticky `bg-black/20` header/footer, `[color-scheme:dark]` pada input tanggal, `DARK_OPTION_STYLE` pada semua `<option>`, 0 `rounded-full`.

## Temuan / Catatan Data
- **0 mutasi DB.**
- Saldo live terverifikasi: `Total Likuiditas: Rp 2.096.710` (`Kas Tunai: Rp 755.000`, `Saldo QRIS: Rp 1.341.710`).
- RAB live terverifikasi: `Total Anggaran: Rp 4.301.607` (`Realisasi: Rp 0`, `Rencana: Rp 4.301.607`).

## Hasil Verifikasi (QA Lengkap)
- **Swarm `verifier`:** **PASS** (hanya 3 file tersebut diubah, 0 mutasi DB).
- **`npx tsc --noEmit`:** Lolos (exit code `0`).
- **`npx next build`:** Lolos (exit code `0`, 40/40 static pages).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`) pada `http://localhost:3000/finance`:**
  - **Tinggi Tab 1 (`Arus Kas`):** Desktop `26.438px` → **`3.825,1px` (`-86%`)**, Mobile `27.433px` → **`5.694,8px` (`-79%`)** (50/407 baris default + `Tampilkan 50 lagi`).
  - **Tinggi Tab 2 (`RAB`):** Desktop `3.579,6px`, Mobile `5.501,4px`.
  - **Alignment desktop 100% identik** di Tab 1 & Tab 2 (`Detail x=1126.09px`, `Hapus x=1203.60px`); 0 horizontal scroll.
  - Tab mobile `Arus Kas` / `RAB` sejajar **1 baris** (`y=302.98px`).
  - Modal `Catat Kas` & `Item RAB`: frame `#3f0e0b`, sticky header/footer selalu terlihat tanpa scroll, dropdown bulan sudah memuat **Januari 2027 – Desember 2027**.
  - `0` horizontal overflow, `0` clipped text, `0` console/runtime error, `0` HTTP `>= 400`.

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**
