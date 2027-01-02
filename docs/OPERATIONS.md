# Operasional

Web ini tidak menyimpan data di server, jadi operasionalnya menyangkut satu container nginx. Data, backup, dan pemulihannya menjadi urusan `inventory-api`.

## Monitoring

- `HEALTHCHECK` container memanggil `/healthz` tiap 30 detik. Pemeriksaan ini hanya membuktikan nginx hidup, bukan API.
- Tidak ada monitoring error browser atau uptime eksternal di repositori ini.

## Log

Log stdout container memakai driver `json-file`, dibatasi 3 file masing-masing 10 MB. Log akses `/healthz` dimatikan.

## Batas resource

128 MB memori, 0,5 CPU, 128 proses, semua capability dilepas, dan `no-new-privileges`.

## Backup dan pemulihan

Tidak ada volume yang perlu dicadangkan. Pulihkan dengan **Rollback production** ([DEPLOYMENT](DEPLOYMENT.md#rollback)).

## Penanganan gangguan

| Gejala | Periksa |
|---|---|
| Semua request `/api` gagal karena key | `API_KEY` di `.env` server, lalu buat ulang container |
| Request `/api` membalas 502 | `API_TARGET` dan status `inventory-api` |
| Memuat ulang `/assets/<id>` membalas 404 | Batasan konfigurasi nginx, lihat [ARCHITECTURE](ARCHITECTURE.md#batasan-yang-diketahui) |
| Panel akun demo tidak muncul | `VITE_DEMO_ACCOUNTS` tidak masuk ke build |
| Reset password: kode ditolak setelah API restart | Minta kode baru |
| Data demo berubah | Reseed di backend |
| Employee mendapat "tidak ditemukan" atau akses ditolak | Server membatasi Employee ke [data miliknya](PRD.md#perilaku-untuk-employee) |
