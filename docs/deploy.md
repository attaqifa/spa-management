# Panduan deploy

Database dan login ada di Supabase, web ada di Cloudflare. Semua perintah dijalankan dari folder proyek.

Password dan kunci rahasia diisi sendiri oleh pemilik. Jangan dikirim lewat chat dan jangan disimpan di Git.

## 1. Proyek Supabase

Sebaiknya memakai akun milik usaha, bukan akun pribadi. Paket Free membatasi dua proyek aktif per orang, dihitung dari semua organisasi tempat orang itu menjadi Owner atau Administrator. Karena itu, jangan mengundang akun yang kuotanya sudah penuh sebagai Owner atau Administrator.

1. Daftar di <https://supabase.com>, lalu buat proyek baru.
2. Region: **Southeast Asia (Singapore)**.
3. Simpan password database di pengelola password.
4. Di pengaturan Authentication, matikan **Allow new users to sign up**.

Langkah 4 wajib. Pengaturan di `supabase/config.jsonc` hanya berlaku untuk database lokal.

## 2. Isi database dan fungsi

Masuk dengan akun Supabase usaha:

```powershell
npx supabase login
```

Hubungkan ke proyek. Ganti `REF_PROYEK` dengan 20 huruf di alamat dashboard (`supabase.com/dashboard/project/REF_PROYEK`):

```powershell
npx supabase link REF_PROYEK
```

Lihat dulu apa yang akan dijalankan. Harus muncul tiga migrasi:

```powershell
npx supabase db push --remote --dry-run
```

Jalankan:

```powershell
npx supabase db push --remote
```

Kirim fungsi pembuat akun bidan:

```powershell
npx supabase functions deploy buat-bidan --use-api
```

Jangan menjalankan `supabase config push`. Perintah itu mengirim pengaturan lokal ke proyek online.

## 3. Admin pertama

1. Di dashboard, buka Authentication, Users, lalu tambah pengguna dengan email dan password. Centang konfirmasi otomatis.
2. Buka SQL Editor, ganti nama dan email, lalu jalankan:

```sql
insert into pengguna (id, nama, peran)
select id, 'Nama Admin', 'admin' from auth.users where email = 'email-admin';
```

Hasilnya harus satu baris. Kalau nol, emailnya tidak cocok. Akun bidan dibuat dari halaman Bidan di aplikasi.

## 4. Web di Cloudflare

Buat file `.env.production.local` di folder proyek. File ini diabaikan Git. Isinya dari dialog **Connect** di dashboard Supabase:

```
VITE_SUPABASE_URL=https://REF_PROYEK.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Kunci yang diawali `sb_secret_` tidak boleh dipakai di sini. Skrip deploy menolaknya, juga menolak alamat database lokal.

Masuk ke akun Cloudflare usaha:

```powershell
npx wrangler login
```

Buat proyek Pages, sekali saja. `--force` diperlukan karena tanpa itu Wrangler mengalihkan ke Workers, yang mengharuskan seluruh DNS domain pindah ke Cloudflare:

```powershell
npx wrangler pages project create beebabyspa --production-branch main --force
```

Periksa tanpa mengirim:

```powershell
npm run deploy -- --dry-run
```

Kirim:

```powershell
npm run deploy
```

Alamat web: `https://beebabyspa.pages.dev`.

### Alamat sendiri: bee.attaq.my.id

DNS `attaq.my.id` tetap di IDCloudHost. Jangan ganti nameserver, karena domain itu juga dipakai website lain. Urutannya penting, kalau terbalik muncul error 522:

1. Dashboard Cloudflare: Workers & Pages, `beebabyspa`, Custom domains, **Set up a custom domain**, isi `bee.attaq.my.id`.
2. Panel DNS IDCloudHost: tambah catatan CNAME dengan nama `bee` dan tujuan `beebabyspa.pages.dev`.
3. Tunggu sampai statusnya aktif di dashboard Cloudflare.

Kalau alamat ini suatu saat dilepas, hapus CNAME dulu, baru hapus dari Custom domains.

## 5. Periksa dari HP

- [ ] Admin bisa masuk, dan halaman Rekap tetap terbuka setelah dimuat ulang.
- [ ] Admin membuat akun bidan dari halaman Bidan.
- [ ] Admin menambah layanan, pelanggan, dan satu booking percobaan.
- [ ] Bidan masuk dari HP lain, hanya melihat booking miliknya, lalu menandai selesai dan lunas.
- [ ] Angka di Rekap cocok.
- [ ] Ekspor CSV terunduh dan bisa dibuka.

Booking percobaan ikut terhitung di Rekap. Batalkan sebelum mulai dipakai, atau hapus lewat dashboard Supabase.

## 6. Setelah online

- **Backup:** ekspor CSV dari halaman Rekap seminggu sekali. Paket Free tidak punya backup otomatis.
- **Proyek dijeda:** Supabase menjeda proyek Free yang aktivitasnya rendah selama 7 hari, misalnya saat libur panjang. Ada email peringatan sebelumnya. Proyek dapat dipulihkan dari dashboard sampai 1 tahun setelah dijeda.
- **Bidan lupa password:** belum bisa diganti dari aplikasi. Lakukan dari dashboard Supabase.
- **Mengirim versi baru:** jika ada migrasi baru, jalankan `npx supabase db push --remote` dulu, baru `npm run deploy`.
- **Versi baru bermasalah:** di dashboard Cloudflare, buka `beebabyspa`, Deployments, pilih versi sebelumnya, lalu Rollback. Database tidak ikut kembali.
