# Pengujian

## Tes otomatis

```sh
npm run lint
npm run test
npm run build
```

`lint` menjalankan oxlint, `test` menjalankan Vitest di environment `node`, dan `build` menjalankan `tsc -b` lalu `vite build`.

Ada 15 file tes `*.test.ts` di `src/`, untuk logika murni:

| Area | File |
|---|---|
| API client dan hak akses | `api/client.test.ts`, `permissions.test.ts` |
| Impor | `features/import/core.test.ts`, `features/import/specs.test.ts` |
| Scan | `features/scan/lookup.test.ts`, `features/scan/queue.test.ts` |
| Aset dan pergerakan | `features/assets/duplicate.test.ts`, `features/movements/rules.test.ts` |
| Utilitas | `lib/demo`, `download`, `formErrors`, `list`, `notificationLink`, `translations`, `upload` |

## CI

Pada pull request dan push ke `main` yang menyentuh aplikasi: lint dan tes, pemindaian keamanan source, dan build container dengan pemeriksaan `/healthz` bila diperlukan (`.github/workflows/ci.yaml`). Perubahan dokumentasi saja hanya menjalankan pemindaian secret.

## Tes manual

Belum ada hasil acceptance yang tercatat untuk halaman setelah login. Daftar yang perlu dicoba ada di [pemeriksaan terbuka](PRD.md#pemeriksaan-terbuka). Pakai API lokal atau testing, bukan data production.

## Yang belum diuji

- Rendering komponen dan halaman; tidak ada tes komponen.
- End-to-end di browser.
- Kamera, GPS, dan torch di perangkat nyata.
- Konfigurasi nginx.
