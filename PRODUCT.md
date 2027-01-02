# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

SPA Vite + React + TypeScript (pilihan pemilik). Routing dan data: TanStack Router dan TanStack Query. Form: react-hook-form + zod. i18n: i18next. Package manager: npm. Backend-nya `inventory-api` berbasis Go/Fiber (`https://inventory-api.nexlabs.cloud`, route di bawah `/api/v1`).

## Users

Tiga peran dari backend, semuanya masuk cakupan:

- **Admin**: menyiapkan data master (kategori, lokasi, pengguna), mendaftarkan aset, memantau statistik, menjadwalkan maintenance, mengirim notifikasi, mengekspor laporan. Umumnya di meja.
- **Staff**: menjalankan stock-opname (cek fisik dengan memindai stiker Data Matrix), memindahkan dan menyerahkan aset, mencatat maintenance, menyelesaikan laporan masalah. Sering memakai ponsel sambil berjalan.
- **Employee**: melihat aset yang diserahkan kepadanya, melaporkan masalah, mengikuti status laporan, membaca notifikasi.

Audiens nyata build ini adalah pengunjung portofolio yang menilai hasil kerja, masuk dengan akun demo, dan berpindah antar peran.

## Product Purpose

Web client untuk sistem inventaris aset perusahaan yang multibahasa: melacak setiap aset fisik, lokasinya, pemegangnya, kondisinya, maintenance, dan masalah yang dilaporkan, dengan jejak audit berupa scan dan pergerakan. Berhasil bila setiap kemampuan backend untuk tiap peran bisa dipakai dari browser, dan pengunjung memahami sistemnya dalam beberapa menit setelah login.

## Positioning

Bukan admin CRUD generik. Mekanisme khas backend adalah produknya: tag Data Matrix per aset dengan log scan (metode, hasil, GPS), catatan pergerakan formal yang memperbarui lokasi dan pemegang, jadwal maintenance berulang dengan interval dan auto-complete, serta data master terjemahan (en-US, ja-JP, id-ID) sesuai bahasa pengguna.

## Operating Context

- Stock-opname dilakukan di ponsel, berdiri, satu tangan, cahaya tidak menentu; pekerjaan admin di desktop dengan tabel padat.
- Data berupa data demo hasil seed (aset, kategori, lokasi, pengguna, log).
- Ekspor (PDF/Excel) dan lembar label Data Matrix dibuat backend; gambar label tiap aset dibuat di browser.

## Capabilities and Constraints

- Auth: login email + password, JWT access + refresh, lupa/verifikasi/reset password. Peran ada di token.
- Setiap panggilan `/api/v1` butuh `X-API-Key`; frontend tidak pernah membawanya. Development memakai proxy Vite, production memakai reverse proxy nginx.
- Bahasa lewat `Accept-Language`; data master membawa terjemahan per bahasa, jadi form buat dan ubah mengumpulkan terjemahan per bahasa.
- Daftar mendukung paginasi offset dan cursor, pencarian, filter, sort; sebagian besar resource punya endpoint statistik, count, bulk create/delete, dan ekspor.
- Celah backend yang diketahui (frontend tidak boleh dianggap pengaman): "bukan aset milikmu" untuk Employee tidak ditegakkan di server. Daftarnya di [docs/PRD.md](docs/PRD.md#ketergantungan-pada-backend).
- Swagger backend tidak lengkap; tipe request/response diambil dari struct Go `domain/`.
- Belum diputuskan: perlindungan data demo (read-only atau reseed).

## Brand Commitments

Tidak ada. Logo di `inventory-api/assets/images` hanya placeholder dan tidak mengikat.

## Evidence on Hand

- Source dan dokumentasi backend di repositori `inventory-api`.
- Data demo hasil seed di API production, akun admin demo.
- Tidak ada testimoni, pelanggan, metrik, atau liputan. Jangan mengarang.

## Product Principles

1. Aset fisik adalah pusatnya: setiap layar menjawab di mana, dipegang siapa, dan bagaimana kondisinya.
2. Kerja lapangan diutamakan: scan dan aksi cepat bisa dilakukan satu tangan di ponsel.
3. Tiap peran hanya melihat yang bisa ia kerjakan; tidak ada tombol mati untuk aksi terlarang.
4. Multibahasa sejak dasar, bukan tempelan: UI dan data sama-sama berganti bahasa.
5. Demo yang jujur: data sintetis diberi label; tanpa klaim karangan.

## Accessibility & Inclusion

Target WCAG 2.2 AA. Teks Jepang harus tampil benar (fallback font CJK). Tabel dan form bisa dioperasikan dengan keyboard; scan kamera selalu punya alternatif input manual.
