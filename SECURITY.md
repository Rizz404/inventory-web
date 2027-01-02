# Kebijakan keamanan

## Versi yang didukung

Hanya versi terbaru di `main`.

## Melaporkan celah

Jangan buka issue publik. Gunakan **Report a vulnerability** di tab Security repositori GitHub ini. Bila tombol tersebut tidak tersedia, hubungi pemilik repositori lewat profil GitHub-nya tanpa menyertakan detail teknis di tempat publik.

Sertakan langkah reproduksi, dampak, dan bagian yang terkena. Jangan mengakses atau mengubah data yang bukan milik akun uji.

## Yang bisa diharapkan

Ini proyek portofolio yang dikelola satu orang, jadi tidak ada jaminan waktu respons. Laporan yang valid akan diperbaiki di `main`.

## Batas yang sudah diketahui

- Hak akses di UI bukan pengaman; penegakan ada di `inventory-api`.
- Pembatasan data per peran ditegakkan backend; batasan yang tersisa tercatat di [B1 dan B2](docs/PRD.md#ketergantungan-pada-backend).
- Refresh token disimpan di `localStorage`, dan logout tidak mencabut token.
