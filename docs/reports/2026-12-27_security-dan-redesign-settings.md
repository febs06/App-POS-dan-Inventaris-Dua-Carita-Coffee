# Laporan Perubahan — Fase 1 (Menu Pengaturan): Keamanan API & Redesign `/settings`

- **Tanggal:** 2026-12-27
- **Judul Tugas:** Tutup celah keamanan autentikasi/role pada `/api/employees` (`GET`/`POST`/`PUT`) & `/api/settings` (`POST`), ganti `new PrismaClient()` ke singleton `@/lib/prisma`, dan redesign `/settings` ke standar **Velvet Oxblood** (`#3f0e0b` modal sticky) — via `swarm`: `author` + `verifier` + QA browser desktop & mobile.

## Ringkasan Masalah / Tujuan
Menindaklanjuti audit [2026-12-27_audit-menu-pengaturan.md](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/docs/reports/2026-12-27_audit-menu-pengaturan.md):
- `GET`/`POST`/`PUT /api/employees` dapat diakses tanpa login (`sessionUser === null`), membuka celah pembacaan daftar staf dan pembuatan/reset akun `OWNER`.
- `POST /api/settings` tanpa pengecekan auth/role, dan file membuat instance `new PrismaClient()` baru.
- UI `/settings` masih dark charcoal `#191414`, tabel staf overflow di mobile, modal non-Oxblood.

## Perubahan yang Dilakukan
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/employees/route.ts): tambah helper `requireOwnerOrManager()` (cookie `session_token` + `verifySessionToken`) di `GET`, `POST`, dan `PUT` (`401` bila belum login, `403` bila bukan `OWNER`/`MANAGER`); `Cache-Control: no-store`; normalisasi email + validasi format di `PUT`; `P2002` → `409`, `P2025` → `404`; `pin`/`pinHash` tetap di-exclude.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/settings/route.ts): ganti `new PrismaClient()` → singleton `@/lib/prisma`; `GET` tetap publik + `Cache-Control: no-store`; `POST` wajib auth `OWNER`/`MANAGER` (`401`/`403`).
- [page.tsx](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/settings/page.tsx): redesign **Velvet Oxblood** (slim toolbar, underline tabs 1 baris `Profil Toko` / `Staf (N)`, kartu frosted `#1C0505/65`, list staf per baris tanpa scroll horizontal mobile, inline error banner + `Coba Lagi` saat `!res.ok`, modal `#3f0e0b` sticky header/footer + `DARK_OPTION_STYLE`, `0` `rounded-full`).

## Temuan / Catatan Data
- **0 mutasi DB.**
- **Catatan login:** jika browser hanya memiliki `active_cashier` di storage tanpa cookie `session_token`, `/api/employees` kini akan mengembalikan `401` sampai pengguna login ulang via `/login` (sesuai standar keamanan).

## Hasil Verifikasi (QA Lengkap)
- **Swarm `verifier`:** **PASS** (hanya 3 file tersebut diubah, 0 mutasi DB).
- **`npx tsc --noEmit`:** Lolos (exit code `0`).
- **`npx next build`:** Lolos (exit code `0`, 40/40 static pages).
- **QA Browser Desktop (`1280x800`) & Mobile (`390x844`) pada `http://localhost:3000/settings`:**
  - `GET /api/settings` → **`200 OK`**.
  - `GET /api/employees` → **`401 Unauthorized`** (sesuai harapan keamanan tanpa cookie sesi; banner inline + `Coba Lagi` tampil bersih tanpa crash).
  - Underline tabs mobile **1 baris** (`y=194.1px`, `h=37.6px`, `w=176.4px`).
  - Tab 1 (`Profil Toko`): Desktop `800px`, Mobile `1.249,9px`; Tab 2 (`Staf`): Desktop `800px`, Mobile `880,8px`.
  - Modal `+ Tambah Staf`: frame `#3f0e0b`, sticky header/footer `bg-black/20`, `Simpan Karyawan` putih solid.
  - `0` horizontal overflow, `0` console/runtime error.

## Status Git / Deploy
- **Lokal (belum di-commit / belum di-push ke `origin/main`).**
