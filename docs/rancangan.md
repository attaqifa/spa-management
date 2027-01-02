# Rancangan Aplikasi Manajemen Bee Baby Spa

Status: **disetujui**. Tahap 1 sampai 5 selesai dan diuji di Supabase lokal.

## 1. Tujuan

Web untuk operasional harian Bee Baby Spa: mencatat booking, pelanggan, layanan, pembayaran, dan melihat rekap. Nyaman dipakai di HP.

Satu outlet. Saat ini satu bidan, bisa ditambah. Data mulai dari kosong.

**Belum termasuk:** pengingat WhatsApp otomatis, mode offline, DP atau cicilan, tarif transport per zona atau per km, banyak outlet.

## 2. Teknologi

| Bagian | Pilihan |
|---|---|
| Web | React, Vite, TypeScript (file statis) |
| Database dan login | Supabase (paket Free, region Singapura) |
| Pembuatan dan perubahan akun | Supabase Edge Function |
| Hosting web | Cloudflare (paket Free) |

## 3. Peran dan hak akses

| Kemampuan | Admin | Bidan |
|---|:---:|:---:|
| Buat dan ubah booking | ✅ | ❌ |
| Lihat jadwal | semua | miliknya saja |
| Lihat data pelanggan | semua | nama dan anak di booking miliknya |
| Lihat nomor WA dan kirim pesan ke pelanggan | ✅ | ❌ |
| Tandai selesai atau batal | ✅ | booking miliknya |
| Mengurungkan selesai | ✅ | booking miliknya, sampai 10 menit |
| Catat pembayaran (jadi lunas) | ✅ | booking miliknya |
| Koreksi atau batalkan pembayaran | ✅ | ❌ |
| Kelola pelanggan, layanan, harga, jeda, QRIS dan rekening, akun bidan | ✅ | ❌ |
| Ubah nama, email, dan password akun sendiri | ✅ | ✅ |
| Ubah nama, email, dan password akun bidan | ✅ | ❌ |
| Rekap dan ekspor data | ✅ | ❌ |

Bidan melihat total tagihan di booking miliknya karena perlu menagih. Halaman rekap tidak tersedia untuknya.

Hanya akun bidan yang bisa dipilih di booking. Admin tidak bisa ditugaskan, dan ini juga dijaga database. Jika admin ikut menangani kunjungan, buatkan akun bidan terpisah dengan email lain.

## 4. Struktur data

Semua uang disimpan sebagai bilangan bulat rupiah.

**pengguna**: id (dari Supabase Auth), nama, peran (`admin` / `bidan`), bisa_ditugaskan, aktif

**pelanggan**: id, nama_ortu, no_wa, alamat

**anak**: id, pelanggan_id, nama, tanggal_lahir *(opsional)*, umur_perkiraan_bulan *(opsional)*, umur_dicatat_pada
- Wajib salah satu: tanggal lahir atau umur perkiraan.

**layanan**: id, nama, kategori *(teks bebas, boleh kosong)*, harga, durasi_menit, aktif
- Layanan tidak dihapus, hanya dinonaktifkan.

**pengaturan**: persiapan_menit, perjalanan_menit, qris, bank, no_rekening, nama_rekening, kepala_nota *(hanya satu baris)*

**booking**: id, nomor *(urut, untuk nomor nota)*, pelanggan_id, bidan_id, tanggal, jam_mulai, lokasi (`outlet` / `homecare`), alamat_kunjungan, status (`dipesan` / `selesai` / `batal`), biaya_transport, potongan, status_bayar (`belum` / `lunas`), metode_bayar (`tunai` / `qris` / `transfer`), tanggal_bayar, catatan, diingatkan_pada *(kapan pengingat WA terakhir dibuka)*, selesai_pada *(diisi database saat statusnya menjadi selesai)*

**booking_item**: id, booking_id, anak_id, layanan_id, nama_layanan, harga, durasi_menit
- Nama, harga, dan durasi **disalin** saat booking dibuat, jadi perubahan harga tidak mengubah booking lama.

## 5. Aturan bisnis

**Booking**
- Satu booking untuk satu orang tua, berisi satu atau lebih pasangan anak dan layanan.
- Jam mulai 08.00 sampai 19.00. Selesai boleh lewat jam 19.00.
- Homecare: alamat terisi otomatis dari data pelanggan dan bisa diubah. Transport diketik manual.
- Outlet: transport selalu 0.

**Pengingat**
- Tombol Ingatkan membuka WA berisi pesan dan mencatat waktunya. Yang tampil "WA dibuka", bukan "terkirim", karena aplikasi tidak bisa memastikannya.
- Catatannya hilang jika tanggal atau jam booking diganti.

**Tandai selesai**
- Sebelum jam mulai selalu dikonfirmasi. Sesudahnya cukup sekali ketuk.
- Bidan bisa mengurungkan sampai 10 menit sejak ditandai. Setelah itu hanya admin. Batasnya diperiksa di database.

