import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bacaQris, bagianHari, buatCsv, cariBentrok, cariMepet, geserBulan, geserTanggal, hariIni, hitungRekap, idSah, jamRingkas, jamSekarang, jarakMenit, jedaAntara, keJam, langkahKini, nomorNota, normalkanWa, qrisNominal, seminggu, perKategori, rentangBulan, rupiahRingkas, saranJam, selisihBulan, skalaAtas, tagihan, tanggalAtauHariIni, tulisLama, tulisUmur, tulisWa, tumpangTindih, type BookingRekap } from '../src/util.ts'

const booking = (isi: Partial<BookingRekap>): BookingRekap => ({
  tanggal: '2027-01-10', status: 'selesai', status_bayar: 'lunas', metode_bayar: 'tunai',
  tanggal_bayar: '2027-01-10', potongan: 0, biaya_transport: 0, booking_item: [{ harga: 100000 }], ...isi,
})
const belum = { status_bayar: 'belum', metode_bayar: null, tanggal_bayar: null } as const

test('rekap cocok dengan hitungan manual', () => {
  const data = [
    // 100.000 + 75.000 - 25.000 = 150.000 tunai, transport 20.000
    booking({ booking_item: [{ harga: 100000 }, { harga: 75000 }], potongan: 25000, biaya_transport: 20000 }),
    // dikunjungi Januari, dibayar Februari: kunjungan saja
    booking({ tanggal: '2027-01-31', tanggal_bayar: '2027-02-01', metode_bayar: 'transfer' }),
    // dikunjungi Desember, dibayar Januari: pemasukan saja
    booking({ tanggal: '2026-12-31', tanggal_bayar: '2027-01-02', metode_bayar: 'transfer' }),
    booking({ ...belum, biaya_transport: 10000 }), // selesai belum dibayar
    booking({ ...belum, status: 'dipesan' }), // belum terjadi
    booking({ ...belum, status: 'batal' }),
  ]
  const r = hitungRekap(data, ...rentangBulan('2027-01'))
  assert.deepEqual(
    { ...r, perHari: undefined },
    { kunjungan: 3, pemasukan: 250000, transport: 20000, tunai: 150000, qris: 0, transfer: 100000, belumDibayar: 110000, perHari: undefined },
  )
  assert.deepEqual(r.perHari, [
    { tanggal: '2027-01-02', kunjungan: 0, pemasukan: 100000, transport: 0 },
    { tanggal: '2027-01-10', kunjungan: 2, pemasukan: 150000, transport: 20000 },
    { tanggal: '2027-01-31', kunjungan: 1, pemasukan: 0, transport: 0 },
  ])
  assert.equal(hitungRekap(data, '2027-02-01', '2027-02-01').pemasukan, 100000)
})

test('rentang bulan', () => {
  assert.deepEqual(rentangBulan('2027-02'), ['2027-02-01', '2027-02-28'])
  assert.deepEqual(rentangBulan('2028-02'), ['2028-02-01', '2028-02-29'])
})

test('CSV aman untuk Excel', () => {
  assert.equal(buatCsv(['aktif'], [[true], [false]]), '"aktif"\r\nya\r\ntidak')
  assert.equal(buatCsv(['a', 'b'], [['Bu "A"; B', 1500], ['=1+1', null]]), '"a";"b"\r\n"Bu ""A""; B";1500\r\n"\'=1+1";')
})

test('jadwal bentrok hanya jika waktunya beririsan', () => {
  assert.equal(tumpangTindih('09:00', 60, '09:30:00', 30), true)
  assert.equal(tumpangTindih('09:00', 120, '10:00', 30), true)
  assert.equal(tumpangTindih('09:00', 60, '10:00', 60), false)
  assert.equal(tumpangTindih('10:00', 60, '09:00', 60), false)
})

