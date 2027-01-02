# Bee Baby Spa: aplikasi manajemen

Aplikasi web untuk operasional harian Bee Baby Spa: booking, pelanggan, layanan, pembayaran, nota, dan rekap. Dirancang untuk dipakai di HP, untuk satu outlet dengan satu atau beberapa bidan.

| Dokumen | Isi |
|---|---|
| [PANDUAN.md](PANDUAN.md) | Cara memakai aplikasi untuk admin, bidan, dan customer |
| [docs/rancangan.md](docs/rancangan.md) | Aturan bisnis, struktur data, dan hak akses |
| [docs/deploy.md](docs/deploy.md) | Mengonlinekan, admin pertama, dan perawatan |

## Fitur

- **Jadwal dan booking:** beberapa anak dan layanan dalam satu booking, di outlet atau homecare. Jadwal bidan yang bentrok ditolak, dan ada peringatan jika jedanya kurang.
- **Jam kosong:** halaman publik tanpa login di `/jam-kosong`. Customer memilih jam, lalu chat admin dengan pesan yang sudah terisi.
- **Pembayaran:** tunai, QRIS dengan nominal otomatis, atau transfer. Uang masuk dikonfirmasi petugas, bukan otomatis.
- **Nota:** dicetak di kertas 58 atau 80 mm, atau dikirim sebagai gambar lewat WhatsApp.
- **Pengingat:** membuka WhatsApp dengan pesan yang sudah terisi dan mencatat waktunya.
- **Rekap:** harian dan bulanan, dengan grafik dan ekspor CSV.

Ada dua peran yang masuk dengan akun. Admin mengelola semuanya. Bidan hanya melihat dan menangani booking miliknya. Pembatasan ini ditegakkan di database dengan Row Level Security.

## Teknologi

| Bagian | Pilihan |
|---|---|
| Web | React, Vite, TypeScript |
| Database dan login | Supabase |
| Pembuatan dan perubahan akun | Supabase Edge Function |
| Hosting web | Cloudflare Pages |

## Menjalankan di komputer sendiri

Butuh Node.js 22.19 atau lebih baru, dan Docker Desktop yang sedang berjalan.

1. Pasang dependensi:

   ```powershell
   npm install
   ```

2. Jalankan Supabase lokal:

   ```powershell
   npx supabase start
   ```

3. Salin contoh pengaturan, lalu isi `.env.local` sesuai tabel di bawah:

   ```powershell
   Copy-Item .env.example .env.local
   ```

4. Buat akun contoh. Email dan password-nya ada di [scripts/akun-lokal.mjs](scripts/akun-lokal.mjs), hanya untuk database lokal:

   ```powershell
   npm run akun:lokal
   ```

5. Jalankan web, lalu buka <http://localhost:5173>:

   ```powershell
   npm run dev
   ```

Isi `.env.local`:

| Variabel | Isi |
|---|---|
| `VITE_SUPABASE_URL` | Alamat API Supabase. Untuk lokal, biarkan seperti di contoh |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key dari `npx supabase status` |
| `VITE_NO_WA_ADMIN` | Nomor WhatsApp admin. Terlihat oleh siapa pun yang membuka `/jam-kosong` |

Semua variabel berawalan `VITE_` ikut terkirim ke browser, jadi jangan mengisinya dengan kunci rahasia (`sb_secret_...`).

Untuk menghentikan Supabase lokal:

```powershell
npx supabase stop
```

## Perintah

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Web untuk pengembangan |
| `npm run build` | Memeriksa tipe dan membuat versi produksi di `dist/` |
| `npm run preview` | Melihat hasil build |
| `npm test` | Menguji hitungan: rekap, bentrok, umur, QRIS, CSV. Tidak butuh database |
| `npm run test:akses` | Menguji hak akses di Supabase lokal. Skrip ini membuat data uji |
| `npm run akun:lokal` | Membuat akun contoh di Supabase lokal |
| `npm run deploy` | Build dan kirim web ke Cloudflare. Baca [docs/deploy.md](docs/deploy.md) dulu |

## Struktur folder

```
src/                  halaman dan komponen web
  main.tsx            pembagian halaman publik dan halaman yang perlu login
  App.tsx             menu dan rute menurut peran
  util.ts             hitungan murni, diuji oleh scripts/util.test.ts
  aset/               logo dan font
supabase/
  migrations/         struktur database, hak akses, dan fungsi
  functions/          buat-bidan dan ubah-akun
scripts/              akun contoh, pengujian, dan deploy
docs/                 rancangan dan panduan deploy
```

Perubahan struktur database dibuat sebagai file migrasi baru. Migrasi yang sudah dikirim ke database online jangan diubah.
