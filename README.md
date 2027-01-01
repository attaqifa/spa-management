# Bee Baby Spa: aplikasi manajemen

Rancangan: [docs/rancangan.md](docs/rancangan.md).

## Menjalankan di komputer sendiri

Butuh Node.js dan Docker Desktop (harus sedang berjalan).

```powershell
npm install
```

```powershell
npx supabase start
```

Salin `.env.example` menjadi `.env.local`, lalu isi publishable key dari `npx supabase status` dan nomor WhatsApp admin.

```powershell
npm run akun:lokal
```

```powershell
npm run dev
```

Email dan password akun contoh ada di `scripts/akun-lokal.mjs`.

## Menguji

Hitungan (rekap, bentrok, umur, CSV):

```powershell
npm test
```

Hak akses database:

```powershell
npm run test:akses
```

## Mengonlinekan

Lihat [docs/deploy.md](docs/deploy.md).
