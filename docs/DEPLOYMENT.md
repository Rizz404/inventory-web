# Deployment

## Environment

| Environment | File | Keterangan |
|---|---|---|
| Lokal | `docker-compose.yml` | Hanya untuk memeriksa image |
| Staging | `compose.staging.yaml` | Dijalankan CD |
| Production | `compose.production.yaml` | Dijalankan CD |

Image `docker.io/rizz404/inventory-web` berisi hasil build Vite yang disajikan nginx tanpa hak root di port 8080.

## Prasyarat

| Nama | Letak | Kegunaan |
|---|---|---|
| `API_TARGET`, `API_KEY` | `.env` di server | Tujuan dan key proxy. `API_TARGET` punya default di image |
| `APP_IMAGE`, `APP_PORT` | Diisi saat deploy | Image dan port `127.0.0.1` |
| `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` | GitHub | Publikasi image |
| `CD_SSH_KEY`, `CD_KNOWN_HOSTS`, `CD_APP_PRIVATE_KEY` | GitHub secrets | Deploy dan pencatatan deployment |

`VITE_DEMO_ACCOUNTS` dibaca saat build, dan `Dockerfile` belum meneruskannya.

## Langkah rilis

Pipeline memakai workflow bersama `Rizz404/platform-workflows` yang di-pin ke commit tertentu. Langkah di dalamnya tidak ada di repositori ini.

1. Buka pull request ke `main`; CI memeriksa perubahan.
2. Merge. CI membangun dan memublikasikan image, lalu `delivery.yaml` merilis dengan `policy: automatic`.
3. Workflow **Deploy production** bisa dijalankan manual untuk mempromosikan rilis yang ada di staging.

Perubahan yang hanya menyentuh `*.md` di root, `docs/`, `.impeccable/`, atau `.github/dependabot.yaml` hanya menjalankan pemindaian secret dan tidak dirilis. **Re-run all jobs** pada run `main` terbaru tetap merilisnya. Jaga `non-app-paths` di `.github/workflows/ci.yaml` dan `.dockerignore` tetap sinkron.

### Flash release

Untuk perubahan yang benar-benar pasti, beri label lalu merge tanpa menunggu pemeriksaannya:

```sh
gh pr edit <number> --add-label flash
gh pr merge <number> --squash --admin
```

Jalur ini melewati smoke test dan staging. Pemindaian image berjalan bersamaan dengan deployment: bila gagal, rilis sudah live, jadi perbaiki atau jalankan **Rollback production**. Tes, pemindaian secret, backup, dan health check di server tetap berjalan. Bila versi baru tidak sehat, server memulihkan image sebelumnya, tetapi production bisa mati beberapa menit.

Jalur normal dipakai bila perubahan menyentuh migration, schema, atau file SQL, bila perubahan sebelumnya belum sampai production, atau bila run adalah re-run. Jangan pakai flash untuk perubahan autentikasi atau pembayaran. Staging tetap di versi lama sampai rilis normal berikutnya.

## Verifikasi

- `GET /healthz` membalas `ok`.
- Buka halaman login dan coba masuk; `/healthz` tidak memeriksa koneksi ke API.

## Rollback

Jalankan workflow **Rollback production** dari `main`. Bila catatan deployment di GitHub tidak sesuai dengan server, jalankan **Synchronize deployment record**.