test('bentrok dalam satu hari hanya untuk bidan yang sama dan bukan batal', () => {
  const b = (id: string, bidan_id: string, jam_mulai: string, status: 'dipesan' | 'selesai' | 'batal' = 'dipesan') => ({
    id, bidan_id, jam_mulai, status, lokasi: 'outlet' as const, booking_item: [{ durasi_menit: 30 }, { durasi_menit: 30 }],
  })
  const hasil = cariBentrok([
    b('a', 'x', '09:00:00'),
    b('b', 'x', '09:30:00', 'selesai'),
    b('c', 'y', '09:30:00'),
    b('d', 'x', '09:15:00', 'batal'),
    b('e', 'x', '10:30:00'),
  ])
  assert.deepEqual([...hasil], [['a', ['09:30']], ['b', ['09:00']]])
})

test('geser tanggal melewati akhir bulan dan tahun', () => {
  assert.equal(geserTanggal('2026-12-31', 1), '2027-01-01')
  assert.equal(geserTanggal('2028-03-01', -1), '2028-02-29')
})

test('seminggu mulai Senin, juga saat tanggalnya Minggu', () => {
  assert.deepEqual([seminggu('2027-01-01')[0], seminggu('2027-01-01')[6]], ['2026-12-28', '2027-01-03'])
  assert.equal(seminggu('2027-01-03')[0], '2026-12-28')
  assert.equal(seminggu('2027-01-04')[0], '2027-01-04')
})

test('jam sekarang memakai WIB', () => {
  assert.equal(jamSekarang(new Date('2027-01-01T17:05:00Z')), '00:05')
})

test('tagihan = layanan - potongan + transport', () => {
  assert.deepEqual(tagihan([{ harga: 100000 }, { harga: 75000 }], 25000, 20000), { layanan: 175000, total: 170000 })
  assert.equal(keJam(19 * 60 + 90), '20:30')
})

test('geser bulan melewati akhir tahun', () => {
  assert.deepEqual([geserBulan('2026-12', 1), geserBulan('2027-01', -1)], ['2027-01', '2026-12'])
})

test('nomor WA ditulis mudah dibaca dan tetap bisa dinormalkan', () => {
  assert.equal(tulisWa('6281234567890'), '0812-3456-7890')
  assert.equal(tulisWa('62812345678'), '0812-3456-78')
  assert.equal(normalkanWa(tulisWa('6281234567890')), '6281234567890')
})

test('nomor WA dinormalkan', () => {
  for (const n of ['081234567890', '+62 812-3456-7890', '81234567890', '6281234567890']) {
    assert.equal(normalkanWa(n), '6281234567890', n)
  }
  for (const n of ['', 'abc', '08', '021x', '+1 555 000 1111']) assert.equal(normalkanWa(n), null, n)
})

test('selisih bulan hanya menghitung bulan penuh', () => {
  assert.equal(selisihBulan('2026-06-15', '2026-07-14'), 0)
  assert.equal(selisihBulan('2026-06-15', '2026-07-15'), 1)
  assert.equal(selisihBulan('2026-12-20', '2027-01-20'), 1)
})

test('hari ini memakai WIB', () => {
  assert.equal(hariIni(new Date('2026-12-31T18:00:00Z')), '2027-01-01')
})

test('umur dari tanggal lahir dan dari perkiraan', () => {
  const lahir = { tanggal_lahir: '2025-10-01', umur_perkiraan_bulan: null, umur_dicatat_pada: null }
  assert.equal(tulisUmur(lahir, '2027-01-01'), '1 th 3 bln')
  const kira = { tanggal_lahir: null, umur_perkiraan_bulan: 5, umur_dicatat_pada: '2027-01-01' }
  assert.equal(tulisUmur(kira, '2027-03-01'), '7 bln (perkiraan)')
})

test('layanan per kategori, yang kosong paling akhir', () => {
  const l = (nama: string, kategori: string) => ({ nama, kategori })
  assert.deepEqual(perKategori([l('x', ''), l('p', 'Paket'), l('a', 'Bayi'), l('b', 'Bayi')]), [
    ['Bayi', [l('a', 'Bayi'), l('b', 'Bayi')]],
    ['Paket', [l('p', 'Paket')]],
    ['', [l('x', '')]],
  ])
})

