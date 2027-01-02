# Changelog

Belum ada versi rilis, jadi perubahan dikelompokkan per tanggal.

## 2027-01-03
### Berubah di backend
- `inventory-api` kini membatasi Employee ke data miliknya. Di web, aset orang lain tampil sebagai tidak ditemukan (termasuk saat scan), dan saran jenis masalah di form laporan kosong. Rincian di [PRD](docs/PRD.md#perilaku-untuk-employee).

## 2026-12-29
### Ditambahkan
- Jalur flash release dengan label pull request, langsung ke production ([DEPLOYMENT](docs/DEPLOYMENT.md#flash-release)).

## 2026-12-24
### Diubah
- Perubahan yang hanya menyentuh dokumentasi tidak lagi menjalankan tes dan rilis.
- README bawaan template Vite diganti dengan catatan proyek.

## 2026-12-23
### Diubah
- Build memakai Node 26; dependency diperbarui ke versi minor dan patch terbaru.
### Keamanan
- Image container mengambil perbaikan keamanan Alpine terbaru saat dibangun.

## 2026-12-14
### Ditambahkan
- Semua halaman menampilkan data nyata: kategori, lokasi, pengguna, laporan masalah, pergerakan, maintenance, log scan, dan notifikasi.
- Daftar dengan filter, jumlah per filter, hapus massal, dan ekspor.
- Form buat dan ubah untuk seluruh data, termasuk terjemahan tiga bahasa, unggah gambar, dan foto aset.
- Profil, ganti password, lupa password, dan dashboard khusus Employee.
- Scan Data Matrix dengan kamera atau ketik manual, GPS opsional, dan sesi stock-opname dengan antrean.
- Label Data Matrix, duplikasi aset, statistik bergrafik, peta, dan impor spreadsheet.
### Diubah
- Teks Indonesia dan Jepang dimuat hanya saat dipilih, sehingga muatan awal lebih kecil.
### Diperbaiki
- Placeholder "Loading" yang tidak pernah selesai diganti.
- Drawer di ponsel menjadi modal, border field lebih jelas, dan popover tidak lagi keluar layar.
- Form edit memuat detail dengan benar dan pesan error mengikuti bahasa.

## 2026-12-11
### Ditambahkan
- Versi awal: login, dashboard, daftar aset, dan detail aset.
- Image Docker dengan nginx yang menambahkan API key di server, serta CI/CD ke staging dan production.
