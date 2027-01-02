# Arsitektur

## Gambaran umum

```mermaid
flowchart LR
  U[Browser: SPA React] -->|file statis| N[nginx]
  U -->|/api/v1| N
  N -->|menambah X-API-Key| A[inventory-api]
  U -->|tile peta| O[OpenStreetMap]
  A --> C[(Database dan Cloudinary)]
```

Saat development, peran nginx diambil alih proxy Vite (`vite.config.ts`). Backend berada di repositori terpisah, `inventory-api`; repositori ini tidak punya database.

## Komponen

| Komponen | Tanggung jawab | Lokasi |
|---|---|---|
| Routing | Halaman, guard peran, filter di URL | `src/routes/`, `src/routeTree.gen.ts` (dibuat otomatis) |
| API client | Request, bahasa, refresh token, error, tipe | `src/api/` |
| Sesi dan hak akses | Login, logout, tabel izin | `src/auth.ts`, `src/permissions.ts`, `src/nav.ts` |
| Fitur | Form dan alur per domain | `src/features/` |
| Komponen UI | Tabel, dialog, grafik, peta, label | `src/components/` |
| Utilitas | Unggah, unduh, daftar, error form, terjemahan | `src/lib/` |
| Bahasa | `en`, `id`, `ja` | `src/i18n/` |
| Web server | SPA fallback, proxy API, `/healthz` | `nginx/default.conf.template`, `Dockerfile` |

## Alur utama

**Sesi.** Access token hanya di memori; refresh token di `localStorage`. Saat halaman dimuat, atau saat API membalas 401, refresh token ditukar sekali dan request lain menunggu hasil yang sama. Bila gagal, sesi dihapus dan pengguna kembali ke login.

**Data.** TanStack Query memakai key berbentuk `[resource, jenis, parameter]`. Setelah mutasi, resource terkait beserta statistiknya dibatalkan cache-nya (`src/lib/mutations.ts`). Data dianggap segar 30 detik, dan error 4xx tidak diulang.

**Hak akses.** `requireRole` menjaga halaman dan `useCan` menyembunyikan aksi, keduanya dari `src/permissions.ts`. Penegakan sesungguhnya ada di backend.

**Label dan scan.** Tag diubah menjadi PNG Data Matrix dengan bwip-js lalu diunggah ke backend. Kamera mengambil kotak di tengah tiap frame dan zxing-wasm membacanya. Log scan diantrekan lalu dikirim lewat `/scan-logs/bulk`.

## Struktur folder

```text
src/
  api/         client, resource, tipe
  components/  UI bersama, grafik, peta
  features/    assets, import, scan, maintenance, movements, ...
  i18n/        en, id, ja
  lib/         utilitas dan hook
  routes/      halaman (TanStack Router)
nginx/         template konfigurasi web server
vendor/        tarball SheetJS
```

## Data dan penyimpanan

| Lokasi | Isi |
|---|---|
| Memori | Access token, cache TanStack Query |
| `localStorage` | `inv.refreshToken`, `inv.lang`, `inv.scanQueue`, `inv.scanGps` |
| `sessionStorage` | `inv.scanSession` (daftar scan sesi ini) |

## Layanan eksternal

| Layanan | Kegunaan | Saat gagal |
|---|---|---|
| `inventory-api` | Semua data, autentikasi, ekspor | Panel error dengan tombol coba lagi; scan diantrekan |
| `tile.openstreetmap.org` | Tile peta Leaflet | Peta kosong; daftar lokasi tetap ada |
| Cloudinary (lewat backend) | Menyimpan gambar | Duplikasi tetap membuat aset tanpa label |

## Ukuran bundle

Angka dari catatan lama: `npm run build` pada 2026-12-14 (Vite 8), minified dengan gzip dalam kurung. Dependency sudah diperbarui sejak itu dan angkanya tidak diukur ulang.

| Chunk | Ukuran | Dimuat |
|---|---|---|
| `index` | 227 kB (72 kB) | Selalu: React, Router, Query, i18next, teks Inggris, app shell |
| `index.css` | 38 kB (8 kB) | Selalu |
| Font | 68 kB | Archivo; B612 Mono saat kode pertama tampil |
| `id` / `ja` | 27 kB (10 kB) / 32 kB (11 kB) | Saat bahasa dipilih |
| `ResourceInsights` (Recharts) | 476 kB (133 kB) | Halaman statistik |
| `xlsx` | 488 kB (160 kB) | Dialog impor |
| `LeafletMap` dan CSS | 150 + 15 kB (44 + 6 kB) | Peta |
| `bwip-js` | 139 kB (53 kB) | Form aset, duplikasi |
| `zxing` wasm dan reader | 959 + 45 kB (419 + 14 kB) | Saat kamera dinyalakan |
| Chunk route | 1 sampai 20 kB | Per halaman |

File wasm disajikan dari origin aplikasi, bukan CDN.

## Keamanan

- API key hanya ada di proxy. Siapa pun yang bisa membuka web juga bisa memakai proxy `/api`, jadi key tersebut bukan pengganti autentikasi pengguna.
- Refresh token di `localStorage` terbaca oleh script di origin yang sama.
- Backend membatasi Employee ke data miliknya, sehingga halaman dapat menerima 403 atau 404. Celah hak akses yang tersisa (B1, B2) tercatat di [PRD](PRD.md#ketergantungan-pada-backend). Lihat juga [SECURITY.md](../SECURITY.md).

## Batasan yang diketahui

- `location /assets/` di nginx dipakai untuk file build, tetapi `/assets/<id>` juga route SPA. Dari pembacaan konfigurasi, membuka langsung atau memuat ulang detail aset menghasilkan 404. Belum diuji.
- Antrean scan tidak dipisah per pengguna dan tidak dihapus saat logout.
- Tipe API ditulis tangan dari struct Go, jadi bisa tertinggal dari backend.

## Menjaga dokumen tetap sinkron

| Perubahan | Perbarui |
|---|---|
| Fitur atau endpoint yang dipakai | [PRD.md](PRD.md), [CHANGELOG.md](../CHANGELOG.md) |
| Struktur, penyimpanan, layanan eksternal | Dokumen ini |
| Variabel environment | `.env.example`, [README.md](../README.md), [DEPLOYMENT.md](DEPLOYMENT.md) |
| CI atau rilis | [DEPLOYMENT.md](DEPLOYMENT.md), [OPERATIONS.md](OPERATIONS.md) |
| Token atau komponen visual | [DESIGN.md](../DESIGN.md) |
