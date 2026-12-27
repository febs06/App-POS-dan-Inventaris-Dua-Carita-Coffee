<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Workflow & Reporting Rules

1. **Gunakan `swarm` untuk pengerjaan proyek:**
   - Untuk tugas implementasi, perbaikan multi-file, atau audit + verifikasi, orkestrasi pekerjaan menggunakan `swarm` (dengan peran terpisah antara penulis kode, pembaca/peneliti, dan verifier).
   - Worker yang mengedit/build paralel gunakan `workspace: "share"`; worker pembaca/verifier gunakan `inherit`.
   - Setiap brief worker harus menyebutkan file yang dimiliki, kriteria selesai, dan langkah verifikasi.
   - *(Untuk pertanyaan singkat atau perubahan 1 baris yang trivial, tetap boleh ditangani langsung tanpa swarm agar efisien).*

2. **Selalu cek UI/UX setelah tambah/perbaiki fitur:**
   - Setiap selesai menambah atau memperbaiki fitur yang menyentuh tampilan, **wajib** lakukan pengecekan UI/UX langsung lewat browser (desktop dan/atau mobile viewport sesuai konteks).
   - Pastikan tidak ada overflow horizontal, teks terpotong, kontras buruk, layout berantakan, atau interaksi gagal. Catat hasil pengecekan UI/UX di file report.

3. **Selalu buat file report:**
   - Setiap kali menyelesaikan pekerjaan atau perubahan fitur/bug, **wajib** buat file laporan Markdown di folder `docs/reports/YYYY-MM-DD_<topik-singkat>.md`.
   - Format minimal laporan:
     - **Tanggal & Judul Tugas**
     - **Ringkasan Masalah / Tujuan**
     - **Perubahan yang Dilakukan** (daftar file + poin singkat)
     - **Temuan / Catatan Data** (jika menyentuh DB, stok, kas, atau konfigurasi)
     - **Hasil Verifikasi** (`npx tsc --noEmit`, `npm run build`, uji browser/manual)
     - **Status Git / Deploy** (lokal vs commit/push ke `main`)
   - Selalu cantumkan tautan `file:///` ke file report tersebut di jawaban akhir.

