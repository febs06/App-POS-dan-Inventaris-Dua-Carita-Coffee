# Laporan Implementasi — Bot Telegram AI Dua Carita Coffee (`2026-12-29`)

- **Tanggal:** 2026-12-29
- **Judul Tugas:** Pembuatan Bot Telegram AI (Gemini Google AI Studio) untuk grup tim dengan akses POS read-only dan catatan tim (daftar belanja & catatan orderan sementara) di **Netlify Blobs**.

## Ringkasan Masalah / Tujuan
Menyediakan asisten AI grup di **Telegram** (resmi, tanpa VPS 24/7, menumpang webhook Next.js/Netlify) untuk rekan tim Dua Carita Coffee tanpa menyentuh atau mengubah data keuangan/order/stok di Neon PostgreSQL.

## Perubahan yang Dilakukan
- `package.json` & `package-lock.json` — tambah dependency `@netlify/blobs`.
- [telegram-notes.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/lib/telegram-notes.ts) — penyimpanan catatan tim (`belanja` & `order`) di Netlify Blobs (`telegram-bot-notes`, `consistency: "strong"`, `region: "ap-southeast-1"`). Satu blob per catatan dengan prefix per chat (`${kind}/${chatId}/${id}`) dan ID `crypto.randomUUID()`.
- [telegram-data.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/lib/telegram-data.ts) — query Prisma **100% read-only** (`findMany` & `count`) dalam zona waktu WIB (`Asia/Jakarta`) untuk `/stok`, `/omzet`, `/po`, dan konteks AI Gemini. Pembayaran bulanan dihitung dari `payment.paidAt >= startOfMonth`.
- [telegram-gemini.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/lib/telegram-gemini.ts) — REST client Gemini Google AI Studio (`gemini-2.5-flash` default) dengan output JSON terstruktur (`reply` / `add_belanja` / `add_order`), `thinkingConfig: { thinkingBudget: 0 }`, `maxOutputTokens: 1024`, dan timeout `15s`.
- [telegram-bot.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/lib/telegram-bot.ts) — verifikasi secret webhook (`crypto.timingSafeEqual`), whitelist `TELEGRAM_ALLOWED_CHAT_IDS`, command router (`/help`, `/stok`, `/omzet`, `/po`, `/belanja`, `/catat_order`, `/catatan_order`), dan handler AI mention dengan timeout `10s`.
- [route.ts](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/src/app/api/telegram/webhook/route.ts) — endpoint `POST /api/telegram/webhook` (`runtime = "nodejs"`, `dynamic = "force-dynamic"`). Mengabaikan `edited_message` dan chat di luar whitelist (HTTP `200`).
- [TELEGRAM_BOT_SETUP.md](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/docs/TELEGRAM_BOT_SETUP.md) — panduan setup `@BotFather`, `chat_id`, env var Netlify, dan `setWebhook`.

## Temuan / Catatan Data
- **0 perubahan skema DB & 0 mutasi DB Neon.** Seluruh query Prisma hanya `findMany` dan `count`.
- Catatan belanja & orderan sementara disimpan terpisah di Netlify Blobs, tidak pernah otomatis masuk ke `Order`, `CashRecord`, atau memotong stok.
- Perbaikan dari audit verifier subagent yang langsung diterapkan:
  1. `thinkingConfig: { thinkingBudget: 0 }` + `maxOutputTokens: 1024` agar thinking token Gemini 2.5 tidak memotong JSON.
  2. Timeout `fetch` pada Gemini (`15s`) & Telegram `sendMessage` (`10s`), serta guard `try/catch` agar error tidak memicu retry loop 500.
  3. Mengabaikan `edited_message` agar edit pesan command tidak menggandakan catatan.
  4. Scope prefix key Netlify Blobs per `chatId` (`${kind}/${chatId}/${id}`) + `crypto.randomUUID()` + re-check status `done`.
  5. Perhitungan pembayaran masuk bulanan di `/omzet` memakai `payment.paidAt >= startOfMonth` dan `prisma.order.count` untuk jumlah PO aktif sebenarnya.
  6. Menolak `/cmd@otherbot`, menolak `noteText` kosong dari AI, dan mewajibkan `/belanja tambah <item>` agar typo tidak membuat catatan nyasar.

## Hasil Verifikasi
- **`npx tsc --noEmit`:** lolos (`0` error).
- **`npx next build`:** lolos (`0` error; route `ƒ /api/telegram/webhook` terdaftar).
- **Verifier subagent (read-only audit):** seluruh temuan High & Medium selesai diperbaiki dan di-build ulang.
- **Uji browser UI/UX:** N/A (tidak ada perubahan halaman/UI frontend).
- **Uji live Telegram:** menunggu user membuat bot di `@BotFather`, mengisi env var di Netlify, dan menjalankan `setWebhook` sesuai [TELEGRAM_BOT_SETUP.md](file:///c:/Users/febri/.gemini/antigravity-ide/scratch/booth-pos-po/docs/TELEGRAM_BOT_SETUP.md).

## Status Git / Deploy
- **Live di `origin/main`:**
  - `f7d60ff` — webhook + bot commands + Netlify Blobs.
  - `4f63fa4` — `SECRETS_SCAN_OMIT_KEYS` di `netlify.toml` (fix false positive secrets scanner Netlify; 0 nilai secret di Git).
  - Fix Gemini: update default model `gemini-2.5-flash` → `gemini-3.5-flash-lite` (hapus `thinkingBudget: 0` yang ditolak `400` di 3.5 Flash-Lite), tambah command `/tanya` / `/ai`, dan ganti `@namabot` menjadi `@DuaCaritaCoffeeBot` di `/help`.
- **Uji live grup Dua Carita Coffee (`-5462088430`):** `/help`, `/stok` (`30` bahan, `3` menipis), `/omzet` (`Rp 995.000`, `37` order), dan `/belanja tambah susu UHT 2 karton` (Netlify Blobs) sudah **berhasil**.
