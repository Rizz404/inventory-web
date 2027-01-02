# Keputusan teknis

## D01. SPA statis dengan API key disuntikkan proxy
- Tanggal: 2026-12-11
- Status: Diterima

**Konteks:** setiap request `/api/v1` wajib membawa `X-API-Key`, dan apa pun yang ada di bundle browser bisa dibaca.

**Pilihan:** key di variabel `VITE_`, server aplikasi sendiri, atau proxy di depan file statis.

**Keputusan:** proxy Vite saat development, nginx di production.

**Alasan:** key tetap di server (tercatat di komentar `vite.config.ts` dan template nginx).

**Konsekuensi:** browser memakai satu origin. Proxy tetap bisa dipakai siapa pun yang membuka web, jadi perlindungan data bergantung pada autentikasi backend.

**Bukti:** `d18d630`, `c7ba21b`; `vite.config.ts`, `nginx/default.conf.template`.

## D02. Access token di memori, refresh token di localStorage
- Tanggal: 2026-12-11
- Status: Diterima

**Konteks:** sesi harus bertahan setelah halaman dimuat ulang, dan backend tidak menyediakan cookie httpOnly.

**Pilihan:** kedua token di `localStorage`, atau hanya refresh token.

**Keputusan:** hanya refresh token yang disimpan.

**Alasan:** tercatat di komentar `src/api/client.ts`.

**Konsekuensi:** access token tidak tertinggal di disk, tetapi refresh token tetap terbaca bila ada XSS.

**Bukti:** `d18d630`; `src/api/client.ts`.

## D03. Satu tabel izin untuk guard, menu, dan tombol
- Tanggal: 2026-12-14
- Status: Diterima

**Konteks:** tiga peran dengan hak berbeda di banyak halaman.

**Pilihan:** cek peran tersebar, atau satu tabel.

**Keputusan:** `PERMISSIONS` di `src/permissions.ts` yang meniru middleware backend, dan lebih ketat untuk halaman tertentu.

**Alasan:** tercatat di komentar file tersebut.

**Konsekuensi:** mudah diuji, tetapi harus diubah manual bila backend berubah, dan bukan batas keamanan.

**Bukti:** `fe23d0c`; `src/permissions.test.ts`.

## D04. Data Matrix dibuat dan dibaca di browser
- Tanggal: 2026-12-14
- Status: Diterima

**Konteks:** backend menyimpan gambar label dan membuat lembar cetak, tetapi tidak membuat gambar Data Matrix.

**Pilihan:** menambah pembuatan gambar di backend, memakai `BarcodeDetector`, atau library di browser.

**Keputusan:** bwip-js untuk membuat, zxing-wasm untuk membaca, keduanya dimuat saat dipakai.

**Alasan:** PRD lama memilih zxing-wasm karena dukungan kamera berbeda antar browser.

**Konsekuensi:** tidak butuh perubahan backend; file wasm cukup besar.

**Bukti:** `0ec20e0`, `484d81c`; `src/lib/datamatrix.ts`, `src/features/scan/decoder.ts`.

## D05. Leaflet dengan wrapper sendiri
- Tanggal: 2026-12-14
- Status: Diterima

**Konteks:** dibutuhkan pin lokasi dan pemilih koordinat.

**Pilihan:** `react-leaflet` atau wrapper kecil.

**Keputusan:** wrapper di `src/components/map/`.

**Alasan:** PRD lama mencatat lisensi Hippocratic milik `react-leaflet` tidak disetujui OSI.

**Konsekuensi:** siklus hidup peta diurus sendiri.

**Bukti:** `86583fc`; `src/components/map/LeafletMap.tsx`.

## D06. SheetJS disimpan di vendor/
- Tanggal: 2026-12-14
- Status: Diterima

**Konteks:** registry npm berhenti di `xlsx@0.18.5` yang punya advisory.

**Pilihan:** versi npm lama, URL tarball, atau menyimpan tarball.

**Keputusan:** tarball 0.20.3 di `vendor/`, dipasang dengan `file:`.

**Alasan:** tercatat di [vendor/README.md](../vendor/README.md).

**Konsekuensi:** build tidak bergantung pada CDN; pembaruan harus manual dan Dependabot tidak mencakupnya.

**Bukti:** `54a9622`.

## D07. Flash release untuk perubahan yang pasti
- Tanggal: 2026-12-29
- Status: Diterima

**Konteks:** pipeline normal menunggu pemeriksaan pull request dan staging.

**Pilihan:** selalu jalur normal, atau jalur cepat dengan label.

**Keputusan:** label `flash` mengirim langsung ke production.

**Alasan:** ditulis belakangan dari rancangannya: memangkas waktu tunggu untuk perubahan berisiko rendah.

**Konsekuensi:** lebih cepat, tetapi tanpa staging dan pemindaian image tidak lagi memblokir rilis.

**Bukti:** `64e7f2e`; `.github/workflows/ci.yaml`, [DEPLOYMENT](DEPLOYMENT.md#flash-release).
