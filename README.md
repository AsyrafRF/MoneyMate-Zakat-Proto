# MoneyMate Zakat

Aplikasi web **manajemen Zakat Fitrah multi-aktor**: penerimaan di lapangan oleh **Amil**, validasi oleh **Bendahara**, konsolidasi & deteksi anomali oleh **Tim Data**, serta dashboard & laporan untuk **Ketua**.
Dikembangkan dari prototipe `MoneyMate-Zakat-Proto` menjadi aplikasi yang langsung bisa dipakai: **tanpa server, tanpa instalasi, tanpa internet**.

> ⚠️ **Baca dulu — [Batasan penting](#batasan-penting):** data disimpan di *browser perangkat yang dipakai* (bukan di cloud). HP Amil dan HP Bendahara **tidak** otomatis saling melihat data.

## Fitur

| Area | Yang tersedia |
|---|---|
| Penerimaan (Amil) | Form muzakki (Beras/Rupiah, jumlah jiwa), hitung otomatis kg & rupiah, struk digital, **bagikan struk ke WhatsApp** |
| Validasi (Bendahara) | Antrean transaksi menunggu verifikasi, validasi 1 klik |
| Konsolidasi (Tim Data) | Tabel seluruh transaksi, pencarian nama, **deteksi anomali** (> 8 jiwa per transaksi) |
| Eksekutif (Ketua) | Kartu statistik, **grafik tren 5 hari dari data nyata**, progres kuota beras & target dana, **laporan siap cetak / simpan PDF** |
| Data | Penyimpanan permanen di browser, **sinkron antar tab**, ekspor **CSV**, **backup/impor JSON**, muat data demo, hapus semua |
| Teknis | 100 % offline (Vue, CSS, font semuanya lokal), tanpa build saat dipakai, uji unit + e2e |

## Mulai cepat

**Cara 1 — paling mudah:** ekstrak zip, lalu klik dua kali `index.html`.

**Cara 2 — lewat server statis lokal** (disarankan):
```bash
npx serve . -l 8080          # atau: python3 -m http.server 8080
# buka http://localhost:8080
```

**Cara 3 — online:** unggah seluruh folder ke hosting statis (lihat [Deploy](#deploy)).

### Sebelum dipakai sungguhan
Aplikasi pertama kali terbuka dengan **data demo**. Lakukan sekali:
1. Klik **⚙️ Pengaturan & Data**.
2. Isi *Harga beras (Rp/kg)*, *Target akumulasi (Rp)*, *Kuota beras (kg)*, *Nama amil*.
3. Klik **🗑️ Hapus Semua Data (Mulai dari Nol)** untuk membuang data demo.

## Peran dan alur kerja

| Peran | Tugas | Kode kebutuhan |
|---|---|---|
| 📱 Amil (INF-03) | Mencatat setoran muzakki, mencetak/membagikan struk | FR-01, FR-02 |
| 💳 Bendahara | Memvalidasi setoran yang masuk (status → *Tervalidasi*) | FR-03 |
| 📊 Tim Data (INF-02) | Melihat konsolidasi, mencari data, meninjau anomali | FR-04, FR-05 |
| 👑 Ketua (INF-01) | Memantau dashboard, mengotorisasi & mencetak laporan | FR-06, FR-07 |

Alur: **Amil** menyetor → status *Menunggu Verifikasi* → **Bendahara** memvalidasi → masuk ke total di **Tim Data** & **Ketua**.

## Rumus

```
Berat beras (kg) = jumlah jiwa × 2,5
Setara rupiah    = jumlah jiwa × harga beras per kg × 2,5      (dibulatkan ke rupiah)
Progres target   = total setara kas tervalidasi ÷ target × 100 %   (maks. 100 %)
Anomali          = jumlah jiwa dalam satu transaksi > 8 (dan belum ditinjau)
```
Nilai rupiah **dikunci saat transaksi dibuat**; mengubah harga beras tidak mengubah transaksi lama.

## Penyimpanan data & backup

* Data & pengaturan: `localStorage` kunci `moneymate-zakat:v1`. Peran aktif: `sessionStorage` (per tab).
* **Backup rutin:** ⚙️ → *Backup JSON* (pulihkan dengan *Impor Backup*) dan *Ekspor CSV* (untuk Excel/Sheets).
* Menghapus "data situs/cache" browser atau memakai mode privat **menghapus data** — backup di akhir hari.

## Struktur proyek

```
MoneyMate-Zakat/
├── index.html                 # Antarmuka (template Vue) – titik masuk
├── favicon.svg
├── css/  tailwind.css (hasil build) · app.css (font lokal, gaya cetak)
├── js/   app.js (Vue: state, aksi, persistensi) · zakat.js (logika murni) · vendor/vue.global.prod.js
├── fonts/                     # Plus Jakarta Sans (woff2)
├── src/input.css · tailwind.config.js     # sumber build CSS
├── tests/ zakat.test.js (unit) · e2e/smoke_e2e.py (Playwright)
├── docs/ PANDUAN-PENGGUNA.md · DOKUMENTASI-TEKNIS.md
├── prototype/                 # berkas prototipe asli (arsip, tidak diubah)
├── package.json · CHANGELOG.md · README.md
```

## Pengembangan

```bash
npm install                # hanya untuk pengembangan (build CSS, tes)
npm run build:css          # WAJIB bila menambah/mengubah kelas Tailwind di index.html atau js/app.js
npm run watch:css
npm start                  # server statis di :8080
npm test                   # tes unit (Node, tanpa dependensi)
pip install playwright && playwright install chromium
npm run test:e2e           # tes end-to-end (23 asersi)
```
Detail arsitektur, model data, keamanan, dan peta jalan ada di [`docs/DOKUMENTASI-TEKNIS.md`](docs/DOKUMENTASI-TEKNIS.md).

## Deploy

Aplikasi adalah situs statis; seluruh path bersifat relatif sehingga bisa di-hosting di root maupun sub-folder.

* **Netlify / Cloudflare Pages / Vercel:** unggah folder, *build command* kosong, *publish directory* `.`
* **GitHub Pages:** push ke repo → Settings → Pages → branch `main`, folder `/ (root)`.
* **Nginx/Apache:** salin folder ke web root. Contoh konfigurasi + header keamanan (CSP yang sudah diuji) ada di dokumentasi teknis.
* Karena aplikasi **tidak punya login**, batasi akses di level hosting (mis. Basic Auth) bila dipublikasikan.

## Batasan penting

1. **Data per perangkat/browser.** Sinkron real-time hanya antar *tab* di browser yang sama. Untuk tim di beberapa HP: pakai satu perangkat bersama, atau kirim *Backup JSON* lalu *Impor* (menimpa data), atau bangun backend (lihat peta jalan di dokumentasi teknis).
2. **Pemilih peran bukan autentikasi.** Siapa pun yang membuka aplikasi dapat berpindah peran. Jangan memakainya sebagai kontrol akses.
3. **Bukan penetapan syar'i.** Konstanta 2,5 kg/jiwa dan harga beras mengikuti pengaturan Anda; sesuaikan dengan ketentuan lembaga/BAZNAS setempat. Konstanta dapat diubah di `js/zakat.js` (`BERAS_PER_JIWA`) — ubah juga teks rumus di `index.html` (cari `* 2.5`).
4. **Bagikan WhatsApp** membuka `wa.me` tanpa nomor tujuan (Anda memilih kontak) dan memerlukan internet.
5. Data tidak terenkripsi di browser; lindungi perangkat dan jangan dipakai di komputer umum.

## Kredit

Prototipe asli: *MoneyMate Zakat Research Team (Software Engineering)* — lihat `prototype/`. Lisensi belum ditetapkan oleh pemilik repo; tambahkan berkas `LICENSE` sesuai kebutuhan.
