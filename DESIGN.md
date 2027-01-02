---
name: Inventory
description: Asset inventory web client where every asset is a printed label and every movement is a waybill.
colors:
  paper: "#f7f7f4"
  label: "#ffffff"
  ink: "#151515"
  ink-2: "#4a4843"
  ink-3: "#6b6860"
  rule: "#dcdad3"
  rule-strong: "#b9b6ac"
  kraft: "#8a6a48"
  kraft-100: "#efe6d6"
  kraft-200: "#e2d3b8"
  kraft-300: "#cdb690"
  kraft-ink: "#3d2e1e"
  sticker: "#ff5a1f"
  sticker-hover: "#f04a0f"
  sticker-ink: "#b0380b"
  sticker-tint: "#ffe7dc"
  ledger: "#1f6f5c"
  ledger-tint: "#dcefe8"
  danger: "#b42318"
  danger-tint: "#fde8e6"
typography:
  headline:
    fontFamily: "Archivo, Noto Sans JP, Hiragino Sans, Yu Gothic UI, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Archivo, Noto Sans JP, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.02em"
  stat:
    fontFamily: "Archivo, Noto Sans JP, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Archivo, Noto Sans JP, Hiragino Sans, Yu Gothic UI, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo, Noto Sans JP, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
  code:
    fontFamily: "B612 Mono, ui-monospace, Noto Sans JP, monospace"
    fontSize: "0.92em"
    fontWeight: 700
    letterSpacing: "0.02em"
rounded:
  sm: "3px"
  md: "5px"
  lg: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.sticker}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.sticker-hover}"
  button-default:
    backgroundColor: "{colors.label}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-default-hover:
    backgroundColor: "{colors.kraft-100}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.label}"
    rounded: "{rounded.md}"
    height: "36px"
  field:
    backgroundColor: "{colors.label}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "36px"
  panel:
    backgroundColor: "{colors.label}"
    rounded: "{rounded.lg}"
  chip-ok:
    backgroundColor: "{colors.ledger-tint}"
    textColor: "{colors.ledger}"
    rounded: "{rounded.sm}"
    height: "24px"
  chip-attention:
    backgroundColor: "{colors.sticker-tint}"
    textColor: "{colors.sticker-ink}"
    rounded: "{rounded.sm}"
    height: "24px"
  chip-sticker:
    backgroundColor: "{colors.sticker}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "24px"
  chip-gone:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    height: "24px"
  rail:
    backgroundColor: "{colors.kraft-200}"
    textColor: "{colors.kraft-ink}"
    width: "240px"
---

# Design System: Inventory

## Overview

**Creative North Star: "Waybill & Asset Label"**

Setiap aset adalah label thermal tercetak dan setiap pergerakan adalah waybill dengan asal dan tujuan. Antarmukanya meja gudang: stok label putih di atas kertas pucat, rail navigasi dari karton kraft, teks hitam tinta, dan satu warna nyaring, stiker prioritas oranye, yang disimpan untuk hal yang butuh tindakan. Brand hidup di detail yang disentuh operator sepanjang hari (kode dalam mono bergaya OCR, strip rute, tepi berlubang pada label), bukan di dekorasi.

Kepadatannya operasional. Tabel dan daftar memikul pekerjaan; statistik berada di baris tile yang dipisah garis tipis; form adalah kontrol web biasa di dalam dialog. Ponsel mendapat konten yang sama dalam bentuk kartu, tab bar bawah dengan aksi Scan di tengah, dan halaman scanner yang dirancang untuk satu tangan. Sistem ini menolak admin SaaS bawaan bersidebar putih, beraksen biru, dengan grid kartu seragam.

**Key Characteristics:**
- Permukaan putih label thermal di atas paper, rail kraft sebagai lapisan netral kedua.
- Satu warna perhatian (sticker orange) untuk aksi utama serta status kritis dan akan kedaluwarsa.
- Ledger green untuk OK/aktif, hitam pekat untuk yang sudah tidak ada (disposed, lost, stopped).
- Mono bergaya OCR hanya untuk kode: tag aset, serial, kode lokasi dan kategori.
- Garis tipis dan sudut hampir persegi; tepi berlubang hanya pada permukaan label.
- Kontrol web standar di mana pun; tidak ada input gambar sendiri.

## Colors

Sistem netral kertas dan tinta dengan lapisan sekunder kraft dan satu aksen berenergi tinggi.