**Jadwal bentrok**
- Lama booking = jumlah durasi semua item (dikerjakan berurutan).
- Bentrok jika bidan yang sama punya booking lain yang waktunya tumpang tindih, dan statusnya bukan `batal`.
- Di antara dua booking bidan yang sama juga perlu **jeda**: persiapan (awalnya 15 menit), ditambah perjalanan (awalnya 30 menit) jika salah satunya homecare. Jarak yang kurang dari itu ditandai "Mepet". Di jadwal hanya booking yang belakangan yang ditandai, sedangkan jadwal bentrok ditandai di keduanya. Form booking menjelaskan jaraknya dan menyarankan jam kosong terdekat atau bidan lain, tetapi booking tetap bisa disimpan. Lama booking dan tagihan tidak ikut berubah.
- Kedua jeda diatur admin di halaman Layanan dan berlaku untuk semua bidan.
- Booking yang bentrok **ditolak** di form dan di database, juga saat booking batal dikembalikan ke dipesan. Yang mepet hanya diberi peringatan. Database memeriksa hanya saat jadwalnya berubah, jadi booking lama yang terlanjur bentrok tetap bisa diselesaikan dan dibayar.
- Form booking memakai kalender jam yang sama dengan halaman pelanggan. Sebelum bidan dipilih, penuh berarti tidak ada bidan yang kosong. Setelah dipilih, jam mengikuti jadwal bidan itu.
- Setelah jam dipilih, tiap bidan ditandai kosong atau bentrok di jam itu.

**Jam kosong (halaman publik)**
- Kalender jam untuk hari ini sampai 30 hari ke depan. Tiap jam bulat ditandai kosong atau penuh. Jam setengahan hanya tampil jika jam bulatnya penuh tetapi setengahnya kosong.
- Pelanggan boleh memilih lebih dari satu layanan. Lamanya adalah jumlah durasi semuanya, sama seperti booking.
- Sebuah jam kosong jika minimal satu bidan aktif bebas selama total durasi itu, termasuk jedanya. Pelanggan memilih outlet atau homecare karena jedanya berbeda.
- Hanya informasi. Booking tetap dibuat admin setelah pelanggan chat, jadi jam belum terkunci saat diketuk.
- Hari libur dan jam istirahat belum diperhitungkan. Jeda perjalanan sama untuk semua alamat.

**Tagihan**
- Layanan bersih = jumlah harga item − potongan.
- Total tagihan = layanan bersih + transport.
- Potongan tidak boleh melebihi jumlah harga item.

**Pembayaran**
- Sekali bayar penuh.
- Saat ditandai lunas, metode wajib dipilih. Tanggal bayar terisi hari ini dan bisa dikoreksi admin.
- QRIS: admin mengunggah gambar QRIS statis BNI Merchant sekali. Web membaca isinya lalu membuat kode baru berisi nominal tagihan. Ada pilihan tanpa nominal jika aplikasi bank pelanggan menolaknya.
- Transfer: nomor rekening ditampilkan dan bisa dikirim lewat WA.
- Uang masuk **dikonfirmasi petugas** dari aplikasi BNI Merchant atau mutasi rekening. Konfirmasi otomatis perlu API bank atau payment gateway dan belum termasuk.
- Pemasukan QRIS dicatat sebesar tagihan. Biaya layanan QRIS dari bank belum dikurangkan.

**Nota**
- Tersedia setelah lunas, untuk admin dan bidan di booking miliknya. Tidak tersedia jika booking batal.
- Nomornya tetap (`BB-00012`), satu nomor per booking, jadi booking yang belum dibayar atau batal membuat nomornya tampak meloncat.
- Dicetak lewat dialog cetak perangkat, lebar 58 atau 80 mm, bisa disimpan sebagai PDF atau dikirim sebagai gambar lewat WA. Tautan WA tidak bisa membawa gambar, jadi gambarnya disalin, chat ke nomor pelanggan dibuka, lalu admin menempelkannya.

**Pembatalan setelah lunas**
- Booking lunas yang dibatalkan memunculkan peringatan. Setelah uang dikembalikan, admin mengubahnya jadi `belum`.

**Umur**
- Dari tanggal lahir: dihitung otomatis.
- Dari umur perkiraan: bertambah sejak tanggal dicatat, dan ditandai "perkiraan".

## 6. Rekap

Tersedia per hari dan per bulan.

| Angka | Dasar hitung |
|---|---|
| Jumlah kunjungan | booking berstatus `selesai`, menurut **tanggal booking** |
| Pemasukan | layanan bersih dari booking `lunas`, menurut **tanggal bayar** |
| Transport | transport dari booking `lunas`, menurut tanggal bayar. **Tidak masuk pemasukan** |
| Rincian pemasukan | tunai, QRIS, dan transfer |
| Belum dibayar | tagihan booking `selesai` yang masih `belum` |

