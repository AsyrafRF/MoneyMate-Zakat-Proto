# Changelog

## 1.0.0 — Realisasi prototipe menjadi aplikasi siap pakai

### Ditambahkan
- **Penyimpanan permanen** (`localStorage`) — sebelumnya semua data hilang saat halaman dimuat ulang.
- **Sinkron antar tab** pada browser yang sama; peran aktif disimpan per tab.
- **Pengaturan & Data:** harga beras, target akumulasi, kuota beras, nama amil; ekspor CSV; backup & impor JSON (tervalidasi, dengan konfirmasi); muat data demo; hapus semua data.
- **Share WhatsApp nyata** (`wa.me` + teks struk) menggantikan `alert()` simulasi.
- **Cetak / Simpan PDF laporan** lewat dialog cetak browser (gaya cetak A4) menggantikan `alert()` simulasi.
- **Grafik tren 5 hari** dihitung dari transaksi tervalidasi (sebelumnya 4 batang tetap + 1 batang dinamis).
- Tes unit (6) dan tes end-to-end Playwright (23 asersi), dokumentasi pengguna & teknis.

### Diubah
- Aset **CDN → lokal**: Tailwind (dibuild, 23 KB), Vue 3.5.13 (build produksi), font Plus Jakarta Sans (woff2). Aplikasi berjalan offline.
- Satu berkas 990 baris dipecah: `index.html`, `css/`, `js/app.js`, `js/zakat.js`.
- Kuota beras (600 kg) dan target dana (Rp 15 jt) yang tertanam di template kini bisa diatur dan ikut tampil dinamis.
- Label yang menyesatkan ("Sinkron (Cloud DB Terkoneksi)", "Cloud Database") → "Tersimpan di perangkat ini", "Penyimpanan Lokal".
- Banner "Demo Skenario Penelitian" → teks netral alur kerja.
- Waktu transaksi memakai **waktu lokal** perangkat (sebelumnya UTC dari `toISOString`).

### Diperbaiki
- **"Abaikan & Verifikasi Integritas" tidak lagi memanipulasi data** (sebelumnya mengubah jumlah jiwa → 5 dan berat → 12,5 kg). Kini hanya menandai `reviewed: true`.
- ID transaksi = ID terbesar + 1 (sebelumnya berdasarkan panjang larik, rawan duplikat setelah hapus/impor).
- Nama muzakki kosong/spasi ditolak; input angka tidak valid dianggap 0; harga negatif dianggap 0.
- Tanggal pada laporan diperbarui saat laporan dibuka (sebelumnya membeku sejak halaman dimuat).
- Ekspor CSV menetralkan *formula injection* (`=`, `+`, `-`, `@`) dan memakai BOM UTF-8.

### Tidak diubah
Tata letak UI, label kebutuhan (FR/INF), rumus, dan atribusi footer. Berkas asli diarsipkan di `prototype/`.
