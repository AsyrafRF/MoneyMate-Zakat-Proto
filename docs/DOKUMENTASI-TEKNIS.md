# Dokumentasi Teknis — MoneyMate Zakat v1.0.0

## 1. Arsitektur

Aplikasi satu halaman (SPA) statis. **Tidak ada backend, tidak ada bundler** pada saat dipakai.

```
index.html ──► css/tailwind.css (hasil build) + css/app.css (font, cetak)
           ──► js/vendor/vue.global.prod.js  (Vue 3.5.13, build global + compiler)
           ──► js/zakat.js   (logika murni, window.MMZ; juga module.exports untuk Node)
           ──► js/app.js     (createApp: state, computed, aksi, persistensi)
                         │
                         ▼
          localStorage  'moneymate-zakat:v1'   (data + pengaturan, dibagi antar tab)
          sessionStorage'moneymate-zakat:role' (peran aktif, per tab)
```
* **Vue "global build" dengan template di DOM** (di dalam `#app`) — dikompilasi di browser saat dimuat. `v-cloak` menyembunyikan template mentah.
* **Tailwind CSS 3.4.17** dibuild menjadi `css/tailwind.css` (±23 KB, hanya kelas yang terpakai). Konfigurasi warna/tipografi di `tailwind.config.js` (`money` #1a3951, `mate` #219cd9, `zakat` #10b981).
* **Font** Plus Jakarta Sans 400/600/700/800 (latin, woff2) di `fonts/`, dimuat via `@font-face` di `css/app.css`.

## 2. Model data

**Transaksi** (`transactions[]`)

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | string | `MMZ-###` = ID numerik terbesar + 1 |
| `name` | string ≤ 120 | Nama muzakki (di-trim, wajib) |
| `type` | `'Beras'` \| `'Rupiah'` | Bentuk setoran |
| `souls` | integer ≥ 1 | Jumlah jiwa (UI: 1–99) |
| `qty` | number | Setara berat beras (kg) = `souls × 2,5` (untuk kedua jenis) |
| `equivCash` | integer | Setara rupiah, dikunci saat dibuat |
| `status` | `'Menunggu Verifikasi'` \| `'Tervalidasi'` | |
| `timestamp` | string | `YYYY-MM-DD HH:MM:SS`, **waktu lokal** perangkat |
| `amil` | string | Nama amil saat transaksi dibuat |
| `reviewed` | boolean? | Anomali telah ditinjau (FR-05) |

**Format penyimpanan** (`moneymate-zakat:v1`)
```json
{ "version": 1,
  "settings": { "pBeras": 16000, "target": 15000000, "kuotaBeras": 600, "amilName": "Siti" },
  "transactions": [ { "id": "MMZ-001", "name": "Ahmad Fauzi", "type": "Beras", "souls": 1,
                      "qty": 2.5, "equivCash": 40000, "status": "Tervalidasi",
                      "timestamp": "2026-07-05 08:30:00", "amil": "Siti" } ] }
```
**Berkas backup** (`*.json`): `{ app: "moneymate-zakat", version: 1, exportedAt, settings, transactions }`. Impor juga menerima larik transaksi polos.

## 3. Logika bisnis (`js/zakat.js`, `js/app.js`)

| Aturan | Implementasi |
|---|---|
| Persamaan 1 | `hitungZakat(jiwa, harga)` → `{ kg: round2(jiwa×2,5), rupiah: round(jiwa×2,5×harga) }`; input tak valid/negatif → 0 |
| Anomali (FR-05) | `isAnomali(t)` = `souls > 8 && !reviewed` (`ANOMALY_LIMIT`) |
| Validasi (FR-03) | `validateTransaction(id)`: status → `Tervalidasi` |
| Total & progres | Hanya transaksi `Tervalidasi`. `percentageOfTarget = min(100, round(Σ equivCash ÷ target × 100))`. Bar beras = `Σ qty(Beras) ÷ kuotaBeras`; bar dana = `Σ equivCash(Rupiah) ÷ target` |
| Tren | `dailyTrend`: 5 hari terakhir (hari ini − 4 … hari ini), dikelompokkan dari 10 karakter pertama `timestamp`; segmen hijau = `Beras`, biru = `Rupiah`; tinggi batang proporsional terhadap hari tertinggi (min. 4 %) |
| ID | `nextId(list)` — tahan celah/duplikasi setelah hapus atau impor |

Ubah konstanta (mis. `BERAS_PER_JIWA`, `ANOMALY_LIMIT`) di `js/zakat.js`; sesuaikan juga teks statis di `index.html` (`* 2.5`, "jumlah jiwa > 8"). Jalankan `npm test` setelahnya (tes menegaskan nilai-nilai ini).

## 4. Persistensi dan sinkron antar tab

* `watch([transactions, pBeras, target, kuotaBeras, amilName], persist, { deep: true })` menulis seluruh status ke `localStorage`. Kegagalan (kuota penuh/diblokir) → toast "Gagal menyimpan…".
* Saat pertama kali (tanpa data tersimpan) aplikasi memuat **data demo** dengan tanggal = hari ini.
* Peran aktif disimpan di `sessionStorage` agar dua tab dapat berperan berbeda (mis. Amil dan Bendahara) sekaligus.
* Event `storage` memuat ulang data bila tab lain menulis. Penjaga `lastWritten` mencegah gema/loop tulis-ulang antar tab.
* `switchRole` memutar bilah transisi ±0,5 dtk (sisa gaya prototipe) dan mengabaikan klik saat transisi berjalan.

## 5. Cetak laporan (FR-07)

`printReport()` menyalin `.report-sheet` ke `#print-root` (di luar `#app`), menambahkan `body.printing`, memanggil `window.print()`, lalu membersihkan pada `afterprint` (cadangan 5 dtk). Di `@media print`, semua elemen `body` selain `#print-root` disembunyikan; halaman A4 margin 16 mm. Pengguna menyimpan PDF lewat dialog cetak browser — tidak ada pustaka PDF.

## 6. Ekspor / impor

* **CSV:** BOM UTF-8, pemisah baris CRLF, semua sel dikutip; sel berawalan `= + - @` dinetralkan dengan awalan `'` (anti *formula injection*).
* **Impor JSON:** `JSON.parse` → setiap transaksi diperiksa `validTx` (tipe, status, angka), ID harus unik, lalu `normalizeTx` (hanya field dikenal, panjang dibatasi) dan **konfirmasi sebelum menimpa**. File rusak ditolak tanpa mengubah data.

## 7. Keamanan

| Topik | Status / catatan |
|---|---|
| Autentikasi & otorisasi | **Tidak ada.** Pemilih peran hanya mengatur tampilan. Batasi akses di hosting (Basic Auth/VPN) bila dipublikasikan |
| XSS | Template tidak memakai `v-html`; seluruh teks pengguna di-escape oleh Vue. Impor dinormalisasi |
| Data sensitif | `localStorage` tidak terenkripsi (nama muzakki). Struk WhatsApp berisi nama & nominal — bagikan hanya ke yang bersangkutan |
| Dependensi | Vue dan font disalin ke repo (tanpa CDN); versi dikunci di `package-lock.json` |
| CSP | Lihat di bawah |

**CSP yang sudah diuji** (aplikasi tampil penuh, 0 pelanggaran, font lokal termuat):
```
Content-Security-Policy: default-src 'none'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
```
`'unsafe-eval'` **wajib** karena Vue mengompilasi template di browser (diuji: tanpa itu aplikasi tidak tampil). Untuk menghapusnya, prakompilasi template (Vite + SFC) — lihat peta jalan.

## 8. Build & pengembangan

```bash
npm install
npm run build:css   # tailwindcss -c tailwind.config.js -i src/input.css -o css/tailwind.css --minify
```
Tailwind hanya menghasilkan kelas yang ditemukan di `index.html` dan `js/app.js` (lihat `content`). **Menambah kelas baru tanpa build ulang = tidak bergaya.** Komponen kustom `.btn-soft` dan `.field` ada di `src/input.css`.

Memperbarui Vue: `npm i vue@<versi>` lalu salin `node_modules/vue/dist/vue.global.prod.js` ke `js/vendor/`.

## 9. Pengujian

| Jenis | Perintah | Cakupan |
|---|---|---|
| Unit (Node, tanpa dependensi) | `npm test` | Rumus, input tak valid, anomali, ID, CSV (BOM, escape, injection), validasi/normalisasi impor — 6 tes |
| End-to-end (Playwright/Chromium) | `npm run test:e2e` | 23 asersi: data demo awal, validasi nama, setor Amil + ID, Share WA (`wa.me`, `noopener`), validasi Bendahara, reload (data & peran bertahan), anomali tanpa manipulasi data, pencarian, laporan, cetak (media print + PDF A4), ekspor CSV/JSON, hapus, impor sah & rusak, sinkron antar tab, grafik tren; juga menegaskan **0 error konsol** dan **0 request eksternal** |

## 10. Deploy

* **Statis apa pun:** salin folder (tanpa `node_modules/`, `tests/`, `docs/` bila ingin ramping). Path relatif → aman di sub-folder.
* **Nginx (contoh, dengan Basic Auth):**
```nginx
server {
  listen 80;
  server_name zakat.contoh.org;
  root /var/www/moneymate-zakat;
  index index.html;
  auth_basic "MoneyMate Zakat";
  auth_basic_user_file /etc/nginx/.htpasswd;
  add_header Content-Security-Policy "default-src 'none'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" always;
  add_header X-Content-Type-Options nosniff always;
  add_header Referrer-Policy no-referrer always;
}
```
* **Apache:** `Header always set Content-Security-Policy "…"` (modul `mod_headers`) + `AuthType Basic` bila perlu.
* Gunakan **HTTPS** di lingkungan publik.

## 11. Peta jalan menuju produksi multi-perangkat

Pembatasan utama versi ini adalah data per browser. Langkah berikutnya, berurutan:

1. **Backend + basis data** (mis. Node.js + PostgreSQL/SQLite, atau Nuxt server routes/Supabase). Titik penggantian di `js/app.js`: `submitTransaction`, `validateTransaction`, `dismissAnomaly`, pemuatan awal, dan pengaturan.
   ```
   POST  /api/transactions               (Amil)
   GET   /api/transactions?status=&q=    (semua peran)
   PATCH /api/transactions/:id/validate  (Bendahara)
   PATCH /api/transactions/:id/review    (Tim Data)
   GET   /api/summary                    (Ketua)
   GET|PUT /api/settings                 (admin)
   ```
2. **Autentikasi + RBAC di server** (akun per orang; peran ditegakkan di API, bukan di UI) dan **log audit** (siapa memvalidasi/meninjau, kapan).
3. **Sinkron real-time** (WebSocket/SSE) menggantikan event `storage`.
4. **Offline-first/PWA** (service worker + antrean sinkron) untuk Amil di lapangan.
5. **Migrasi ke Vite + SFC** → hapus `'unsafe-eval'`, kode lebih mudah dirawat.
6. Opsi: konstanta zakat & batas anomali menjadi pengaturan di UI; laporan PDF dari server.

Arsip prototipe asli ada di `prototype/` (`index.original.html`, `zakat_dashboard.legacy.html` — versi lama dari folder `former/`).