test('bagian hari dan lama', () => {
  assert.deepEqual(['11:45', '12:00', '14:59:00', '15:00'].map(bagianHari), ['Pagi', 'Siang', 'Siang', 'Sore'])
  assert.deepEqual([0, 35, 120, 80].map(tulisLama), ['0 menit', '35 menit', '2 jam', '1 jam 20 menit'])
})

test('angka grafik', () => {
  assert.deepEqual([0, 75000, 575000, 999999, 1250000].map(rupiahRingkas), ['0', '75rb', '575rb', '1jt', '1,3jt'])
  assert.deepEqual([0, 100000, 575000, 840000, 1100000].map(skalaAtas), [1, 100000, 600000, 1000000, 2000000])
})

test('tanggal dan id dari alamat halaman diperiksa', () => {
  assert.equal(tanggalAtauHariIni('2028-02-29'), '2028-02-29')
  for (const salah of [null, '', 'abc', '2027-02-30', '2027-13-01', '2027-1-1']) assert.equal(tanggalAtauHariIni(salah), hariIni())
  assert.equal(idSah('7d37de47-3eaa-4566-891f-85c920b2fcea'), true)
  for (const salah of [null, undefined, '', 'abc', '7d37de47']) assert.equal(idSah(salah), false)
})

test('kalender jam ringkas', () => {
  const bulat = jamRingkas(() => true)
  assert.deepEqual([bulat.length, bulat[0], bulat.at(-1)], [12, '08:00', '19:00'])
  assert.deepEqual(jamRingkas(() => false), bulat)
  // 10.00 penuh tetapi 10.30 kosong, jadi keduanya tampil.
  assert.deepEqual(jamRingkas((j) => j !== '10:00').slice(1, 5), ['09:00', '10:00', '10:30', '11:00'])
})

test('jeda persiapan dan perjalanan', () => {
  const jeda = { persiapan_menit: 15, perjalanan_menit: 30 }
  assert.equal(jedaAntara(jeda, 'outlet', 'outlet'), 15)
  assert.deepEqual([jedaAntara(jeda, 'homecare', 'outlet'), jedaAntara(jeda, 'outlet', 'homecare'), jedaAntara(jeda, 'homecare', 'homecare')], [45, 45, 45])
  // 09.00-10.00 lalu 10.00: bentrok. Jarak tepat 15 menit: cukup. Berlaku juga untuk urutan sebaliknya.
  assert.equal(tumpangTindih('09:00', 60, '10:00', 60, 15), true)
  assert.equal(tumpangTindih('09:00', 60, '10:15', 60, 15), false)
  assert.equal(tumpangTindih('10:14', 60, '09:00', 60, 15), true)

  const b = (id: string, jam_mulai: string, lokasi: 'outlet' | 'homecare') => ({
    id, bidan_id: 'x', jam_mulai, lokasi, status: 'dipesan' as const, booking_item: [{ durasi_menit: 60 }],
  })
  const hari = [b('a', '09:00', 'outlet'), b('b', '10:15', 'outlet'), b('c', '11:45', 'homecare')]
  assert.equal(cariBentrok(hari).size, 0)
  // a ke b cukup 15 menit, b ke c hanya 30 dari 45 menit.
  assert.deepEqual([...cariMepet(hari, jeda)], [['c', 30]], 'hanya yang belakangan')
  // Yang bertabrakan hanya masuk cariBentrok, tidak ikut disebut mepet.
  const tabrakan = [b('a', '09:00', 'outlet'), b('b', '09:30', 'outlet')]
  assert.equal(cariMepet(tabrakan, jeda).size, 0)
  assert.deepEqual([...cariBentrok(tabrakan)], [['a', ['09:30']], ['b', ['09:00']]])
  // Tanpa jeda sama sekali tetap mepet, bukan bentrok.
  assert.equal(cariMepet([b('a', '09:00', 'outlet'), b('b', '10:00', 'outlet')], jeda).get('b'), 0)
  // Tiga berurutan: satu tanda per booking, dengan yang terdekat sebelumnya.
  const rapat = [b('a', '09:00', 'outlet'), b('b', '10:00', 'outlet'), b('c', '11:00', 'homecare')]
  assert.deepEqual([...cariMepet(rapat, jeda)], [['b', 0], ['c', 0]])
})

