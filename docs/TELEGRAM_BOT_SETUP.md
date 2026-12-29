# Setup Bot Telegram AI — Dua Carita Coffee

Bot ini berjalan serverless di endpoint `/api/telegram/webhook` (tanpa VPS 24/7).
- **Data POS (`/stok`, `/omzet`, `/po`, AI Q&A):** 100% **read-only**.
- **Catatan Tim (`/belanja`, `/catat_order`, `/catatan_order`):** disimpan terpisah di **Netlify Blobs** (`telegram-bot-notes`, region `ap-southeast-1`) sehingga **tidak menyentuh** tabel keuangan/order/stok di Neon PostgreSQL.

## 1. Buat Bot di Telegram
1. Buka **@BotFather** di Telegram.
2. Kirim `/newbot`, beri nama & username (contoh: `duacaritabot`).
3. Simpan `TELEGRAM_BOT_TOKEN` yang diberikan (jangan di-commit ke Git atau dikirim di chat).
4. Tambahkan bot ke grup tim Dua Carita Coffee.

## 2. Ambil `chat_id` Grup
1. Kirim satu pesan di grup setelah bot masuk.
2. Buka di browser: `https://api.telegram.org/bot<TOKEN>/getUpdates`
3. Cari nilai `"chat":{"id":-100xxxxxxxxxx,...}` — itu `chat_id` grup (biasanya negatif).

## 3. Atur Environment Variables di Netlify
Masuk ke **Netlify Site → Site configuration → Environment variables**, lalu tambahkan:

| Nama Variable | Nilai |
| :--- | :--- |
| `TELEGRAM_BOT_TOKEN` | Token dari `@BotFather` |
| `TELEGRAM_BOT_USERNAME` | Username bot tanpa `@` (mis. `duacaritabot`) |
| `TELEGRAM_WEBHOOK_SECRET` | String acak rahasia (huruf/angka/`-`/`_`, minimal 24 karakter) |
| `TELEGRAM_ALLOWED_CHAT_IDS` | `chat_id` grup yang diizinkan (pisahkan koma jika lebih dari satu) |
| `GEMINI_API_KEY` | API key dari Google AI Studio |
| `GEMINI_MODEL` | *(opsional)* default `gemini-2.5-flash` |

> Setelah menambah env var, lakukan **redeploy** site agar runtime functions membaca nilai terbaru.

## 4. Daftarkan Webhook Telegram
Jalankan sekali (ganti `<TOKEN>`, `<DOMAIN>`, dan `<WEBHOOK_SECRET>`):

```bash
curl -X POST "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://<DOMAIN>/api/telegram/webhook",
    "secret_token": "<WEBHOOK_SECRET>",
    "allowed_updates": ["message"]
  }'
```

Untuk cek status webhook:
```bash
curl "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"
```

## 5. Daftar Perintah di Grup
- `/help` — tampilkan panduan
- `/stok` — cek bahan baku menipis & estimasi nilai stok
- `/omzet` — omzet hari ini & bulan ini (WIB)
- `/po` — daftar Pre-Order yang belum diambil
- `/belanja` — lihat daftar belanja aktif
- `/belanja tambah <item>` — tambah barang/bahan yang mau dibeli
- `/belanja selesai <no>` — tandai selesai
- `/belanja bersihkan` — hapus item selesai
- `/catat_order <detail>` — tambah catatan orderan sementara
- `/catatan_order` — lihat catatan orderan sementara
- `/catatan_order selesai <no>` — tandai catatan selesai
- `/catatan_order bersihkan` — hapus catatan selesai
- `@<username_bot> <pertanyaan atau instruksi>` — tanya AI Gemini atau catat pakai bahasa natural
