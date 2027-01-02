# Product Requirements Document

Kebutuhan dan status fitur inventory-web. Konteks produk ada di [PRODUCT.md](../PRODUCT.md), cara kerja kode di [ARCHITECTURE.md](ARCHITECTURE.md), dan cara uji di [TESTING.md](TESTING.md).

## Daftar isi

- [Status fitur](#status-fitur)
- [Masalah](#masalah)
- [Target pengguna](#target-pengguna)
- [Tujuan](#tujuan)
- [Kebutuhan non-fungsional](#kebutuhan-non-fungsional)
- [Di luar cakupan](#di-luar-cakupan)
- [Kriteria keberhasilan](#kriteria-keberhasilan)
- [Pemeriksaan terbuka](#pemeriksaan-terbuka)
- [Keputusan yang masih terbuka](#keputusan-yang-masih-terbuka)
- [Detail fitur](#detail-fitur)
- [Cakupan API](#cakupan-api)
- [Ketergantungan pada backend](#ketergantungan-pada-backend)
- [Rujukan dari komentar kode](#rujukan-dari-komentar-kode)

## Status fitur

"Selesai" berarti kodenya sudah ada di `main` pada tanggal tersebut. Itu belum berarti sudah diuji di perangkat nyata atau di production; lihat [Pemeriksaan terbuka](#pemeriksaan-terbuka).

| ID | Fitur | Prioritas | Status | Selesai | Catatan |
|---|---|---|---|---|---|
| F1 | [Login dan reset password](#f1-login-dan-reset-password) | P0 | Selesai | 2026-12-14 | - |
| F2 | [Panel akun demo](#f2-panel-akun-demo) | P1 | Dikerjakan | - | Build Docker belum bisa mengisi akunnya |
| F3 | [Profil dan statistik pribadi](#f3-profil-dan-statistik-pribadi) | P1 | Selesai | 2026-12-14 | - |
| F4 | [Dashboard per peran](#f4-dashboard-per-peran) | P0 | Selesai | 2026-12-14 | - |
| F5 | [Daftar, filter, ekspor, dan hapus](#f5-daftar-filter-ekspor-dan-hapus) | P0 | Selesai | 2026-12-14 | - |
| F6 | [Form, foto, dan detail aset](#f6-form-foto-dan-detail-aset) | P0 | Selesai | 2026-12-14 | Buka langsung URL detail aset bermasalah di nginx |
| F7 | [Duplikasi aset](#f7-duplikasi-aset) | P2 | Selesai | 2026-12-14 | - |
| F8 | [Scan Data Matrix dan label](#f8-scan-data-matrix-dan-label) | P0 | Selesai | 2026-12-14 | Belum diuji di ponsel nyata |
| F9 | [Sesi stock-opname](#f9-sesi-stock-opname) | P1 | Selesai | 2026-12-14 | - |
| F10 | [Log scan](#f10-log-scan) | P1 | Selesai | 2026-12-14 | - |
| F11 | [Pergerakan aset](#f11-pergerakan-aset) | P0 | Selesai | 2026-12-14 | - |
| F12 | [Maintenance](#f12-maintenance) | P0 | Selesai | 2026-12-14 | - |
| F13 | [Laporan masalah](#f13-laporan-masalah) | P0 | Selesai | 2026-12-14 | - |
| F14 | [Notifikasi](#f14-notifikasi) | P1 | Selesai | 2026-12-14 | - |
| F15 | [Data master dan peta](#f15-data-master-dan-peta) | P0 | Selesai | 2026-12-14 | - |
| F16 | [Statistik dan grafik](#f16-statistik-dan-grafik) | P1 | Selesai | 2026-12-14 | - |
| F17 | [Impor spreadsheet](#f17-impor-spreadsheet) | P1 | Selesai | 2026-12-14 | - |
| F18 | [Tiga bahasa](#f18-tiga-bahasa) | P0 | Selesai | 2026-12-14 | - |
| F19 | [Aksesibilitas dan tampilan ponsel](#f19-aksesibilitas-dan-tampilan-ponsel) | P0 | Dikerjakan | - | Halaman setelah login belum diperiksa secara visual |

## Masalah

Versi awal web ini (`d18d630`, 2026-12-11) hanya punya login, dashboard, daftar aset, dan detail aset. Halaman lain menampilkan placeholder berbunyi "Loading" yang tidak pernah berubah, sehingga aplikasi terlihat macet. Sementara itu backend `inventory-api` sudah menyediakan jauh lebih banyak kemampuan.

## Target pengguna

| Peran | Pekerjaan utama | Perangkat |
|---|---|---|
| Admin | Mengelola data master dan pengguna, mendaftarkan aset, mencetak label, merencanakan maintenance, mengirim notifikasi, mengaudit log scan | Desktop |
| Staff | Stock-opname, memindahkan aset, mencatat maintenance, menangani laporan masalah | Ponsel dan desktop |
| Employee | Melihat aset yang dipegang, melaporkan masalah, membaca notifikasi | Ponsel |

Penonton utama versi ini adalah pengunjung portofolio yang berpindah antar akun demo. Hak akses persisnya ada di [`src/permissions.ts`](../src/permissions.ts).

## Tujuan

Setiap kemampuan `inventory-api` yang masuk akal untuk manusia di browser bisa dipakai dari web, sesuai perannya, dan datanya mudah dipahami pengunjung dalam beberapa menit.

## Kebutuhan non-fungsional

- **Keamanan:** API key tidak boleh masuk ke bundle browser.
- **Bahasa:** UI dan data berpindah antara `en-US`, `id-ID`, dan `ja-JP`.
- **Aksesibilitas:** target WCAG 2.2 AA; scan kamera selalu punya alternatif ketik manual.
- **Performa:** library berat dimuat hanya saat dibutuhkan.
- **Kualitas:** `lint`, `test`, dan build image berjalan di CI untuk perubahan aplikasi.

## Di luar cakupan

- Registrasi mandiri (`POST /auth/register`); akun dibuat Admin.
- Web push; backend hanya mengirim lewat FCM ke perangkat mobile, jadi web melakukan polling.
- Mode offline penuh, geofencing, dan heatmap. Yang ada hanya antrean scan (F9).
- Dark mode.
- Memperbaiki celah backend dari repositori ini.

## Kriteria keberhasilan

1. Tidak ada halaman placeholder; loading, kosong, error, dan ditolak tampil berbeda.
2. Setiap endpoint dipakai atau punya alasan tidak dipakai ([Cakupan API](#cakupan-api)).
3. Setiap peran bisa menyelesaikan pekerjaan utamanya di situs production dengan akun demo. **Belum diverifikasi.**

## Pemeriksaan terbuka

- Pemeriksaan visual halaman setelah login. Tinjauan 2026-12-14 hanya merender login dan reset password (catatan lama di `.impeccable/surfaces/src.md`).
- Scan label cetak dengan ponsel nyata lewat HTTPS, termasuk torch dan GPS.
- Impor 150 baris aset: dua chunk, baris salah dilaporkan sebelum dikirim.
- Alur tiap peran di production.
- Buka langsung atau muat ulang `/assets/<id>` di image production. Dari pembacaan `nginx/default.conf.template`, path ini menghasilkan 404.
- Antrean scan setelah logout lalu login sebagai pengguna lain. Antrean tidak dihapus saat logout.

## Keputusan yang masih terbuka

- Cara memasukkan `VITE_DEMO_ACCOUNTS` ke build production, dan akun mana yang dipakai. Seeder `inventory-api` hanya membuat satu akun Admin yang tetap.
- Siapa yang mereset data demo, dan seberapa sering.

## Detail fitur

### F1. Login dan reset password

- **Masalah:** pengguna harus masuk sesuai peran dan bisa memulihkan password.
- **Hasil:** login email dan password, sesi dipulihkan lewat refresh token, alur lupa password (email, kode 6 digit, password baru), dan pesan khusus saat kena rate limit 429.
- **Batasan:** logout hanya di sisi client karena backend tidak punya endpoint revoke. Kode reset disimpan di memori API, jadi hilang bila API restart (catatan backend).
- **Bukti:** `c1a7547`, PR #7; [`src/auth.ts`](../src/auth.ts), [`src/routes/forgot-password.tsx`](../src/routes/forgot-password.tsx), [`src/api/client.test.ts`](../src/api/client.test.ts).

### F2. Panel akun demo

- **Masalah:** pengunjung portofolio perlu tahu akun apa yang bisa dicoba.
- **Hasil:** halaman login menampilkan panel bila `VITE_DEMO_ACCOUNTS` terisi saat build.
- **Batasan:** `Dockerfile` tidak menerima build argument untuk variabel ini dan `.dockerignore` mengecualikan file `.env`, jadi image dari CI tidak menampilkan panel.
- **Bukti:** `c1a7547`; [`src/lib/demo.ts`](../src/lib/demo.ts), [`src/routes/login.tsx`](../src/routes/login.tsx), [`src/lib/demo.test.ts`](../src/lib/demo.test.ts).

### F3. Profil dan statistik pribadi

- **Masalah:** setiap pengguna perlu mengurus akunnya sendiri.
- **Hasil:** ubah profil, avatar, bahasa, dan password; ringkasan aset dan laporan milik sendiri.
- **Batasan:** nomor telepon hanya bisa dibaca karena API mengabaikannya saat update (B14).
- **Bukti:** `7ce35ab`, `22775ac`, PR #7 dan #8; [`src/routes/_app.profile.tsx`](../src/routes/_app.profile.tsx).

### F4. Dashboard per peran

- **Masalah:** Admin/Staff dan Employee butuh ringkasan yang berbeda.
- **Hasil:** Admin/Staff melihat angka operasional, yang perlu perhatian, dan jadwal maintenance; Employee melihat aset dan notifikasinya sendiri. Badge notifikasi belum dibaca dipolling tiap 60 detik.
- **Batasan:** tidak realtime.
- **Bukti:** PR #7 dan #9; [`src/routes/_app.index.tsx`](../src/routes/_app.index.tsx), [`src/lib/notifications.ts`](../src/lib/notifications.ts).

### F5. Daftar, filter, ekspor, dan hapus

- **Masalah:** data banyak harus bisa dicari, disaring, dan diekspor.
- **Hasil:** tabel dengan pencarian, filter di URL, sort pada field yang diizinkan, paginasi, jumlah per filter, hapus satu atau massal, ekspor PDF/Excel, dan lembar label Data Matrix untuk aset. Di layar sempit tabel menjadi kartu.
- **Batasan:** untuk Employee, server membatasi daftar ke data miliknya (B1), jadi filter pemegang dan pelapor tidak memperluas hasil.
- **Bukti:** `275ab6d`, `c3e8cad`, `93c792e`, PR #7; [`src/components/DataTable.tsx`](../src/components/DataTable.tsx), [`src/lib/list.test.ts`](../src/lib/list.test.ts), [`src/lib/download.test.ts`](../src/lib/download.test.ts).

### F6. Form, foto, dan detail aset

- **Masalah:** aset harus bisa didaftarkan lengkap dan ditelusuri riwayatnya.
- **Hasil:** form dengan saran tag, cek keunikan tag dan serial, gambar Data Matrix yang dibuat di browser, foto (unggah atau galeri template), dan detail dengan riwayat serta aksi lanjutan. Ganti kategori menghasilkan tag dan label baru.
- **Batasan:** batas request 10 MB; unggahan dipecah per batch. Lihat masalah URL detail di [Pemeriksaan terbuka](#pemeriksaan-terbuka).
- **Bukti:** `1f1185b`, `0a2f6e3`, `4d4533e`, `0ec20e0`; [`src/features/assets/`](../src/features/assets), [`src/lib/upload.test.ts`](../src/lib/upload.test.ts).

### F7. Duplikasi aset

- **Masalah:** mendaftarkan banyak unit yang sama satu per satu lambat.
- **Hasil:** pilih aset sumber dan jumlah; tag, label, dan aset dibuat sekaligus, dengan laporan tag yang labelnya gagal.
- **Batasan:** serial number tidak disalin. Bila unggah gambar tidak tersedia, salinan dibuat tanpa label.
- **Bukti:** `3074c9f`; [`src/features/assets/DuplicateWizard.tsx`](../src/features/assets/DuplicateWizard.tsx), [`src/features/assets/duplicate.test.ts`](../src/features/assets/duplicate.test.ts).

### F8. Scan Data Matrix dan label

- **Masalah:** pengecekan fisik harus cepat dari ponsel.
- **Hasil:** kamera membaca Data Matrix (dengan torch bila didukung) atau tag diketik; hasil tampil sebagai label dengan aksi sesuai peran; setiap scan dicatat, dengan GPS bila diizinkan.
- **Batasan:** kamera butuh HTTPS atau `localhost`. Bagi Employee, aset yang tidak ia pegang tampil sebagai tidak ditemukan dan tercatat `Asset Not Found` di log scan.
- **Bukti:** `efffe90`, `484d81c`; [`src/routes/_app.scan.tsx`](../src/routes/_app.scan.tsx), [`src/features/scan/lookup.test.ts`](../src/features/scan/lookup.test.ts).

### F9. Sesi stock-opname

- **Masalah:** koneksi di lapangan bisa lemah.
- **Hasil:** daftar scan per sesi dengan jumlah ditemukan dan hilang; log diantrekan di `localStorage`, dikirim per 100, dengan jeda ulang yang membesar. Scan saat offline dicari setelah koneksi kembali.
- **Batasan:** antrean hanya dikirim selama halaman scan terbuka. Waktu scan di server adalah waktu kirim. Batch yang ditolak dengan error 4xx permanen dibuang dan dilaporkan.
- **Bukti:** `fc2525a`, `19fb0ca`; [`src/features/scan/queue.ts`](../src/features/scan/queue.ts), [`src/features/scan/queue.test.ts`](../src/features/scan/queue.test.ts).

### F10. Log scan

- **Masalah:** Admin perlu mengaudit siapa memindai apa.
- **Hasil:** daftar dengan filter, sort, hapus massal, dan ekspor, plus statistik dan peta scan yang punya koordinat.
- **Batasan:** halaman hanya untuk Admin di UI.
- **Bukti:** PR #7 dan #9; [`src/routes/_app.scan-logs.tsx`](../src/routes/_app.scan-logs.tsx).

### F11. Pergerakan aset

- **Masalah:** perpindahan lokasi dan pemegang harus tercatat.
- **Hasil:** pindah satu atau banyak aset, ubah pergerakan terakhir, hapus (posisi aset dikembalikan backend), ditampilkan sebagai strip FROM ke TO.
- **Batasan:** hanya pergerakan terakhir yang bisa diubah.
- **Bukti:** `9fb4bd5`; [`src/features/movements/`](../src/features/movements), [`src/features/movements/rules.test.ts`](../src/features/movements/rules.test.ts).

### F12. Maintenance

- **Masalah:** perawatan berkala perlu dijadwalkan dan hasilnya dicatat.
- **Hasil:** jadwal sekali atau berulang (juga massal), pause, resume, stop, dan complete; catatan dengan biaya dan pelaksana; tampilan mendatang dan terlambat.
- **Batasan:** menyimpan catatan tidak memajukan jadwal; ada opsi terpisah untuk menandai jadwal selesai (B10).
- **Bukti:** `6f8752c`, `a42e878`; [`src/features/maintenance/`](../src/features/maintenance).

### F13. Laporan masalah

- **Masalah:** pemegang aset perlu melaporkan kerusakan dan mengikuti statusnya.
- **Hasil:** semua peran melapor; Admin/Staff mengatur status, prioritas, dan catatan penyelesaian.
- **Batasan:** Employee tidak bisa menutup atau membuka ulang laporannya (B11), hanya bisa melaporkan aset yang ia pegang, dan tidak mendapat saran jenis masalah karena statistik ditolak untuk perannya.
- **Bukti:** `1e54723`; [`src/features/issues/`](../src/features/issues), [`src/routes/_app.issues.tsx`](../src/routes/_app.issues.tsx).

### F14. Notifikasi

- **Masalah:** pengguna perlu tahu kejadian yang menyangkut dirinya.
- **Hasil:** pusat notifikasi, tandai dibaca atau belum, tautan ke data terkait, dan pengiriman manual oleh Admin.
- **Batasan:** "Tandai semua dibaca" memproses paling banyak 5.000 notifikasi sekali jalan.
- **Bukti:** `f03aff6`, `511ab1c`; [`src/routes/_app.notifications.tsx`](../src/routes/_app.notifications.tsx), [`src/lib/notificationLink.test.ts`](../src/lib/notificationLink.test.ts).

### F15. Data master dan peta

- **Masalah:** kategori, lokasi, dan pengguna harus dikelola sebelum aset.
- **Hasil:** kategori bertingkat dengan gambar, lokasi dengan pemilih koordinat di peta, pengguna dengan cek nama/email, reset password, dan halaman detail berisi aktivitasnya.
- **Batasan:** halaman kategori dan lokasi hanya untuk Admin di UI.
- **Bukti:** `2b1fcfb`, `05a2d4a`, `22775ac`, `4ad8d8a`, `86583fc`; [`src/components/map/`](../src/components/map).

### F16. Statistik dan grafik

- **Masalah:** angka mentah sulit dibaca.
- **Hasil:** halaman `/insights/<resource>` untuk sembilan resource dengan grafik tren, batang, dan donut, masing-masing disertai tabel.
- **Batasan:** ekspor statistik aset belum ada di backend (B8).
- **Bukti:** `6c22b51`, `a7c0d1e`; [`src/features/insights/`](../src/features/insights).

### F17. Impor spreadsheet

- **Masalah:** data awal sering sudah ada di spreadsheet.
- **Hasil:** impor CSV/XLSX untuk lokasi, kategori, pengguna, aset, catatan maintenance, dan laporan masalah, dengan template, pemetaan kolom, validasi, dan chunk 100.
- **Batasan:** laporan masalah dikirim satu per satu karena backend menolak dua laporan untuk aset yang sama dalam satu batch.
- **Bukti:** `54a9622`, `c154d79`; [`src/features/import/`](../src/features/import) beserta tesnya.

### F18. Tiga bahasa

- **Masalah:** aplikasi dan datanya multibahasa.
- **Hasil:** UI tiga bahasa (Indonesia dan Jepang dimuat saat dipilih), editor terjemahan pada form, dan `Accept-Language` pada setiap request.
- **Batasan:** hanya bahasa UI aktif yang wajib diisi; sisanya diisi backend beberapa saat kemudian (catatan backend).
- **Bukti:** `739056d`, `b7f3cbd`, `4141a85`; [`src/i18n/`](../src/i18n), [`src/lib/translations.test.ts`](../src/lib/translations.test.ts).

### F19. Aksesibilitas dan tampilan ponsel

- **Masalah:** aplikasi harus bisa dipakai dengan keyboard dan satu tangan di ponsel.
- **Hasil:** drawer modal, fokus terlihat, kontras border field, penanganan reduced motion, tab bar bawah, dan kartu di layar sempit.
- **Batasan:** belum ada pemeriksaan visual halaman setelah login maupun uji screen reader, jadi WCAG 2.2 AA belum bisa diklaim.
- **Bukti:** `e340b8d`, `532ff17`; [`src/components/AppShell.tsx`](../src/components/AppShell.tsx), [`src/index.css`](../src/index.css).

## Cakupan API

Disusun dari pemanggilan di `src/`, di bawah `/api/v1`. Seluruh fungsi client ada di [`src/api/resources.ts`](../src/api/resources.ts); sebagian fungsi didefinisikan tetapi tidak dipanggil.

| Resource | Dipakai | Tidak dipakai, dan alasannya |
|---|---|---|
| `/auth` | login, refresh, forgot-password, verify-reset-code, reset-password | register: akun dibuat Admin |
| `/users` | profil (baca, ubah, password, statistik), daftar, detail, count, statistik, `check/name`, `check/email`, buat, bulk, ubah, reset password, hapus, ekspor | cursor: pemilih memakai daftar; `name/:name`, `email/:email`, `check/:id`: tidak diperlukan |
| `/categories`, `/locations` | daftar, detail, statistik, `check/code`, buat, bulk, ubah, hapus | cursor, count, `code/:code`, `check/:id`: tidak diperlukan |
| `/assets` | daftar, detail, statistik, count, `tag/:tag`, `check/tag`, `check/serial`, generate tag, galeri, unggah dan hapus gambar, unggah dan hapus Data Matrix, buat, bulk, ubah, hapus, ekspor daftar dan lembar label | cursor, `check/:id`: tidak diperlukan; `export/statistics`: backend membalas 501 |
| `/scan-logs` | daftar, per aset, per pengguna, statistik, `bulk` (juga untuk satu scan), hapus, ekspor | `POST` tunggal, cursor, count, detail, check |
| `/asset-movements` | daftar, detail, per aset, statistik, buat, bulk, ubah, hapus, ekspor | cursor, count, check |
| `/maintenance/schedules`, `/maintenance/records` | daftar, detail, count, statistik, buat, bulk, ubah, hapus, ekspor | cursor, check |
| `/issue-reports` | daftar, detail, count, statistik, buat, ubah, hapus, ekspor | cursor, check; `bulk`: lihat F17 |
| `/notifications` | cursor, detail, count, statistik, mark-read, mark-unread, buat, bulk, ubah, hapus satuan | daftar offset, check, `bulk-delete` |

Endpoint operasional di luar `/api/v1` tidak ditampilkan di UI.

## Ketergantungan pada backend

Celah yang mula-mula dicatat pada `inventory-api` commit `2bf6c2f`, diperiksa ulang satu per satu terhadap kode pada commit `38c9d92` (2027-01-03). Nomor dipertahankan karena dirujuk dari komentar kode. Tidak satu pun solusi di web merupakan batas keamanan.

### Perilaku untuk Employee

Sejak `38c9d92`, server membatasi Employee ke data miliknya. Yang terlihat di web:

- Aset, laporan, atau data lain milik orang lain dijawab sebagai tidak ditemukan, baik lewat URL, notifikasi, maupun scan.
- Saran jenis masalah di form laporan kosong; jenis tetap bisa diketik.
- Riwayat laporan dan scan di detail aset hanya memuat milik sendiri.
- Data pribadi pengguna lain tidak dikirim; nama tetap ada.
- Notifikasi tentang laporan orang lain atas aset yang dipegang tidak bisa dibuka.

| # | Celah | Penanganan di web | Dampak |
|---|---|---|---|
| B1 | **Sebagian besar ditutup** (`38c9d92`): Employee hanya membaca data miliknya. Tersisa: pencatatan scan tidak memeriksa kepemilikan aset yang dirujuk, dan sebagian respons masih dapat membedakan ID yang tidak ada dari data di luar cakupan | Filter milik sendiri dan sembunyikan statistik global | Rendah |
| B2 | Respons untuk Admin dan Staff masih memuat `fcmToken` pengguna lain. Untuk Employee, data pribadi orang lain sudah disaring (`38c9d92`) | `fcmToken` tidak pernah ditampilkan | Sedang |
| B3 | Data demo bisa diubah pengunjung; hanya akun Admin yang tetap di seeder | Di luar cakupan web | Sedang |
| B4 | Reset password oleh Admin mewajibkan `oldPassword` yang diabaikan | Kirim nilai pengganti | Rendah |
| B5 | Respons create memakai `id-ID` apa pun `Accept-Language`-nya | Muat ulang daftar setelah create | Rendah |
| B6 | Tidak ada logout atau pencabutan token | Logout di client | Sedang |
| B7 | Payload notifikasi tanpa validasi; input salah menghasilkan 500 atau 409 | Validasi zod di client | Rendah |
| B8 | `GET /assets/export/statistics` membalas 501 | Tidak ditawarkan | Rendah |
| B9 | Daftar per aset atau pengguna tanpa metadata paginasi | "Muat lagi" selama halaman penuh | Rendah |
| B10 | Catatan maintenance tidak memajukan jadwalnya | Opsi eksplisit untuk menyelesaikan jadwal | Rendah |
| B11 | Employee tidak bisa mengubah laporannya | Hanya buat dan pantau | Rendah |
| B12 | `field` pada error validasi adalah nama field Go | Pemetaan per form | Rendah |
| B13 | Panduan filtering dan sorting di repo backend sudah usang | Kode backend dijadikan acuan | Rendah |
| B14 | `phoneNumber` diterima saat update tetapi tidak disimpan | Hanya bisa diisi saat pengguna dibuat | Rendah |
| B15 | Slice kosong di respons (daftar atau statistik) bisa dikirim sebagai `null` | Dianggap daftar kosong | Rendah |
| B16 | `dateTo` tidak mencakup hari terakhir | Kirim hari berikutnya | Rendah |
| B17 | Saran tag bisa sudah terpakai oleh kategori lain | Cek dan lanjutkan nomor sampai bebas | Rendah |
| B18 | Tanggal dan harga tidak bisa dikosongkan lewat update | Hanya bisa diganti | Rendah |

## Rujukan dari komentar kode

Komentar di `src/` memakai kode kebutuhan dan nomor bagian dari PRD versi lama.

| Rujukan | Sekarang di |
|---|---|
| `AUTH-*`, `PROF-*`, `DASH-*` | F1 sampai F4 |
| `FND-2` sampai `FND-9`, `AST-*` | F5 sampai F7, F15 |
| `FND-10` sampai `FND-13` | F16, F15 (peta), F8, F17 |
| `SCAN-*`, `LOG-*` | F8 sampai F10 |
| `MOV-*`, `MNT-*`, `ISS-*`, `NTF-*` | F11 sampai F14 |
| `CAT-*`, `LOC-*`, `USR-*` | F15, F16 |
| `I18N-1`, `A11Y-1`, `RESP-1` | F18, F19 |
| `B1` sampai `B18` | [Ketergantungan pada backend](#ketergantungan-pada-backend) |
| `PRD §6` (query keys) | [ARCHITECTURE.md](ARCHITECTURE.md#alur-utama) |
| `PRD §7` (hak akses) | [Cakupan API](#cakupan-api) dan `src/permissions.ts` |
