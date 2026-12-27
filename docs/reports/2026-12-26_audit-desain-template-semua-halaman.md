# Audit Desain "Template" di Seluruh Halaman Internal

- **Tanggal:** 2026-12-26
- **Status:** Audit saja (belum ada perubahan kode — menunggu diskusi & keputusan arah desain dari user)

## Hasil Scan Pola Template di 13 Halaman Internal

| Halaman | Baris | Kotak Border (`border-black/`) | `rounded-xl` | `rounded-lg` | `uppercase tracking-` | `shadow`/`gradient` |
|---|---:|---:|---:|---:|---:|---:|
| `/stock` | 2.827 | **81** | **93** | 25 | **12** | **23** |
| `/finance` | 1.767 | **40** | **46** | 28 | **11** | **17** |
| `/products` | 1.474 | **33** | **33** | 22 | 0 | 7 |
| `/po` | 1.073 | **33** | 5 | 38 | 0 | 3 |
| `/suppliers` | 836 | 28 | 6 | 30 | 0 | 5 |
| `/reports` | 742 | 17 | 15 | 5 | **13** | 2 |
| `/settings` | 748 | 18 | 5 | 27 | 0 | 4 |
| `/analytics` | 648 | 18 | 15 | 9 | 8 | 2 |
| `/bazaar-orders` | 612 | 14 | 0 | 0 | 7 | 2 |
| `/dashboard` | 611 | 16 | 1 | 1 | 4 | 2 |
| `/events` | 507 | 15 | 4 | 21 | 2 | 2 |
| `/vouchers` | 444 | 11 | 3 | 17 | 1 | 1 |
| `/customers` | 309 | 11 | 4 | 14 | 2 | 1 |

## 4 Penyebab Utama Semua Halaman Terasa "Template"
1. **Box soup (kotak di dalam kotak):** `stock` (81 kotak border), `finance` (40), `po` (33), `products` (33). Terlalu banyak border card bertumpuk dibanding garis pemisah tipis (`divide-y`) dan ruang kosong.
2. **Warna pelangi SaaS generik:** Campuran hitam pekat `#110D0D` + kartu `#191414` + badge hijau/amber/rose/biru/ungu/cyan di satu layar. Jauh dari palet disiplin **Dua Carita** (oxblood + krem + charcoal).
3. **Noise label `UPPERCASE` & badge berulang:** `reports` (13×), `stock` (12×), `finance` (11×), `analytics` (8×), `bazaar-orders` (7×).
4. **KPI card identik terlalu dominan:** Hampir setiap halaman membuka dengan deretan 3–6 kartu angka besar sebelum aksi/tabel utama.
5. **Temuan tambahan:** `/dashboard` dan `/bazaar-orders` **belum** ikut harmonisasi shape (`r-xl=1/0`, `r-lg=1/0`).

## Opsi Arah Desain Global (Untuk Didiskusikan)
- **Opsi A — Warm Paper & Oxblood (Terang, bersih, seperti buku/struk kafe):** latar krem hangat `#F6F1EA`, permukaan putih datar dengan garis tipis `divide-y` (buang border kotak bertumpuk), aksen utama `#5C110F`. Nyaman di booth siang hari.
- **Opsi B — Velvet Oxblood Dark (Gelap hangat khas IG):** ganti hitam abu pekat jadi maroon gelap hangat `#1A0A09` / `#25100F`, teks krem `#F5EDE8`, aksen garis tipis putih transparan.
- **Opsi C — Tetap ikut OS Light/Dark, tapi kurangi 60% box & badge:** fokus membuang *box soup*, mengganti warna pelangi ke palet terbatas (netral + `#5C110F` + merah/hijau hanya untuk status penting), dan menyederhanakan tabel/kartu.

## Prioritas Halaman Jika Disetujui
1. `/pos` (paling sering dipakai kasir)
2. `/stock` (paling ramai: 81 kotak border, 2.827 baris)
3. `/finance` (tanpa menyentuh data/logika keuangan)
4. `/dashboard` & `/bazaar-orders` (belum diselaraskan)
5. `/products`, `/po`, `/reports`, `/analytics`
