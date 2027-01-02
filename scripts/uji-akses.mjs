// Menguji hak akses di Supabase LOKAL. Jalankan setelah `npx supabase start`:
//   npm run test:akses
// Skrip ini membuat data uji, jadi sengaja menolak alamat selain localhost.
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(
  execSync('npx supabase status -o env', { encoding: 'utf8' })
    .split('\n')
    .map((b) => b.match(/^(\w+)="?(.*?)"?\r?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
)
const url = env.API_URL
assert.match(url, /^http:\/\/(127\.0\.0\.1|localhost):/, 'hanya untuk Supabase lokal')

const opsi = { auth: { persistSession: false, autoRefreshToken: false } }
const server = createClient(url, env.SERVICE_ROLE_KEY, opsi)
const tamu = () => createClient(url, env.ANON_KEY, opsi)

const ok = async (janji) => {
  const { data, error } = await janji
  if (error) throw new Error(error.message)
  return data
}
const ditolak = async (janji, pesan) => {
  const { error } = await janji
  assert.ok(error, pesan)
}

async function buatAkun(peran) {
  const email = `${peran}-${randomUUID()}@uji.test`
  const password = randomUUID()
  const { user } = await ok(server.auth.admin.createUser({ email, password, email_confirm: true }))
  await ok(server.from('pengguna').insert({ id: user.id, nama: `Uji ${peran}`, peran, bisa_ditugaskan: peran === 'bidan' }))
  const klien = tamu()
  await ok(klien.auth.signInWithPassword({ email, password }))
  return { id: user.id, klien }
}

const admin = await buatAkun('admin')
const bidanA = await buatAkun('bidan')
const bidanB = await buatAkun('bidan')

const layanan = await ok(admin.klien.from('layanan').insert({ nama: 'Uji pijat', harga: 100000, durasi_menit: 60 }).select().single())

async function buatBooking(bidan) {
  const pelanggan = await ok(admin.klien.from('pelanggan').insert({ nama_ortu: 'Ortu uji', no_wa: '6281200000000' }).select().single())
  const anak = await ok(admin.klien.from('anak').insert({ pelanggan_id: pelanggan.id, nama: 'Anak uji', tanggal_lahir: '2026-06-01' }).select().single())
  const booking = await ok(admin.klien.from('booking').insert({ pelanggan_id: pelanggan.id, bidan_id: bidan.id, tanggal: '2027-01-05', jam_mulai: '09:00', lokasi: 'outlet' }).select().single())
  await ok(admin.klien.from('booking_item').insert({ booking_id: booking.id, anak_id: anak.id, layanan_id: layanan.id, nama_layanan: layanan.nama, harga: layanan.harga, durasi_menit: layanan.durasi_menit }))
  return { pelanggan, anak, booking }
}

const milikA = await buatBooking(bidanA)
const milikB = await buatBooking(bidanB)

// Bidan hanya melihat miliknya.
for (const [tabel, id] of [['booking', milikA.booking.id], ['ortu', milikA.pelanggan.id], ['anak', milikA.anak.id]]) {
  const baris = await ok(bidanA.klien.from(tabel).select('id'))
  assert.deepEqual(baris.map((b) => b.id), [id], `bidan A hanya melihat ${tabel} miliknya`)
}
assert.equal((await ok(bidanA.klien.from('booking_item').select('id'))).length, 1)
assert.equal((await ok(bidanA.klien.from('layanan').select('id'))).length, 0, 'bidan tidak membaca daftar layanan')
assert.deepEqual((await ok(bidanA.klien.from('pengguna').select('id'))).map((p) => p.id), [bidanA.id])

// Nomor WA hanya untuk admin, baik lewat tabel, view, maupun saat disertakan di booking.
assert.deepEqual(await ok(bidanA.klien.from('pelanggan').select('no_wa')), [], 'bidan membaca tabel pelanggan')
assert.deepEqual(await ok(bidanA.klien.from('ortu').select('no_wa')), [{ no_wa: null }], 'bidan membaca nomor WA')
const sertaan = (klien) => ok(klien.from('booking').select('pelanggan:ortu(nama_ortu, no_wa)').eq('id', milikA.booking.id).single())
assert.deepEqual((await sertaan(bidanA.klien)).pelanggan, { nama_ortu: 'Ortu uji', no_wa: null })
assert.deepEqual((await sertaan(admin.klien)).pelanggan, { nama_ortu: 'Ortu uji', no_wa: '6281200000000' })
await ditolak(bidanA.klien.from('ortu').update({ nama_ortu: 'x' }).eq('id', milikA.pelanggan.id), 'bidan menulis lewat view')
await ditolak(admin.klien.from('ortu').delete().eq('id', milikA.pelanggan.id), 'view hanya untuk dibaca')

// Bidan tidak bisa menulis langsung.
const ubah = await ok(bidanA.klien.from('booking').update({ potongan: 5000 }).eq('id', milikA.booking.id).select())
assert.equal(ubah.length, 0, 'bidan tidak bisa mengubah booking')
await ditolak(bidanA.klien.from('layanan').insert({ nama: 'x', harga: 1, durasi_menit: 1 }), 'bidan tidak bisa menambah layanan')
const naik = await ok(bidanA.klien.from('pengguna').update({ peran: 'admin' }).eq('id', bidanA.id).select())
assert.equal(naik.length, 0, 'bidan tidak bisa menjadikan dirinya admin')

// Jejak pengingat: hanya admin, untuk booking yang masih dipesan, dan hilang saat jadwalnya berganti.
const diingatkan = async () => (await ok(admin.klien.from('booking').select('diingatkan_pada').eq('id', milikA.booking.id).single())).diingatkan_pada
assert.equal(await diingatkan(), null)
await ditolak(bidanA.klien.rpc('catat_pengingat', { p_booking: milikA.booking.id }), 'bidan mencatat pengingat')
await ditolak(tamu().rpc('catat_pengingat', { p_booking: milikA.booking.id }), 'anonim mencatat pengingat')
await ok(admin.klien.rpc('catat_pengingat', { p_booking: milikA.booking.id }))
assert.ok(await diingatkan(), 'admin mencatat pengingat')
await ok(admin.klien.from('booking').update({ catatan: 'x', jam_mulai: '09:00' }).eq('id', milikA.booking.id))
assert.ok(await diingatkan(), 'tetap ada selama jadwalnya sama')
await ok(admin.klien.from('booking').update({ jam_mulai: '09:30' }).eq('id', milikA.booking.id))
assert.equal(await diingatkan(), null, 'hilang saat jadwalnya berganti')
await ok(admin.klien.rpc('catat_pengingat', { p_booking: milikA.booking.id }))

// Mengurungkan selesai: bidan hanya miliknya dan hanya 10 menit, admin kapan saja.
const urungkan = (klien) => klien.rpc('urungkan_selesai', { p_booking: milikA.booking.id })
const selesaikan = () => ok(bidanA.klien.rpc('tandai_status', { p_booking: milikA.booking.id, p_status: 'selesai' }))
const mundurkan = (menit) =>
  ok(server.from('booking').update({ selesai_pada: new Date(Date.now() - menit * 60_000).toISOString() }).eq('id', milikA.booking.id))
await ditolak(urungkan(bidanA.klien), 'mengurungkan yang belum selesai')
await selesaikan()
await ditolak(urungkan(bidanB.klien), 'mengurungkan booking bidan lain')
await ditolak(urungkan(tamu()), 'anonim mengurungkan')
await mundurkan(9)
await ok(urungkan(bidanA.klien))
assert.deepEqual(
  await ok(admin.klien.from('booking').select('status, selesai_pada').eq('id', milikA.booking.id).single()),
  { status: 'dipesan', selesai_pada: null },
)
await selesaikan()
await mundurkan(11)
await ditolak(urungkan(bidanA.klien), 'mengurungkan setelah 10 menit')
await ok(urungkan(admin.klien))

// Fungsi khusus bidan.
await ditolak(bidanA.klien.rpc('tandai_status', { p_booking: milikB.booking.id, p_status: 'selesai' }), 'status booking bidan lain')
await ditolak(bidanA.klien.rpc('catat_pembayaran', { p_booking: milikB.booking.id, p_metode: 'tunai' }), 'pembayaran booking bidan lain')
await ok(bidanA.klien.rpc('tandai_status', { p_booking: milikA.booking.id, p_status: 'selesai' }))
await ditolak(bidanA.klien.rpc('tandai_status', { p_booking: milikA.booking.id, p_status: 'batal' }), 'status yang sudah selesai')
await ditolak(admin.klien.rpc('catat_pengingat', { p_booking: milikA.booking.id }), 'mengingatkan yang sudah selesai')
await ok(bidanA.klien.rpc('catat_pembayaran', { p_booking: milikA.booking.id, p_metode: 'tunai' }))
await ditolak(bidanA.klien.rpc('catat_pembayaran', { p_booking: milikA.booking.id, p_metode: 'transfer' }), 'bayar dua kali')

// Koreksi pembayaran hanya admin.
const bayar = () => ok(admin.klien.from('booking').select('status_bayar, metode_bayar, tanggal_bayar').eq('id', milikA.booking.id).single())
const hariIniWib = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
assert.deepEqual(await bayar(), { status_bayar: 'lunas', metode_bayar: 'tunai', tanggal_bayar: hariIniWib })
const batalkan = { status_bayar: 'belum', metode_bayar: null, tanggal_bayar: null }
assert.equal((await ok(bidanA.klien.from('booking').update(batalkan).eq('id', milikA.booking.id).select())).length, 0, 'bidan membatalkan pembayaran')
await ok(admin.klien.from('booking').update(batalkan).eq('id', milikA.booking.id))
assert.equal((await bayar()).status_bayar, 'belum')

// QRIS, nomor nota, dan pengaturan pembayaran.
await ok(bidanA.klien.rpc('catat_pembayaran', { p_booking: milikA.booking.id, p_metode: 'qris' }))
assert.equal((await bayar()).metode_bayar, 'qris')
assert.ok(milikA.booking.nomor > 0 && milikB.booking.nomor > milikA.booking.nomor, 'nomor nota berurutan')
await ditolak(admin.klien.from('booking').update({ nomor: 1 }).eq('id', milikA.booking.id), 'nomor nota diubah')
const ubahBayar = (klien, isi) => klien.from('pengaturan').update(isi).eq('id', true).select('id')
assert.equal((await ok(ubahBayar(bidanA.klien, { no_rekening: '1', bank: 'x', nama_rekening: 'x' }))).length, 0, 'bidan mengganti rekening')
assert.equal((await ok(ubahBayar(bidanA.klien, { qris: '000201' }))).length, 0, 'bidan mengganti QRIS')
await ditolak(ubahBayar(admin.klien, { bank: 'BNI', no_rekening: '', nama_rekening: '' }), 'rekening tidak lengkap')
await ditolak(ubahBayar(admin.klien, { qris: 'https://contoh.test' }), 'bukan QRIS')

// Booking batal tidak bisa dibayar.
await ok(bidanB.klien.rpc('tandai_status', { p_booking: milikB.booking.id, p_status: 'batal' }))
await ditolak(bidanB.klien.rpc('catat_pembayaran', { p_booking: milikB.booking.id, p_metode: 'tunai' }), 'membayar booking batal')

// Tanpa login tidak bisa apa-apa.
const anonim = tamu()
for (const tabel of ['pengguna', 'pelanggan', 'ortu', 'anak', 'layanan', 'booking', 'booking_item']) {
  await ditolak(anonim.from(tabel).select('id'), `anonim membaca ${tabel}`)
}
await ditolak(anonim.rpc('tandai_status', { p_booking: milikB.booking.id, p_status: 'batal' }), 'anonim memanggil fungsi')
await ditolak(anonim.auth.signUp({ email: `x-${randomUUID()}@uji.test`, password: randomUUID() }), 'daftar mandiri harus mati')

// simpan_booking: salinan harga, validasi, dan hak akses.
const data = (pelangganId, potongan = 0) => ({
  pelanggan_id: pelangganId, bidan_id: bidanB.id, tanggal: '2027-01-06', jam_mulai: '10:00',
  lokasi: 'outlet', alamat_kunjungan: '', biaya_transport: 0, potongan, catatan: '',
})
const item = [{ anak_id: milikB.anak.id, layanan_id: layanan.id }]
const simpan = (klien, p_id, p_data, p_item) => klien.rpc('simpan_booking', { p_id, p_data, p_item })

await ditolak(simpan(bidanB.klien, null, data(milikB.pelanggan.id), item), 'bidan membuat booking')
await ditolak(simpan(admin.klien, null, { ...data(milikB.pelanggan.id), bidan_id: admin.id }, item), 'admin ditugaskan')
await ditolak(admin.klien.from('pengguna').update({ bisa_ditugaskan: true }).eq('id', admin.id), 'admin dijadikan bisa ditugaskan')
await ditolak(simpan(admin.klien, null, data(milikB.pelanggan.id), []), 'tanpa layanan')
await ditolak(simpan(admin.klien, null, data(milikB.pelanggan.id), [{ anak_id: milikA.anak.id, layanan_id: layanan.id }]), 'anak pelanggan lain')
const jumlah = async () => (await ok(admin.klien.from('booking').select('id'))).length
const sebelum = await jumlah()
await ditolak(simpan(admin.klien, null, data(milikB.pelanggan.id, 100001), item), 'potongan terlalu besar')
assert.equal(await jumlah(), sebelum, 'booking yang gagal tidak boleh tersisa')

const idBooking = await ok(simpan(admin.klien, null, data(milikB.pelanggan.id), item))
const itemBooking = () => ok(admin.klien.from('booking_item').select('id, harga, anak_id, layanan_id').eq('booking_id', idBooking).order('harga'))
const [pertama] = await itemBooking()
assert.equal(pertama.harga, 100000)

await ok(admin.klien.from('layanan').update({ harga: 150000 }).eq('id', layanan.id))
await ok(simpan(admin.klien, idBooking, data(milikB.pelanggan.id), [
  { id: pertama.id, anak_id: pertama.anak_id, layanan_id: layanan.id },
  { anak_id: pertama.anak_id, layanan_id: layanan.id },
]))
assert.deepEqual((await itemBooking()).map((i) => i.harga), [100000, 150000], 'item lama tetap harga lama')
await ditolak(simpan(admin.klien, idBooking, data(milikA.pelanggan.id), item), 'ganti pelanggan')

// Bentrok ditolak dari semua jalur, mepet tidak. Booking di atas 10.00 sampai 12.00.
const pada = (jam_mulai, isi = {}) => ({ ...data(milikB.pelanggan.id), jam_mulai, ...isi })
const bentrok = async (janji, pesan) => {
  const { error } = await janji
  assert.equal(error?.code, 'P0001', pesan)
  assert.match(error.message, /^Jadwal bentrok dengan Ortu uji \(\d\d:\d\d–\d\d:\d\d\)/, pesan)
}
const sebelumBentrok = await jumlah()
await bentrok(simpan(admin.klien, null, pada('11:30'), item), 'mulai di tengah booking lain')
await bentrok(simpan(admin.klien, null, pada('09:30'), item), 'selesai di tengah booking lain')
assert.equal(await jumlah(), sebelumBentrok, 'booking bentrok tidak boleh tersisa')
const idTepat = await ok(simpan(admin.klien, null, pada('12:00'), item))
await ok(simpan(admin.klien, null, pada('10:30', { bidan_id: bidanA.id }), item))
await bentrok(simpan(admin.klien, idTepat, pada('11:45'), item), 'digeser ke jam yang terisi')
const [itemTepat] = await ok(admin.klien.from('booking_item').select('id, anak_id, layanan_id').eq('booking_id', idTepat))
const idSebelum = await ok(simpan(admin.klien, null, pada('09:00'), item))
const [itemSebelum] = await ok(admin.klien.from('booking_item').select('id, anak_id, layanan_id').eq('booking_id', idSebelum))
await bentrok(simpan(admin.klien, idSebelum, pada('09:00'), [itemSebelum, item[0]]), 'layanan ditambah sampai bentrok')
// Yang batal membebaskan jamnya, dan tidak bisa kembali kalau sudah terisi.
const ubahStatus = (id, status) => admin.klien.from('booking').update({ status }).eq('id', id).select('id').single()
await ok(ubahStatus(idTepat, 'batal'))
const idPengganti = await ok(simpan(admin.klien, null, pada('12:30'), item))
await bentrok(ubahStatus(idTepat, 'dipesan'), 'dikembalikan ke jam yang sudah terisi')
await ok(simpan(admin.klien, idTepat, pada('12:00', { catatan: 'x' }), [itemTepat]))
await ok(ubahStatus(idPengganti, 'batal'))
await ok(ubahStatus(idTepat, 'dipesan'))
// Dua admin bersamaan: hanya satu yang tersimpan.
const serentak = await Promise.all([1, 2, 3].map(() => simpan(admin.klien, null, pada('15:00'), item)))
assert.equal(serentak.filter((h) => !h.error).length, 1, 'simpan bersamaan')

// Halaman publik: tanpa login hanya mendapat nama layanan dan jam kosong.
const publik = (await ok(anonim.rpc('layanan_publik'))).find((l) => l.id === layanan.id)
assert.deepEqual(publik, { id: layanan.id, nama: 'Uji pijat', kategori: '', durasi_menit: 60 }, 'tanpa harga')
const hariKe = (n) => new Date(Date.parse(hariIniWib) + n * 86_400_000).toISOString().slice(0, 10)
const jamKosong = (tanggal, daftar = [layanan.id], homecare = false) => ok(anonim.rpc('jam_kosong', { p_tanggal: tanggal, p_daftar_layanan: daftar, p_homecare: homecare }))

// Jeda: dibaca semua pengguna, diubah admin saja.
const aturJeda = (klien, persiapan_menit, perjalanan_menit) =>
  ok(klien.from('pengaturan').update({ persiapan_menit, perjalanan_menit }).eq('id', true).select('id'))
const jedaAsli = (await ok(bidanB.klien.from('pengaturan').select('*')))[0]
await ditolak(anonim.from('pengaturan').select('id'), 'anonim membaca pengaturan')
assert.equal((await aturJeda(bidanB.klien, 0, 0)).length, 0, 'bidan mengubah jeda')
await ditolak(admin.klien.from('pengaturan').insert({ id: false }), 'baris pengaturan kedua')
await ditolak(admin.klien.from('pengaturan').update({ persiapan_menit: -1 }).eq('id', true), 'jeda negatif')
try {
assert.equal((await aturJeda(admin.klien, 0, 0)).length, 1, 'admin mengubah jeda')
// Semua bidan, termasuk akun contoh, dibuat sibuk 10.00 sampai 11.00.
const semuaBidan = await ok(server.from('pengguna').select('id').eq('aktif', true).eq('bisa_ditugaskan', true))
for (const { id } of semuaBidan) {
  await ok(simpan(admin.klien, null, { ...data(milikB.pelanggan.id), bidan_id: id, tanggal: hariKe(20) }, [item[0]]))
}
const penuh = await jamKosong(hariKe(20))
for (const j of ['09:30:00', '10:00:00', '10:30:00']) assert.ok(!penuh.includes(j), `${j} bentrok`)
for (const j of ['09:00:00', '11:00:00', '19:00:00']) assert.ok(penuh.includes(j), `${j} kosong`)
assert.deepEqual(await ok(anonim.rpc('jam_kosong', { p_tanggal: hariKe(20), p_layanan: layanan.id })), penuh, 'bentuk lama, satu layanan')
// Dua layanan: 60 + 60 menit, jadi 08.30 dan 09.00 ikut bentrok.
const berdua = await jamKosong(hariKe(20), [layanan.id, layanan.id])
for (const j of ['08:30:00', '09:00:00', '10:30:00']) assert.ok(!berdua.includes(j), `${j} bentrok untuk dua layanan`)
for (const j of ['08:00:00', '11:00:00']) assert.ok(berdua.includes(j), `${j} kosong untuk dua layanan`)
assert.deepEqual(await jamKosong(hariKe(20), []), [], 'tanpa layanan')
assert.deepEqual(await jamKosong(hariKe(20), [layanan.id, randomUUID()]), [], 'ada layanan yang tidak dikenal')
assert.deepEqual(await ok(anonim.rpc('jam_kosong', { p_tanggal: hariKe(20), p_daftar_layanan: [layanan.id] })), penuh, 'bentuk lama, tanpa tempat')
// Persiapan 15 menit, perjalanan 30 menit. Semua sibuk 10.00 sampai 11.00 di outlet.
await aturJeda(admin.klien, 15, 30)
const isiJam = (kosong, tutup, buka, kata) => {
  for (const j of tutup) assert.ok(!kosong.includes(j), `${kata}: ${j} penuh`)
  for (const j of buka) assert.ok(kosong.includes(j), `${kata}: ${j} kosong`)
}
isiJam(await jamKosong(hariKe(20)), ['09:00:00', '11:00:00'], ['08:30:00', '11:30:00'], 'jeda persiapan')
isiJam(await jamKosong(hariKe(20), [layanan.id], true), ['08:30:00', '11:30:00'], ['08:00:00', '12:00:00'], 'jeda homecare')
await ok(server.from('booking').update({ lokasi: 'homecare' }).eq('pelanggan_id', milikB.pelanggan.id).eq('tanggal', hariKe(20)))
isiJam(await jamKosong(hariKe(20)), ['08:30:00', '11:30:00'], ['08:00:00', '12:00:00'], 'outlet setelah homecare')
} finally {
  await ok(server.from('pengaturan').update({ persiapan_menit: jedaAsli.persiapan_menit, perjalanan_menit: jedaAsli.perjalanan_menit }).eq('id', true))
}
await ok(server.from('booking').update({ status: 'batal' }).eq('bidan_id', bidanB.id).eq('tanggal', hariKe(20)))
assert.ok((await jamKosong(hariKe(20))).includes('10:00:00'), 'cukup satu bidan bebas, dan booking batal tidak dihitung')
assert.deepEqual(await jamKosong(hariKe(-1)), [], 'hari lalu')
assert.deepEqual(await jamKosong(hariKe(31)), [], 'lebih dari 30 hari')
assert.ok((await jamKosong(hariIniWib)).every((j) => j > new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', timeStyle: 'medium' }).format(new Date())), 'jam yang sudah lewat')

// Edge Function buat-bidan.
const isian = () => ({ nama: 'Bidan baru', email: `baru-${randomUUID()}@uji.test`, password: randomUUID() })
await ditolak(anonim.functions.invoke('buat-bidan', { body: isian() }), 'anonim membuat akun')
await ditolak(bidanB.klien.functions.invoke('buat-bidan', { body: isian() }), 'bidan membuat akun')
await ditolak(admin.klien.functions.invoke('buat-bidan', { body: { ...isian(), password: '123' } }), 'password pendek')
const akunBaru = isian()
const { id: idBaru } = await ok(admin.klien.functions.invoke('buat-bidan', { body: akunBaru }))
const dibuat = await ok(admin.klien.from('pengguna').select('peran, aktif').eq('id', idBaru).single())
assert.deepEqual(dibuat, { peran: 'bidan', aktif: true })
await ok(tamu().auth.signInWithPassword({ email: akunBaru.email, password: akunBaru.password }))
await ditolak(admin.klien.functions.invoke('buat-bidan', { body: akunBaru }), 'email ganda')

// Edge Function ubah-akun.
const ubahAkun = (klien, body) => klien.functions.invoke('ubah-akun', { body })
const bisaMasuk = async (email, password) => !(await tamu().auth.signInWithPassword({ email, password })).error
await ditolak(ubahAkun(anonim, { id: idBaru }), 'anonim membaca akun')
await ditolak(ubahAkun(bidanB.klien, { id: idBaru }), 'bidan membaca akun bidan lain')
await ditolak(ubahAkun(bidanB.klien, { id: idBaru, nama: 'x' }), 'bidan mengubah akun bidan lain')
await ditolak(ubahAkun(bidanB.klien, { id: admin.id, password: randomUUID() }), 'bidan mengubah akun admin')
const adminLain = await buatAkun('admin')
await ditolak(ubahAkun(admin.klien, { id: adminLain.id, password: randomUUID() }), 'admin mengubah akun admin lain')
assert.equal((await ok(ubahAkun(admin.klien, { id: idBaru }))).email, akunBaru.email)
await ditolak(ubahAkun(admin.klien, { id: idBaru, password: '123' }), 'password baru terlalu pendek')
await ditolak(ubahAkun(admin.klien, { id: idBaru, nama: ' ' }), 'nama kosong')
const { email: emailAdmin } = await ok(ubahAkun(admin.klien, { id: admin.id }))
await ditolak(ubahAkun(admin.klien, { id: idBaru, email: emailAdmin }), 'email milik akun lain')
// Admin mengubah akun bidan tanpa password lama, dan sesi bidan itu berakhir.
const sesiBidan = tamu()
await ok(sesiBidan.auth.signInWithPassword({ email: akunBaru.email, password: akunBaru.password }))
const akunUbah = { nama: 'Nama baru', email: `ubah-${randomUUID()}@uji.test`, password: randomUUID() }
await ok(ubahAkun(admin.klien, { id: idBaru, ...akunUbah }))
assert.ok(await bisaMasuk(akunUbah.email, akunUbah.password), 'masuk dengan email dan password baru')
assert.ok(!(await bisaMasuk(akunBaru.email, akunBaru.password)), 'email dan password lama tidak berlaku')
await ditolak(sesiBidan.auth.refreshSession(), 'sesi lama berakhir')
assert.equal((await ok(admin.klien.from('pengguna').select('nama').eq('id', idBaru).single())).nama, 'Nama baru')
// Akun sendiri: nama bebas, email dan password perlu password sekarang. Peran tidak bisa ikut diubah.
const bidanBaru = tamu()
await ok(bidanBaru.auth.signInWithPassword({ email: akunUbah.email, password: akunUbah.password }))
await ok(ubahAkun(bidanBaru, { id: idBaru, nama: 'Ubah sendiri', peran: 'admin' }))
assert.deepEqual(await ok(bidanBaru.from('pengguna').select('nama, peran').single()), { nama: 'Ubah sendiri', peran: 'bidan' })
const sandiBaru = randomUUID()
await ditolak(ubahAkun(bidanBaru, { id: idBaru, password: sandiBaru }), 'tanpa password sekarang')
await ditolak(ubahAkun(bidanBaru, { id: idBaru, email: `y-${randomUUID()}@uji.test`, password_lama: 'salah' }), 'password sekarang salah')
await ok(ubahAkun(bidanBaru, { id: idBaru, password: sandiBaru, password_lama: akunUbah.password }))
assert.ok(await bisaMasuk(akunUbah.email, sandiBaru), 'password baru sendiri')

// Akun nonaktif kehilangan akses.
await ok(admin.klien.from('pengguna').update({ aktif: false }).eq('id', bidanA.id))
assert.equal((await ok(bidanA.klien.from('booking').select('id'))).length, 0, 'bidan nonaktif')
await ditolak(bidanA.klien.rpc('tandai_status', { p_booking: milikA.booking.id, p_status: 'batal' }), 'bidan nonaktif memanggil fungsi')
await ditolak(ubahAkun(bidanA.klien, { id: bidanA.id, nama: 'x' }), 'bidan nonaktif mengubah akunnya')

// Bersihkan data uji supaya tidak tercampur dengan data di database lokal.
const akunUji = [admin.id, bidanA.id, bidanB.id, idBaru, adminLain.id]
await ok(server.from('booking').delete().in('pelanggan_id', [milikA.pelanggan.id, milikB.pelanggan.id]))
await ok(server.from('pelanggan').delete().in('id', [milikA.pelanggan.id, milikB.pelanggan.id]))
await ok(server.from('layanan').delete().eq('id', layanan.id))
await ok(server.from('pengguna').delete().in('id', akunUji))
for (const id of akunUji) await ok(server.auth.admin.deleteUser(id))

console.log('Semua uji hak akses lulus.')
