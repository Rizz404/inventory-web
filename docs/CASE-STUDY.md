# Studi kasus: inventory-web

## Ringkasan

Web client untuk inventaris aset perusahaan: label Data Matrix, scan dari ponsel, pergerakan, maintenance, dan laporan masalah, dalam tiga bahasa dan tiga peran. Dibuat dengan React dan TypeScript di atas API Go milik sendiri (`inventory-api`).

## Latar belakang

Backend sudah punya banyak kemampuan, tetapi versi awal web hanya menampilkan sebagian kecil; halaman lainnya placeholder. Pekerjaan direncanakan dalam tiga tahap: semua halaman menampilkan data, lalu semua form, lalu scanner, label, grafik, peta, dan impor.

## Peranku

Solo developer: kebutuhan, desain, frontend, container, dan CI/CD.

## Tantangan dan solusi

### Halaman yang tampak macet

**Masalah:** placeholder menampilkan "Loading" selamanya.

**Solusi:** placeholder diganti pernyataan jujur terlebih dahulu, lalu tiap halaman dibangun di atas tabel dan status loading, kosong, serta error yang sama.

**Hasil:** semua item menu membuka halaman dengan data.

**Bukti:** `cee61bc`, `275ab6d`, PR #7 (`6c4f258`).

### Scan dengan koneksi lemah

**Masalah:** stock-opname dilakukan sambil berjalan, dan koneksi bisa putus.

**Solusi:** log scan diantrekan di `localStorage`, dikirim per 100 dengan jeda yang membesar; scan saat offline dicari belakangan; batch yang pasti ditolak tidak diulang terus.

**Hasil:** scan tidak hilang saat halaman dimuat ulang. Perilaku ini diuji pada level fungsi antrean, belum di lapangan.

**Bukti:** `fc2525a`, `19fb0ca`; `src/features/scan/queue.test.ts`.

### Perilaku API yang tidak seragam

**Masalah:** error validasi memakai nama field Go, filter tanggal akhir tidak mencakup hari terakhir, dan saran tag aset bisa sudah terpakai.

**Solusi:** pemetaan error ke field form, pengiriman hari berikutnya untuk `dateTo`, dan pengecekan tag sampai menemukan yang bebas. Setiap celah diberi nomor agar bisa diperbaiki di backend.

**Hasil:** pengguna melihat error pada input yang tepat dan duplikasi aset tidak bertabrakan tag.

**Bukti:** `125d741`, `3074c9f`; `src/lib/formErrors.test.ts`, `src/features/assets/duplicate.test.ts`, [daftar celah](PRD.md#ketergantungan-pada-backend).

### Bundle membesar

**Masalah:** tiga bahasa ikut di chunk utama, ditambah library grafik, peta, scanner, dan spreadsheet.

**Solusi:** bahasa selain Inggris dan semua library berat dimuat saat dibutuhkan.

**Hasil:** menurut catatan 2026-12-14, chunk utama turun dari 572 kB menjadi 227 kB.

**Bukti:** `b7f3cbd`; [ukuran bundle](ARCHITECTURE.md#ukuran-bundle).

## Hasil

Fitur untuk ketiga peran ada di kode, dengan tes unit untuk logikanya dan pipeline rilis otomatis. Pemeriksaan visual halaman setelah login, uji di ponsel nyata, dan verifikasi per peran di production belum dilakukan.

## Langkah berikutnya

- Menjalankan [pemeriksaan terbuka](PRD.md#pemeriksaan-terbuka).
- Memperbaiki bentrok path `/assets/` di nginx.
- Mengisi akun demo pada build production.
- Menutup celah hak akses yang tersisa di backend. Pembatasan data Employee sudah ditegakkan di server sejak `inventory-api` `38c9d92`.
