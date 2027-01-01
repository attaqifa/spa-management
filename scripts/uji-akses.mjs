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
  await ok(server.from('pengguna').insert({ id: user.id, nama: `Uji ${peran}`, peran, bisa_ditugaskan: true }))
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
for (const [tabel, id] of [['booking', milikA.booking.id], ['pelanggan', milikA.pelanggan.id], ['anak', milikA.anak.id]]) {
  const baris = await ok(bidanA.klien.from(tabel).select('id'))
  assert.deepEqual(baris.map((b) => b.id), [id], `bidan A hanya melihat ${tabel} miliknya`)
}
assert.equal((await ok(bidanA.klien.from('booking_item').select('id'))).length, 1)
assert.equal((await ok(bidanA.klien.from('layanan').select('id'))).length, 0, 'bidan tidak membaca daftar layanan')
assert.deepEqual((await ok(bidanA.klien.from('pengguna').select('id'))).map((p) => p.id), [bidanA.id])

// Bidan tidak bisa menulis langsung.
const ubah = await ok(bidanA.klien.from('booking').update({ potongan: 5000 }).eq('id', milikA.booking.id).select())
assert.equal(ubah.length, 0, 'bidan tidak bisa mengubah booking')
await ditolak(bidanA.klien.from('layanan').insert({ nama: 'x', harga: 1, durasi_menit: 1 }), 'bidan tidak bisa menambah layanan')
const naik = await ok(bidanA.klien.from('pengguna').update({ peran: 'admin' }).eq('id', bidanA.id).select())
assert.equal(naik.length, 0, 'bidan tidak bisa menjadikan dirinya admin')

// Fungsi khusus bidan.
await ditolak(bidanA.klien.rpc('tandai_status', { p_booking: milikB.booking.id, p_status: 'selesai' }), 'status booking bidan lain')
await ditolak(bidanA.klien.rpc('catat_pembayaran', { p_booking: milikB.booking.id, p_metode: 'tunai' }), 'pembayaran booking bidan lain')
await ok(bidanA.klien.rpc('tandai_status', { p_booking: milikA.booking.id, p_status: 'selesai' }))
await ditolak(bidanA.klien.rpc('tandai_status', { p_booking: milikA.booking.id, p_status: 'batal' }), 'status yang sudah selesai')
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

// Booking batal tidak bisa dibayar.
await ok(bidanB.klien.rpc('tandai_status', { p_booking: milikB.booking.id, p_status: 'batal' }))
await ditolak(bidanB.klien.rpc('catat_pembayaran', { p_booking: milikB.booking.id, p_metode: 'tunai' }), 'membayar booking batal')

// Tanpa login tidak bisa apa-apa.
const anonim = tamu()
for (const tabel of ['pengguna', 'pelanggan', 'anak', 'layanan', 'booking', 'booking_item']) {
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

// Akun nonaktif kehilangan akses.
await ok(admin.klien.from('pengguna').update({ aktif: false }).eq('id', bidanA.id))
assert.equal((await ok(bidanA.klien.from('booking').select('id'))).length, 0, 'bidan nonaktif')
await ditolak(bidanA.klien.rpc('tandai_status', { p_booking: milikA.booking.id, p_status: 'batal' }), 'bidan nonaktif memanggil fungsi')

// Bersihkan data uji supaya tidak tercampur dengan data di database lokal.
const akunUji = [admin.id, bidanA.id, bidanB.id, idBaru]
await ok(server.from('booking').delete().in('bidan_id', akunUji))
await ok(server.from('pelanggan').delete().in('id', [milikA.pelanggan.id, milikB.pelanggan.id]))
await ok(server.from('layanan').delete().eq('id', layanan.id))
await ok(server.from('pengguna').delete().in('id', akunUji))
for (const id of akunUji) await ok(server.auth.admin.deleteUser(id))

console.log('Semua uji hak akses lulus.')
