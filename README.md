# inventory-web

Web client untuk sistem inventaris aset perusahaan yang multibahasa. Admin, Staff, dan Employee bisa melacak setiap aset: di mana, dipegang siapa, kondisinya, perawatannya, dan masalah yang dilaporkan. Backend-nya ada di repositori terpisah, `inventory-api`.

## Fitur utama

- Daftar aset dengan pencarian, filter, ekspor PDF/Excel, duplikasi, dan impor spreadsheet.
- Label Data Matrix dibuat di browser, lalu dipindai dengan kamera ponsel atau diketik manual.
- Stock-opname dengan antrean scan yang tahan koneksi lemah.
- Pergerakan aset, jadwal dan catatan maintenance, serta laporan masalah.
- Dashboard, statistik bergrafik, peta lokasi, dan notifikasi.
- Tampilan sesuai peran dalam bahasa Inggris, Indonesia, dan Jepang.

## Tech stack

| Bagian | Teknologi |
|---|---|
| UI | React 19, TypeScript, Vite 8, Tailwind CSS 4 |
| Routing dan data | TanStack Router, TanStack Query |
| Form | react-hook-form, zod |
| Bahasa | i18next |
| Scan dan label | zxing-wasm, bwip-js |
| Grafik, peta, spreadsheet | Recharts, Leaflet, SheetJS (vendored) |
| Pengujian | Vitest, oxlint |
| Runtime | nginx dalam container Docker |

## Cara kerja

```mermaid
flowchart LR
  B[Browser] --> N[nginx atau proxy Vite]
  N -->|X-API-Key| A[inventory-api]
```

Browser hanya memanggil `/api` di origin yang sama. Proxy menambahkan API key, sehingga key tidak ikut ke bundle. Rinciannya di [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Memulai

### Prasyarat

- Node.js 26 (versi yang dipakai CI dan `Dockerfile`) dan npm.
- Akses ke instance `inventory-api` beserta API key-nya.

### Instalasi

```sh
npm ci
```

Salin `.env.example` menjadi `.env.local`, lalu isi:

| Variabel | Kegunaan |
|---|---|
| `API_TARGET` | Alamat `inventory-api` tujuan proxy |
| `API_KEY` | API key yang ditambahkan proxy. Jangan diberi awalan `VITE_` |
| `VITE_DEMO_ACCOUNTS` | Opsional. Akun demo di halaman login, dibaca saat build |

Bila `API_TARGET` kosong, proxy memakai API production proyek. Isi dengan API lokal atau testing agar data production tidak ikut berubah.

SheetJS dipasang dari tarball di `vendor/`; lihat [vendor/README.md](vendor/README.md).

### Menjalankan

```sh
npm run dev
```

Untuk memeriksa image Docker secara lokal (membaca `.env.local`, port `127.0.0.1:8080`):

```sh
docker compose up --build
```

## Pengujian

```sh
npm run lint
npm run test
npm run build
```

Lihat [docs/TESTING.md](docs/TESTING.md).

## Rilis

Merge ke `main` membangun image dan merilisnya otomatis. Perubahan yang hanya menyentuh dokumentasi tidak dirilis. Jalur lengkap, termasuk flash release, ada di [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Dokumentasi

| Dokumen | Dibaca ketika |
|---|---|
| [PRODUCT.md](PRODUCT.md) | Ingin tahu pengguna dan prinsip produk |
| [DESIGN.md](DESIGN.md) | Mengubah tampilan |
| [docs/PRD.md](docs/PRD.md) | Melihat status fitur, cakupan API, dan celah backend |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Memahami kode |
| [docs/TESTING.md](docs/TESTING.md) | Menguji perubahan |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Merilis atau rollback |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Menangani gangguan |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Mencari alasan keputusan teknis |
| [docs/CASE-STUDY.md](docs/CASE-STUDY.md) | Membaca ringkasan proyek |
| [CHANGELOG.md](CHANGELOG.md) | Melihat perubahan |
| [SECURITY.md](SECURITY.md) | Melaporkan celah keamanan |

## Status

Aktif, proyek portofolio. Fitur utama sudah ada di kode, tetapi halaman setelah login belum diperiksa secara visual dan scan belum diuji di ponsel nyata. Data demo bersifat sintetis. Hak akses di UI bukan pengaman; pembatasan data ditegakkan backend, dengan beberapa [celah yang tersisa](docs/PRD.md#ketergantungan-pada-backend). Daftar lengkapnya di [pemeriksaan terbuka](docs/PRD.md#pemeriksaan-terbuka).
