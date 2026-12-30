# Setup Mini-Gateway GoBiz + Kode Unik (Rp 0 MDR)

Solusi konfirmasi QRIS otomatis **tanpa daftar Midtrans/Xendit** dengan membaca notifikasi pembayaran masuk di **HP Android GoBiz** lalu mengirimkannya ke webhook web Dua Carita Coffee.

> **Penting:** HP Android yang terpasang **GoBiz** harus tetap menyala, terhubung internet, dan tidak menonaktifkan notifikasi GoBiz / baterai hemat ekstrem untuk aplikasi MacroDroid.

## 1. Endpoint & Secret
- **Webhook URL:** `https://duacaritacoffee.netlify.app/api/payments/gobiz-webhook`
- **Header wajib:** `x-qris-secret: <GOBIZ_WEBHOOK_SECRET>`
  *(Otomatis memakai `TELEGRAM_WEBHOOK_SECRET` yang sudah ada di Netlify jika `GOBIZ_WEBHOOK_SECRET` tidak diisi terpisah.)*

## 2. Pengaturan di Aplikasi MacroDroid (Android)
1. Install **MacroDroid** dari Play Store & izinkan **Notification Access**.
2. Buat Macro baru → beri nama **`GoBiz QRIS Webhook`**.
3. **Trigger:**
   - Pilih **Device Events → Notification → Notification Received**.
   - Pilih aplikasi **GoBiz** (atau **GoPay Merchant**).
   - *(Opsional)* Filter teks mengandung `Rp` atau `QRIS`.
4. **Action:**
   - Pilih **Applications → HTTP Request**.
   - Method: **`POST`**
   - URL: `https://duacaritacoffee.netlify.app/api/payments/gobiz-webhook`
   - Content-Type: `application/json`
   - Header:
     - `x-qris-secret` = *(nilai secret dari Netlify / `.env.telegram.import`)*
   - Body (JSON):
     ```json
     {
       "title": "{not_title}",
       "text": "{notification}"
     }
     ```
5. Simpan & aktifkan Macro.

## 3. Cara Kerja Pencocokan Kode Unik
- Endpoint `POST /api/payments/qris-intent` membuat nominal unik sementara (berlaku 15 menit):
  - Contoh: order `Rp 15.000` → kode unik `37` → QRIS dikunci ke **`Rp 15.037`**.
- Data disimpan terpisah di **Netlify Blobs** (`qris-mini-gateway`, `ap-southeast-1`, `consistency: "strong"`) — **0 perubahan skema DB**.
- Saat GoBiz mengirim notifikasi masuk berisi `Rp15.037`:
  1. Webhook mencocokkan nominal dengan `amount/15037` (lock atomik `onlyIfMatch` mencegah double-process).
  2. Jika terhubung ke `orderId`, otomatis mencatat `Payment` (`method: "qris"`) di DB.
  3. Otomatis mengirim pesan konfirmasi **`✅ Pembayaran QRIS Terkonfirmasi Otomatis (GoBiz)`** ke grup Telegram Dua Carita Coffee.
- Status bisa dipantau real-time via `GET /api/payments/qris-status?expectedAmount=15037`.
