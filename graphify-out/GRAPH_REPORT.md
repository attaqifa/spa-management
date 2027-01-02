# Graph Report - spa-admin  (2027-01-01)

## Corpus Check
- 78 files · ~50,146 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 3, .woff2 2, .jsonc 2)

## Summary
- 551 nodes · 1861 edges · 20 communities (18 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 26 edges (avg confidence: 0.9)
- Token cost: 559,584 input · 0 output

## Community Hubs (Navigation)
- Halaman dan Akses Data
- Jadwal dan Rincian Booking
- Utilitas Waktu dan Form Booking
- Jam Kosong dan Pilih Layanan
- Rekap, Grafik dan Ekspor
- Uji Akses Database
- Dependensi dan Skrip Deploy
- Aksi dan Status Booking
- Pembayaran dan QRIS
- Supabase Lokal dan README
- Panduan Bidan
- Rancangan Tabel Data
- Konfigurasi TypeScript
- Panduan Customer
- Panduan Deploy
- Panduan Admin
- Autentikasi dan Titik Masuk
- Edge Function Akun
- Prop Batal dan Selesai
- Prop Ortu

## God Nodes (most connected - your core abstractions)
1. `Gagal()` - 35 edges
2. `Formulir()` - 34 edges
3. `RincianBooking()` - 34 edges
4. `useData()` - 34 edges
5. `react` - 31 edges
6. `Jadwal()` - 31 edges
7. `hariIni()` - 30 edges
8. `kabarkan()` - 28 edges
9. `AksiBooking()` - 27 edges
10. `BarisBooking()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `Pengaturan .env.production.local` --semantically_similar_to--> `Pengaturan .env.local (VITE_*)`  [INFERRED] [semantically similar]
  docs/deploy.md → README.md
- `deploy` --references--> `Pengaturan .env.production.local`  [INFERRED]
  package.json → docs/deploy.md
- `test:akses` --conceptually_related_to--> `Row Level Security`  [INFERRED]
  package.json → docs/rancangan.md
- `Proyek Pages beebabyspa` --references--> `deploy`  [EXTRACTED]
  docs/deploy.md → package.json
- `Jika ada masalah` --references--> `docs/deploy.md: Panduan deploy`  [EXTRACTED]
  PANDUAN.md → docs/deploy.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Alur booking customer sampai pasti** — docs_rancangan_halaman_jam_kosong_jam_kosong, docs_rancangan_aturan_jam_kosong, panduan_booking_lewat_whatsapp, docs_rancangan_peran_admin, docs_rancangan_halaman_form_booking [INFERRED 0.95]
- **Alur tagihan, pembayaran, dan nota** — docs_rancangan_tagihan_dan_layanan_bersih, docs_rancangan_pembayaran_lunas_sekali_bayar, docs_rancangan_qris_dengan_nominal, docs_rancangan_transfer_bank, docs_rancangan_konfirmasi_uang_masuk_oleh_petugas, docs_rancangan_halaman_nota_booking_id_nota [INFERRED 0.95]
- **Urutan deploy ke produksi** — docs_deploy_proyek_supabase_online_paket_free, docs_deploy_kirim_migrasi_supabase_db_push, docs_deploy_kirim_fungsi_buat_bidan_dan_ubah_akun, docs_deploy_admin_pertama, docs_deploy_pengaturan_env_production_local, docs_deploy_proyek_pages_beebabyspa, docs_deploy_domain_bee_attaq_my_id [EXTRACTED 1.00]

## Communities (20 total, 2 thin omitted)

### Community 0 - "Halaman dan Akses Data"
Cohesion: 0.07
Nodes (70): react, @supabase/supabase-js, Akun(), DataAkun, FormAkun(), Isian(), simpan(), App() (+62 more)

### Community 1 - "Jadwal dan Rincian Booking"
Cohesion: 0.11
Nodes (54): react-router-dom, catatPengingat(), AksiCepat(), Prop, TautanIngat(), catat(), useAuth(), BarisBooking() (+46 more)

### Community 2 - "Utilitas Waktu dan Form Booking"
Cohesion: 0.09
Nodes (35): belum, rentang(), JAM, Ortu, Pilihan, PropIsian, Grafik(), Kolom (+27 more)

### Community 3 - "Jam Kosong dan Pilih Layanan"
Cohesion: 0.08
Nodes (38): Bee Babyspa wordmark (single-path navy SVG), Formulir(), bentrokPada(), bertabrakan(), diRentang(), jamKosong(), jamMepet(), jedaKe() (+30 more)

### Community 4 - "Rekap, Grafik dan Ekspor"
Cohesion: 0.09
Nodes (36): ambilSemua(), Baris, EKSPOR, Sel, Tabel, unduh(), Batang, Botol (+28 more)

### Community 5 - "Uji Akses Database"
Cohesion: 0.07
Nodes (27): akunBaru, akunUbah, akunUji, anonim, aturJeda(), batalkan, bayar(), bidanBaru (+19 more)

### Community 6 - "Dependensi dan Skrip Deploy"
Cohesion: 0.08
Nodes (30): dependencies, jsqr@^1.4.0, qrcode-generator@^2.0.4, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, @supabase/supabase-js@^2.121.0, devDependencies (+22 more)

### Community 7 - "Aksi dan Status Booking"
Cohesion: 0.11
Nodes (17): catatBayar(), pesanGalat(), tandaiStatus(), urungkanSelesai(), Aksi, AksiBooking(), jalankan(), selesaikan() (+9 more)

### Community 8 - "Pembayaran dan QRIS"
Cohesion: 0.15
Nodes (14): FormBayar(), pilihGambar(), ubah(), tulisToko(), bacaGambarQr(), AturanBayar, useAturanBayar(), CaraBayar() (+6 more)

### Community 9 - "Supabase Lokal dan README"
Cohesion: 0.18
Nodes (15): scripts, akun:lokal, build, dev, preview, test, test:akses, README.md: Bee Baby Spa aplikasi manajemen (+7 more)

### Community 10 - "Panduan Bidan"
Cohesion: 0.14
Nodes (14): BNI Merchant, Halaman Belum beres, Halaman Detail booking, Halaman Jadwal, Halaman Masuk, Halaman Pengaturan akun (/akun), Pembayaran lunas sekali bayar, Pengingat WhatsApp (+6 more)

### Community 11 - "Rancangan Tabel Data"
Cohesion: 0.24
Nodes (14): Admin pertama, docs/rancangan.md: Rancangan Aplikasi Manajemen Bee Baby Spa, Halaman Nota (/booking/:id/nota), Halaman Pelanggan, Nomor nota tetap, Peran Admin, Tabel anak, Tabel booking (+6 more)

### Community 12 - "Konfigurasi TypeScript"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noUnusedLocals (+6 more)

### Community 13 - "Panduan Customer"
Cohesion: 0.21
Nodes (13): Pesan salam WhatsApp Business, Biaya transport, Halaman Jam kosong (/jam-kosong), Homecare, Outlet, Pemasukan menurut tanggal bayar, Potongan, Tagihan dan layanan bersih (+5 more)

### Community 14 - "Panduan Deploy"
Cohesion: 0.27
Nodes (11): docs/deploy.md: Panduan deploy, Domain bee.attaq.my.id, IDCloudHost, Kirim migrasi (supabase db push), Pengaturan .env.production.local, Proyek Pages beebabyspa, Proyek Supabase online (paket Free), Rollback versi web (+3 more)

### Community 15 - "Panduan Admin"
Cohesion: 0.33
Nodes (10): Daftar periksa dari HP, Ekspor CSV sebagai backup, Halaman Bidan, Halaman Form booking, Halaman Layanan, Halaman Rekap, QRIS dengan nominal, Tabel pengaturan (+2 more)

### Community 16 - "Autentikasi dan Titik Masuk"
Cohesion: 0.21
Nodes (7): Keadaan, Konteks, Pengguna, PenyediaAuth(), lupakanData(), router, Rusak()

### Community 17 - "Edge Function Akun"
Cohesion: 0.24
Nodes (6): Kirim fungsi buat-bidan dan ubah-akun, Supabase Edge Function, cors, cors, klien(), passwordBenar()

## Ambiguous Edges - Review These
- `Jeda antar booking` → `Asumsi tanpa jeda perjalanan otomatis homecare`  [AMBIGUOUS]
  docs/rancangan.md · relation: conceptually_related_to

## Knowledge Gaps
- **5 isolated node(s):** `Potongan`, `Transfer bank`, `Tahapan pengerjaan`, `React, Vite, TypeScript`, `IDCloudHost`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 130 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `README.md: Bee Baby Spa aplikasi manajemen` connect `Supabase Lokal dan README` to `Halaman dan Akses Data`, `Utilitas Waktu dan Form Booking`, `Panduan Bidan`, `Rancangan Tabel Data`, `Panduan Customer`, `Panduan Deploy`, `Panduan Admin`, `Autentikasi dan Titik Masuk`, `Edge Function Akun`?**
  _High betweenness centrality (0.174) - this node is a cross-community bridge._
- **What connects `Potongan`, `Transfer bank`, `Tahapan pengerjaan` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Halaman dan Akses Data` be split into smaller, more focused modules?**
  _Cohesion score 0.07429526994744386 - nodes in this community are weakly interconnected._
- **Why does `@supabase/supabase-js` connect `Halaman dan Akses Data` to `Uji Akses Database`, `Dependensi dan Skrip Deploy`, `Supabase Lokal dan README`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Should `Jadwal dan Rincian Booking` be split into smaller, more focused modules?**
  _Cohesion score 0.11082693947144075 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Halaman dan Akses Data` to `Jadwal dan Rincian Booking`, `Utilitas Waktu dan Form Booking`, `Jam Kosong dan Pilih Layanan`, `Rekap, Grafik dan Ekspor`, `Dependensi dan Skrip Deploy`, `Aksi dan Status Booking`, `Pembayaran dan QRIS`, `Autentikasi dan Titik Masuk`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Jeda antar booking` and `Asumsi tanpa jeda perjalanan otomatis homecare`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._