Halaman terbuka pada rekap bulanan. Pemasukan bulan berjalan dibandingkan dengan tanggal yang sama di bulan sebelumnya.

Grafik batang menampilkan pemasukan per hari: satu bulan di rekap bulanan, satu minggu di rekap harian. Angka yang sama tersedia sebagai tabel di rekap bulanan.

## 7. Halaman

| Halaman | Isi | Akses |
|---|---|---|
| Masuk | email dan password | semua |
| Jam kosong (`/jam-kosong`) | pilih layanan, tempat, dan hari, lihat jam kosong dan penuh, pilih jam lalu chat WA admin | publik, tanpa login |
| Jadwal (beranda) | daftar booking per tanggal, dibagi pagi, siang, dan sore, status dan pembayaran. Booking dengan lebih dari satu layanan menampilkan jumlah dan total lamanya. Kunjungan yang berlangsung menampilkan sisa waktu, yang berikutnya hitung mundur, dan homecare tanda berangkat sesuai jeda perjalanan (atau setelah kunjungan sebelumnya selesai). Bayar dan tandai selesai dilakukan di detail booking | semua |
| Belum beres | lewat harinya belum ditandai, belum dibayar, batal tetapi masih lunas | semua |
| Detail booking | rincian, tombol chat WA (admin), selesai, batal, lunas | semua |
| Nota (`/booking/:id/nota`) | pratinjau, cetak (semua), kirim lewat WA (admin) | semua |
| Form booking | pilih pelanggan, anak, beberapa layanan sekaligus, bidan, waktu, tempat | admin |
| Pelanggan | cari, tambah, ubah, data anak, riwayat booking | admin |
| Layanan | dikelompokkan per kategori, tambah, ubah harga dan durasi, nonaktifkan, atur jeda antar booking, QRIS, rekening, dan kepala nota | admin |
| Bidan | buat akun, ubah nama, email, dan password, nonaktifkan | admin |
| Pengaturan akun (`/akun`) | nama, email, dan password sendiri, dibuka dari nama di kanan atas. Email dan password baru perlu password sekarang | semua |
| Rekap | ringkasan dan grafik pemasukan harian dan bulanan, ekspor CSV | admin |

## 8. Keamanan

Data pelanggan berisi alamat, nomor WA, dan data anak.

- Hak akses ditegakkan di database dengan Row Level Security, bukan hanya disembunyikan di tampilan.
- Bidan mengubah status dan pembayaran lewat fungsi database khusus, sehingga tidak bisa mengubah harga atau jadwal.
- Halaman publik hanya memakai dua fungsi database yang mengembalikan nama, kategori, dan durasi layanan serta jam kosong. Tabelnya tetap tertutup tanpa login.
- Pendaftaran mandiri dimatikan. Akun hanya dibuat admin.
- Password baru mengakhiri semua sesi akun itu. Admin tidak bisa mengubah akun admin lain.
- Admin pertama dibuat manual di dashboard Supabase.
- Kunci rahasia Supabase hanya ada di Edge Function, tidak pernah di web.

## 9. Backup

Paket Free Supabase tidak menyediakan backup otomatis. Admin mengekspor CSV dari halaman Rekap, disarankan seminggu sekali.

Ekspor CSV adalah salinan data, bukan pemulihan sekali klik.

## 10. Tahapan pengerjaan

| Tahap | Isi | Selesai jika |
|---|---|---|
| 1 | Proyek, database, hak akses, login | admin dan bidan bisa masuk, bidan tidak bisa membaca data di luar haknya |
| 2 | Layanan, pelanggan, anak, akun bidan | data bisa ditambah dan diubah dari HP |
| 3 | Booking dan jadwal | booking tersimpan, yang bentrok ditolak, harga lama tidak berubah |
| 4 | Pembayaran dan tampilan bidan | bidan bisa menandai selesai dan lunas di booking miliknya |
| 5 | Rekap dan ekspor | angka cocok dengan data contoh yang dihitung manual |
| 6 | Deploy | bisa dibuka di HP lewat alamat Cloudflare |

## 11. Asumsi yang perlu dikonfirmasi

Hal berikut belum dibahas, sehingga diisi dengan dugaan:

1. **Satu booking = satu kunjungan**, walaupun berisi dua anak.
2. Zona waktu **WIB**.
3. Pilihan jam per **15 menit**.
4. Tidak ada jeda perjalanan otomatis untuk homecare.
5. Potongan mengurangi pemasukan layanan, bukan transport.

## 12. Yang perlu disiapkan pemilik

- Akun dan proyek **Supabase** (tahap 1).
- Akun **Cloudflare** (tahap 6).
- Daftar layanan dan harga, boleh diisi sendiri lewat aplikasi.