test('langkah kunjungan mengikuti jam', () => {
  const pada = (sekarang: number, perjalanan?: number, sebelumnya?: number) => langkahKini(600, 60, sekarang, perjalanan, sebelumnya)
  assert.deepEqual(pada(540), { jenis: 'menunggu', sisa: 60, segera: false, berangkat: false, tunggu: null })
  assert.deepEqual(pada(570, 30), { jenis: 'menunggu', sisa: 30, segera: false, berangkat: true, tunggu: null })
  // Masih di kunjungan sebelumnya sampai 09:45.
  assert.deepEqual(pada(570, 30, 585), { jenis: 'menunggu', sisa: 30, segera: false, berangkat: true, tunggu: '09:45' })
  assert.deepEqual(pada(585, 30, 585), { jenis: 'menunggu', sisa: 15, segera: true, berangkat: true, tunggu: null })
  assert.deepEqual(pada(560, 30, 585), { jenis: 'menunggu', sisa: 40, segera: false, berangkat: false, tunggu: null })
  assert.deepEqual(pada(569, 30), { jenis: 'menunggu', sisa: 31, segera: false, berangkat: false, tunggu: null })
  assert.deepEqual(pada(585), { jenis: 'menunggu', sisa: 15, segera: true, berangkat: false, tunggu: null })
  assert.deepEqual(pada(600), { jenis: 'berlangsung', sisa: 60 })
  assert.deepEqual(pada(645), { jenis: 'berlangsung', sisa: 15 })
  assert.equal(pada(660), null)
})

test('jarak dan saran jam', () => {
  assert.deepEqual([jarakMenit('09:00', 60, '10:15', 60), jarakMenit('10:15', 60, '09:00', 60), jarakMenit('09:00', 60, '09:30', 60)], [15, 15, -30])
  const jam = ['08:00', '09:00', '10:00', '11:00']
  assert.deepEqual(saranJam(jam, '09:30', () => true), ['09:00', '10:00'])
  assert.deepEqual(saranJam(jam, '09:00', (j) => j !== '08:00'), ['10:00'], 'tanpa jam kosong sebelumnya')
  assert.deepEqual(saranJam(jam, '09:00', () => false), [])
})

test('QRIS statis ditambah nominal', () => {
  // Nilai uji baku CRC-16/CCITT-FALSE dihitung terpisah, supaya tidak menguji rumus dengan dirinya sendiri.
  const statis = '00020101021126490016ID.CO.CONTOH.WWW01189360000000000000000303UMI5204729853033605802ID5915BEE BABYSPA UJI6006MALANG61056511163042097'
  assert.deepEqual(bacaQris(statis), { nama: 'BEE BABYSPA UJI', kota: 'MALANG' })
  const isi = qrisNominal(statis, 125000)
  assert.equal(isi, '00020101021226490016ID.CO.CONTOH.WWW01189360000000000000000303UMI52047298530336054061250005802ID5915BEE BABYSPA UJI6006MALANG61056511163048006')
  assert.match(bacaQris(isi) && JSON.stringify(bacaQris(isi)), /satu transaksi/, 'yang bernominal tidak boleh disimpan sebagai QRIS statis')
  assert.equal(qrisNominal(statis, 0), statis)
  for (const salah of ['', 'https://contoh.test', statis.slice(0, -1), 'x' + statis]) assert.ok('galat' in bacaQris(salah), salah)
  assert.match(JSON.stringify(bacaQris(statis.replace('MALANG', 'MALANK'))), /rusak/)
  assert.equal(nomorNota(12), 'BB-00012')
})

test('rekap memisahkan QRIS', () => {
  const r = hitungRekap([booking({ metode_bayar: 'qris' }), booking({})], '2027-01-01', '2027-01-31')
  assert.deepEqual([r.tunai, r.qris, r.transfer, r.pemasukan], [100000, 100000, 0, 200000])
})
