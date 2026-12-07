# Panduan Pengguna — MoneyMate Zakat

Panduan ini untuk panitia zakat (Amil, Bendahara, Tim Data, Ketua). Tidak perlu keahlian teknis.

## 1. Persiapan awal (dilakukan sekali oleh admin/panitia)

1. Buka `index.html` (atau alamat web tempat aplikasi dipasang).
2. Klik **⚙️ Pengaturan & Data** di bilah atas.
3. Isi:
   * **Harga beras (Rp/kg)** — dasar konversi beras ↔ rupiah. (Juga bisa diubah dari kotak *Harga Patokan Beras* di bagian atas halaman.)
   * **Target akumulasi (Rp)** — pembagi untuk persentase target dana.
   * **Kuota beras (kg)** — pembagi untuk progres kuota beras.
   * **Nama amil lapangan** — tercatat pada setiap transaksi baru.
4. Klik **🗑️ Hapus Semua Data (Mulai dari Nol)** → *OK* untuk membuang data contoh. Klik **Tutup**.

> Mengubah harga beras hanya berlaku untuk transaksi **baru**; transaksi lama tetap pada nilai saat dibuat.

## 2. Alur kerja harian

```
Amil menyetor  →  Bendahara memvalidasi  →  Tim Data memantau & meninjau anomali  →  Ketua melihat dashboard & mencetak laporan
```
Ganti peran lewat empat tombol di kanan atas (📱 Amil · 💳 Bendahara · 📊 Tim Data · 👑 Ketua).

### 📱 Amil — mencatat setoran
1. Isi **Nama Lengkap Muzakki**.
2. Pilih **Jenis Zakat Fitrah**: *Beras* atau *Rupiah*.
3. Atur **Jumlah Jiwa** dengan tombol **−** / **+** (1–99). Kuantitas beras dan setara rupiah terhitung otomatis.
4. Klik **SIMPAN & KIRIM TRANSAKSI** (aktif setelah nama diisi). Muncul struk dengan ID (mis. `MMZ-005`).
5. **Share WA** membuka WhatsApp berisi teks struk — pilih kontak muzakki. **Tutup** untuk kembali.

Status awal setiap transaksi: **Menunggu Verifikasi**. Serahkan fisik beras/uang ke Bendahara.

### 💳 Bendahara — memvalidasi
1. Daftar **Butuh Verifikasi** berisi transaksi yang belum divalidasi.
2. Cocokkan dengan beras/uang yang diterima, lalu klik tombol validasi pada baris tersebut. Status menjadi **Tervalidasi** dan transaksi masuk ke seluruh total.
3. Bila daftar kosong, tampil "Semua Transaksi Selesai Direkonsiliasi".

### 📊 Tim Data — konsolidasi & anomali
* Tabel memuat **ID / Muzakki, Tipe, Jiwa, Beras (Kg), Uang (Rp), Status**. Gunakan kolom **Cari Muzakki…** untuk menyaring nama.
* Panel **🚨 Deteksi Anomali Validasi** menandai transaksi dengan **lebih dari 8 jiwa**. Periksa kebenarannya ke Amil; bila sudah dipastikan wajar, klik **Abaikan & Verifikasi Integritas**. Data **tidak diubah** — transaksi hanya ditandai "sudah ditinjau".

### 👑 Ketua — dashboard & laporan
* Kartu: Total Muzakki, Logistik Beras (kg), Dana Rupiah, Target Akumulasi (%) — **hanya dari transaksi tervalidasi** (kecuali Total Muzakki, yang menghitung semua transaksi).
* **Tren Akumulasi Harian:** total 5 hari terakhir (hijau = beras, biru = rupiah, dalam setara kas). Kosong bila belum ada transaksi tervalidasi.
* **Perencanaan Alokasi Logistik:** progres terhadap kuota beras dan target dana.
* **OTORISASI LAPORAN (FR-07)** → pratinjau laporan → **Cetak / Simpan PDF**. Pada dialog cetak browser pilih printer, atau tujuan **"Simpan sebagai PDF"**.

## 3. Memakai lebih dari satu orang/perangkat

Data tersimpan di browser tiap perangkat. Pilihan:

| Situasi | Cara |
|---|---|
| Satu laptop/tablet panitia | Cukup bergantian peran di perangkat yang sama |
| Dua layar di perangkat yang sama | Buka aplikasi di dua tab: ubah di satu tab, tab lain ikut berubah otomatis |
| Beberapa HP | Kumpulkan data dengan **Backup JSON** → kirim (WhatsApp/email) → di perangkat penerima **Impor Backup**. ⚠️ Impor **menimpa** seluruh data perangkat penerima |

## 4. Backup dan pemulihan

* **Backup JSON** (⚙️): simpan file `moneymate-zakat-backup-TANGGAL.json` di tempat aman. Pulihkan dengan **Impor Backup**.
* **Ekspor CSV**: untuk Excel / Google Sheets (kolom: ID, Muzakki, Jenis, Jiwa, Berat, Setara Kas, Status, Waktu, Amil).
* Disarankan backup **setiap akhir hari** dan sebelum membersihkan data browser.

## 5. Tanya-jawab & pemecahan masalah

| Masalah | Penyebab / solusi |
|---|---|
| Data hilang setelah dibuka lagi | Data situs browser dihapus, memakai mode privat, atau membuka di browser/perangkat lain. Pulihkan dari Backup JSON |
| Tombol *Simpan & Kirim* abu-abu | Nama muzakki masih kosong |
| Muncul "Gagal menyimpan" | Penyimpanan browser penuh/diblokir (mis. mode privat). Ekspor backup, lalu gunakan browser biasa |
| Share WA tidak terbuka | Pop-up diblokir browser atau tidak ada internet. Izinkan pop-up untuk situs ini |
| Impor: "File tidak valid" | Hanya file backup JSON dari aplikasi ini (atau larik transaksi) yang diterima; data lama tetap aman |
| Grafik tren kosong | Belum ada transaksi **tervalidasi** pada 5 hari terakhir (berdasarkan tanggal transaksi) |
| Anomali muncul untuk keluarga besar yang memang sah | Tinjau lalu klik *Abaikan & Verifikasi Integritas*; data tidak berubah |
| Grafik/angka beda antar perangkat | Wajar: data tiap perangkat terpisah (lihat bagian 3) |
| Ingin mengubah batas anomali (8 jiwa) atau 2,5 kg/jiwa | Perlu pengubahan kode — lihat `docs/DOKUMENTASI-TEKNIS.md` |