### Primary
- **Priority Sticker Orange** (sticker): tombol utama, stiker "Act now" pada tile, prioritas kritis, bingkai panduan scanner, badge belum dibaca. Teks di atasnya ink, tidak pernah putih.
- **Sticker Ink** (sticker-ink): oranye yang sama sebagai teks di atas paper (tanggal garansi hampir habis, jumlah terlambat, pergerakan neto negatif).
- **Sticker Tint** (sticker-tint): latar chip dan baris perhatian (laporan terbuka, prioritas tinggi, notifikasi belum dibaca).

### Secondary
- **Ledger Green** (ledger, ledger-tint): status OK dan aktif, hasil sukses, hasil scan "found", pergerakan neto positif.

### Tertiary
- **Kraft Cardboard** (kraft, kraft-100/200/300, kraft-ink): rail navigasi, isian hover tombol dan baris, chip netral (prioritas sedang, paused, peran staff).

### Neutral
- **Paper** (paper): latar halaman di belakang semuanya.
- **Label White** (label): panel, tabel, dialog, input, label thermal.
- **Ink** (ink): teks isi, ikon utama, latar chip "gone".
- **Ink 2 / Ink 3** (ink-2, ink-3): teks sekunder (8.6:1 di atas paper) serta teks tersier atau placeholder (5.3:1 di atas paper).
- **Rule / Rule Strong** (rule, rule-strong): garis pemisah tipis dan border tombol. Border input memakai `--color-field-border` (#868379, 3.8:1 di atas putih) dari `src/index.css`.
- **Danger** (danger, danger-tint): tombol destruktif, error, kondisi rusak, hasil gagal.

**The One Sticker Rule.** Sticker orange menandai satu aksi terpenting atau status yang butuh orang sekarang. Bila lebih dari satu hal di layar berwarna oranye, salah satunya keliru.

**The Ink-On-Orange Rule.** Teks di atas sticker orange selalu ink (#151515); putih di atas oranye gagal kontras.

## Typography

**Body Font:** Archivo (variable, latin dan latin-ext) dengan Noto Sans JP, Hiragino Sans, dan Yu Gothic UI untuk bahasa Jepang.

**Code Font:** B612 Mono, gaya OCR, dengan fallback ui-monospace dan Noto Sans JP.

**Character:** grotesk kerja yang kokoh untuk semua yang dibaca manusia, dan mono terbaca-mesin hanya untuk yang akan dicetak scanner atau label.

### Hierarchy
- **Headline** (600, 1.5rem): judul halaman di header konten.
- **Stat** (600, 1.875rem, tabular figures): angka di tile statistik.
- **Title** (600, 1rem): judul bagian di atas panel dan judul dialog.
- **Body** (400, 0.9375rem, 1.5): teks bawaan; sel tabel memakai 0.875rem.
- **Label** (600, 0.75rem): chip dan metadata kecil.
- **Code** (B612 Mono, 700 untuk tag): tag aset, serial, dan kode, selalu dengan perlakuan `code`.

**The Codes-Only Mono Rule.** B612 Mono dipakai untuk pengenal yang mungkin diketik atau dipindai (tag, serial, kode, input kode reset) dan tidak untuk yang lain.

Bahasa Jepang memakai line breaking ketat dan boleh memecah rangkaian panjang di mana saja, karena tidak ada spasi antar kata.

## Layout

Desktop: rail kraft 240px di kiri (navigasi berkelompok: Overview, Assets, Operations, Master data, Admin), top bar sticky (pencarian aset global, bahasa, notifikasi, keluar), dan kolom konten dengan padding samping 32px. Statistik berupa baris 2 sampai 4 tile dalam satu panel bergaris tipis; halaman detail terbagi menjadi kolom label 26rem dan kolom riwayat fleksibel pada `xl`.

Ponsel (di bawah `lg`): rail menjadi drawer, tab bar bawah tetap setinggi 64px memuat empat tujuan di sekitar tombol Scan di tengah, dan konten mendapat padding bawah 112px agar tidak tertutup. Tabel menjadi kartu bertumpuk di bawah `sm`; toolbar membungkus. Breakpoint memakai bawaan Tailwind (sm 640, md 768, lg 1024, xl 1280).

Spasi berbasis 4px; panel memakai padding dalam 16px (ponsel) sampai 20px (meja), jarak antar bagian 24 sampai 32px.

## Elevation & Depth

Datar secara bawaan, dengan lapisan nada (paper, label white, kraft) yang melakukan sebagian besar kerja. Hanya ada satu bayangan: bayangan label (`0 1px 2px rgb(21 21 21 / 0.06), 0 6px 16px -6px rgb(21 21 21 / 0.14)`), untuk label thermal, item rail aktif, dialog, menu, dan bar aksi massal yang sticky.

**The Lift-Means-Label Rule.** Hanya yang berperilaku seperti label fisik atau mengambang di atas halaman (dialog, menu) yang mendapat bayangan. Panel dan tabel tetap datar dengan border tipis.

## Shapes

Sudut hampir persegi: 3px untuk chip, 5px untuk tombol dan input, 8px untuk panel dan dialog. Border berupa garis 1px. Tepi sobek berlubang (deretan titik warna paper di bagian bawah) hanya muncul pada label thermal. Avatar dan tombol Scan tengah adalah satu-satunya lingkaran.

## Components

### Buttons
- **Shape:** radius 5px, tinggi 36px (32px ringkas di baris dan bar), padding samping 14px, border rule-strong 1px.
- **Primary:** sticker orange dengan teks ink; hover menjadi sticker-hover.
- **Default:** label white dengan teks ink; hover berisi kraft-100.
- **Ghost:** border dan latar transparan, hover kraft-100; aksi baris berupa ikon memakai ini dengan label aksesibel.
- **Danger:** merah danger dengan teks putih, hanya untuk aksi destruktif yang dikonfirmasi.
- **Focus:** outline ink 2px dengan offset 2px pada setiap elemen interaktif.

### Chips
- **Style:** tinggi 24px, radius 3px, 0.75rem semibold, tanpa border kecuali chip outline (closed, completed, prioritas notifikasi rendah).
- **Tones:** OK (ledger di ledger-tint), netral (kraft-ink di kraft-100), attention (sticker-ink di sticker-tint), sticker (ink di sticker) untuk critical dan urgent, gone (paper di ink) untuk disposed, lost, dan stopped, bad (danger di danger-tint).

### Cards / Containers
- **Panel:** label white, radius 8px, border rule 1px, tanpa bayangan. Daftar di dalam panel memakai pemisah baris tipis.
- **Stat row:** satu panel dibagi 2 sampai 4 tile; tile bisa menautkan ke daftar terfilter yang diringkasnya dan membawa stiker oranye.

### Inputs / Fields
- **Style:** label white, border field-border 1px, radius 5px, tinggi 36px, placeholder ink-3, caret oranye.
- **Focus:** outline ink dengan offset 0. **Error:** border danger, pesan di bawah yang tertaut lewat `aria-describedby`.
- **Translation editor:** fieldset dengan tab en-US / id-ID / ja-JP; hanya bahasa UI aktif yang wajib.
- **Entity picker:** combobox pencarian dengan opsi kode + nama dan tombol hapus.

### Navigation
- **Rail:** latar kraft-200, teks kraft-ink, item 36px berikon dan berlabel; item aktif menjadi tab label white dengan bayangan label.
- **Bottom tabs (phone):** bar label white berisi empat item dan tombol Scan sticker orange 56px yang menonjol di atasnya.

### Thermal Label (signature)
Header detail aset dan hasil scan tampil sebagai label tercetak: kotak Data Matrix 96px, tag dalam B612 Mono tebal, nama aset, baris meta, stiker status, bayangan label, dan tepi bawah berlubang.

### Waybill Strip (signature)
Pergerakan adalah strip rute: tag dan nama (opsional), lalu perhentian FROM dan TO berupa kotak berborder dengan ikon lokasi dan orang, panah oranye di antaranya, serta tanggal dan pemindah di kanan.

### Data Visualisation
Grafik memakai ink lebih dulu, lalu ledger, sticker, dan kraft; sumbu ink-3, grid rule. Setiap grafik berada dalam figure panel dengan caption dan tabel tersembunyi visual berisi angka yang sama.

## Do's and Don'ts

### Do:
- **Do** tampilkan identitas aset sebagai label thermal dan pergerakan sebagai strip waybill di mana pun muncul.
- **Do** pakai B612 Mono untuk setiap tag, serial, dan kode, dan hanya untuk itu.
- **Do** simpan sticker orange untuk aksi utama dan status yang butuh tindakan sekarang, dengan teks ink di atasnya.
- **Do** dampingi setiap grafik dan peta dengan alternatif teks (tabel atau daftar).
- **Do** pertahankan kontrol web standar; beri gaya, jangan diganti.

### Don't:
- **Don't** pakai teks putih di atas sticker orange.
- **Don't** menambah bayangan pada panel atau tabel biasa.
- **Don't** memasang tepi berlubang pada apa pun yang bukan label.
- **Don't** memasukkan aksen biru atau sidebar putih.
- **Don't** menulis prosa atau label dengan huruf mono.
