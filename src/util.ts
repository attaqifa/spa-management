// Fungsi murni, diuji oleh scripts/util.test.ts. Jangan impor apa pun di sini.

export const rupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID')

/** Untuk grafik yang sempit: 575rb, 1,2jt. */
export const rupiahRingkas = (n: number) =>
  n >= 999_500 ? `${(n / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt` : n === 0 ? '0' : `${Math.round(n / 1000)}rb`

/** Batas atas sumbu grafik: angka bulat terdekat di atas nilai terbesar, yang setengahnya juga bulat. */
export function skalaAtas(terbesar: number): number {
  if (terbesar <= 0) return 1
  const pangkat = 10 ** Math.floor(Math.log10(terbesar))
  return [1, 2, 4, 6, 8, 10].find((n) => n * pangkat >= terbesar)! * pangkat
}

/** Tanggal hari ini di zona WIB, format YYYY-MM-DD. */
export const hariIni = (sekarang = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(sekarang)

/** Tanggal dari alamat halaman bisa salah ketik. Yang tidak ada di kalender diganti hari ini. */
export function tanggalAtauHariIni(teks: string | null): string {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(teks ?? '') ? new Date(`${teks}T00:00:00Z`) : null
  return d && !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === teks ? teks : hariIni()
}

/** Id dari alamat halaman. Database menolak yang bentuknya salah, dan itu bukan masalah koneksi. */
export const idSah = (id: string | null | undefined): id is string => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id ?? '')

/** Jam sekarang di zona WIB, format HH:MM. */
export const jamSekarang = (sekarang = new Date()) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).format(sekarang)

/** Tanggal YYYY-MM-DD yang maju atau mundur sekian hari. */
export function geserTanggal(tanggal: string, hari: number): string {
  const [y, m, d] = tanggal.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + hari)).toISOString().slice(0, 10)
}

/** Tujuh tanggal, Senin sampai Minggu, yang memuat `tanggal`. */
export function seminggu(tanggal: string): string[] {
  const dariSenin = (new Date(tanggal + 'T00:00:00Z').getUTCDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => geserTanggal(tanggal, i - dariSenin))
}

/** 0812-xxx, +62 812 xxx, atau 812xxx menjadi 62812xxx. Null jika tidak masuk akal. */
export function normalkanWa(masukan: string): string | null {
  let n = masukan.replace(/[\s\-().]/g, '').replace(/^\+/, '')
  if (n.startsWith('0')) n = '62' + n.slice(1)
  else if (n.startsWith('8')) n = '62' + n
  return /^62[0-9]{7,14}$/.test(n) ? n : null
}

/** 6281234567890 ditulis 0812-3456-7890. */
export const tulisWa = (no: string) => no.replace(/^62/, '0').replace(/(\d{4})(?=\d)/g, '$1-')

/** Bulan YYYY-MM yang maju atau mundur sekian bulan. */
export function geserBulan(bulan: string, n: number): string {
  const [y, m] = bulan.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)
}

/** Jumlah bulan penuh antara dua tanggal YYYY-MM-DD. */
export function selisihBulan(dari: string, sampai: string): number {
  const [y1, m1, d1] = dari.split('-').map(Number)
  const [y2, m2, d2] = sampai.split('-').map(Number)
  return (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0)
}

/** "09:30" atau "09:30:00" menjadi menit sejak tengah malam. */
export const keMenit = (jam: string) => Number(jam.slice(0, 2)) * 60 + Number(jam.slice(3, 5))

export const keJam = (menit: number) =>
  `${String(Math.floor(menit / 60) % 24).padStart(2, '0')}:${String(menit % 60).padStart(2, '0')}`

export type Lokasi = 'outlet' | 'homecare'
export type Jeda = { persiapan_menit: number; perjalanan_menit: number }

/** Menit kosong yang dibutuhkan di antara dua booking: persiapan, ditambah perjalanan jika salah satunya homecare. */
export const jedaAntara = (jeda: Jeda, a: Lokasi, b: Lokasi) =>
  jeda.persiapan_menit + (a === 'homecare' || b === 'homecare' ? jeda.perjalanan_menit : 0)

/** Selesai tepat saat jadwal berikutnya mulai tidak dianggap bentrok, kecuali butuh jeda. */
export function tumpangTindih(mulaiA: string, durasiA: number, mulaiB: string, durasiB: number, jeda = 0): boolean {
  const a = keMenit(mulaiA)
  const b = keMenit(mulaiB)
  return a < b + durasiB + jeda && b < a + durasiA + jeda
}

type BookingJadwal = {
  id: string
  bidan_id: string
  status: 'dipesan' | 'selesai' | 'batal'
  jam_mulai: string
  lokasi: Lokasi
  booking_item: { durasi_menit: number }[]
}

const lamaJadwal = (b: BookingJadwal) => b.booking_item.reduce((total, i) => total + i.durasi_menit, 0)

/** Menit kosong di antara dua jadwal. Negatif jika bertabrakan. */
export const jarakMenit = (mulaiA: string, durasiA: number, mulaiB: string, durasiB: number) =>
  Math.max(keMenit(mulaiB) - keMenit(mulaiA) - durasiA, keMenit(mulaiA) - keMenit(mulaiB) - durasiB)

const sebidan = (daftar: BookingJadwal[], a: BookingJadwal) =>
  daftar.filter((b) => b.id !== a.id && b.bidan_id === a.bidan_id && b.status !== 'batal')

/** Dari booking satu hari: id booking yang bertabrakan, dengan jam mulai lawannya. Keduanya ditandai. */
export function cariBentrok(daftar: BookingJadwal[]): Map<string, string[]> {
  const hasil = new Map<string, string[]>()
  for (const a of daftar.filter((b) => b.status !== 'batal')) {
    const lawan = sebidan(daftar, a).filter((b) => tumpangTindih(a.jam_mulai, lamaJadwal(a), b.jam_mulai, lamaJadwal(b)))
    if (lawan.length > 0) hasil.set(a.id, lawan.map((b) => b.jam_mulai.slice(0, 5)))
  }
  return hasil
}

/**
 * Menit jeda dari booking sebelumnya, untuk booking yang jaraknya kurang dari jeda yang disarankan, tanpa bertabrakan.
 * Satu jarak satu tanda: hanya booking yang belakangan, dengan booking terdekat sebelumnya.
 */
export function cariMepet(daftar: BookingJadwal[], jeda: Jeda): Map<string, number> {
  const hasil = new Map<string, number>()
  for (const a of daftar.filter((b) => b.status !== 'batal')) {
    const [terdekat] = sebidan(daftar, a)
      .filter((b) => b.jam_mulai < a.jam_mulai)
      .map((b) => ({
        jarak: jarakMenit(a.jam_mulai, lamaJadwal(a), b.jam_mulai, lamaJadwal(b)),
        saran: jedaAntara(jeda, a.lokasi, b.lokasi),
      }))
      .filter((m) => m.jarak >= 0 && m.jarak < m.saran)
      .sort((x, y) => x.jarak - y.jarak)
    if (terdekat) hasil.set(a.id, terdekat.jarak)
  }
  return hasil
}

/** Menit selesainya kunjungan bidan yang sama sebelum `a`, selama belum ditandai selesai. 0 jika tidak ada. */
export const selesaiSebelum = (daftar: BookingJadwal[], a: BookingJadwal) =>
  Math.max(0, ...sebidan(daftar, a).filter((b) => b.status === 'dipesan' && b.jam_mulai < a.jam_mulai).map((b) => keMenit(b.jam_mulai) + lamaJadwal(b)))

/** Jam kosong terdekat sebelum dan sesudah `jam`. `daftar` harus urut. */
export function saranJam(daftar: string[], jam: string, kosong: (jam: string) => boolean): string[] {
  const bisa = daftar.filter(kosong)
  return [bisa.filter((j) => j < jam).at(-1), bisa.find((j) => j > jam)].filter((j) => j !== undefined)
}

export function tagihan(item: { harga: number }[], potongan: number, transport: number) {
  const layanan = item.reduce((total, i) => total + i.harga, 0)
  return { layanan, total: layanan - potongan + transport }
}

export type Metode = 'tunai' | 'qris' | 'transfer'
export const NAMA_METODE: Record<Metode, string> = { tunai: 'tunai', qris: 'QRIS', transfer: 'transfer' }

/** 12 menjadi BB-00012. */
export const nomorNota = (nomor: number) => `BB-${String(nomor).padStart(5, '0')}`

/** Isi QRIS berupa deretan: 2 angka kode, 2 angka panjang, lalu nilainya. */
function pecahQris(teks: string): [string, string][] | null {
  const hasil: [string, string][] = []
  for (let i = 0; i < teks.length; ) {
    const kepala = teks.slice(i, i + 4)
    const panjang = Number(kepala.slice(2))
    const nilai = teks.slice(i + 4, i + 4 + panjang)
    if (!/^\d{4}$/.test(kepala) || panjang === 0 || nilai.length < panjang) return null
    hasil.push([kepala.slice(0, 2), nilai])
    i += 4 + panjang
  }
  return hasil
}

/** CRC-16/CCITT-FALSE, empat huruf terakhir di setiap QRIS. */
function crcQris(teks: string): string {
  let crc = 0xffff
  for (let i = 0; i < teks.length; i++) {
    crc ^= teks.charCodeAt(i) << 8
    for (let b = 0; b < 8; b++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** Memeriksa QRIS statis dan membaca nama usahanya, supaya admin tahu kodenya benar. */
export function bacaQris(teks: string): { nama: string; kota: string } | { galat: string } {
  const isi = new Map(pecahQris(teks))
  if (isi.get('00') !== '01' || isi.get('58') !== 'ID' || isi.get('53') !== '360' || !isi.get('59')) return { galat: 'Kode QR ini bukan QRIS.' }
  if (isi.get('63')?.toUpperCase() !== crcQris(teks.slice(0, -4))) return { galat: 'Isi QRIS rusak. Coba gambar lain.' }
  if (isi.get('01') === '12' || isi.has('54')) return { galat: 'QRIS ini hanya untuk satu transaksi. Pakai QRIS statis, yang ditempel di kasir.' }
  return { nama: isi.get('59')!, kota: isi.get('60') ?? '' }
}

/** QRIS statis ditambah nominal, supaya pelanggan tidak mengetik sendiri. */
export function qrisNominal(qris: string, total: number): string {
  const isi = pecahQris(qris)
  if (!isi || total <= 0) return qris
  const baru = isi.filter(([kode]) => !['01', '54', '63'].includes(kode))
  baru.push(['01', '12'], ['54', String(total)])
  const teks = baru
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([kode, nilai]) => `${kode}${String(nilai.length).padStart(2, '0')}${nilai}`)
    .join('') + '6304'
  return teks + crcQris(teks)
}

export type BookingRekap = {
  tanggal: string
  status: 'dipesan' | 'selesai' | 'batal'
  status_bayar: 'belum' | 'lunas'
  metode_bayar: Metode | null
  tanggal_bayar: string | null
  potongan: number
  biaya_transport: number
  booking_item: { harga: number }[]
}

const nol = () => ({ kunjungan: 0, pemasukan: 0, transport: 0 })

/**
 * Rekap untuk tanggal `awal` sampai `akhir` (termasuk keduanya).
 * Kunjungan dan tagihan belum dibayar menurut tanggal booking,
 * pemasukan dan transport menurut tanggal uang diterima.
 */
export function hitungRekap(daftar: BookingRekap[], awal: string, akhir: string) {
  const dalam = (tanggal: string | null): tanggal is string => tanggal !== null && tanggal >= awal && tanggal <= akhir
  const total = { ...nol(), tunai: 0, qris: 0, transfer: 0, belumDibayar: 0 }
  const hari = new Map<string, ReturnType<typeof nol>>()
  const baris = (tanggal: string) => {
    if (!hari.has(tanggal)) hari.set(tanggal, nol())
    return hari.get(tanggal)!
  }

  for (const b of daftar) {
    const { layanan, total: tertagih } = tagihan(b.booking_item, b.potongan, b.biaya_transport)
    if (b.status === 'selesai' && dalam(b.tanggal)) {
      total.kunjungan++
      baris(b.tanggal).kunjungan++
      if (b.status_bayar === 'belum') total.belumDibayar += tertagih
    }
    if (b.status_bayar === 'lunas' && dalam(b.tanggal_bayar)) {
      const bersih = layanan - b.potongan
      total.pemasukan += bersih
      total.transport += b.biaya_transport
      total[b.metode_bayar!] += bersih
      baris(b.tanggal_bayar).pemasukan += bersih
      baris(b.tanggal_bayar).transport += b.biaya_transport
    }
  }

  const perHari = [...hari].sort(([a], [b]) => a.localeCompare(b)).map(([tanggal, isi]) => ({ tanggal, ...isi }))
  return { ...total, perHari }
}

/** "2027-02" menjadi tanggal pertama dan terakhirnya. */
export function rentangBulan(bulan: string): [string, string] {
  const [tahun, bln] = bulan.split('-').map(Number)
  const terakhir = new Date(Date.UTC(tahun, bln, 0)).getUTCDate()
  return [`${bulan}-01`, `${bulan}-${terakhir}`]
}

/**
 * CSV berpemisah titik koma (bawaan Excel berbahasa Indonesia).
 * Teks yang diawali = + - @ diberi tanda petik agar tidak dijalankan sebagai rumus.
 */
export function buatCsv(judul: string[], baris: (string | number | boolean | null)[][]): string {
  const sel = (nilai: string | number | boolean | null) => {
    if (nilai === null) return ''
    if (typeof nilai === 'boolean') return nilai ? 'ya' : 'tidak'
    if (typeof nilai === 'number') return String(nilai)
    const aman = /^[=+\-@\t\r]/.test(nilai) ? `'${nilai}` : nilai
    return `"${aman.replace(/"/g, '""')}"`
  }
  return [judul, ...baris].map((b) => b.map(sel).join(';')).join('\r\n')
}

export type DataUmur = {
  tanggal_lahir: string | null
  umur_perkiraan_bulan: number | null
  umur_dicatat_pada: string | null
}

export function umurBulan(anak: DataUmur, padaTanggal = hariIni()): number {
  if (anak.tanggal_lahir) return selisihBulan(anak.tanggal_lahir, padaTanggal)
  return anak.umur_perkiraan_bulan! + selisihBulan(anak.umur_dicatat_pada!, padaTanggal)
}

export function tulisUmur(anak: DataUmur, padaTanggal = hariIni()): string {
  const total = umurBulan(anak, padaTanggal)
  const tahun = Math.floor(total / 12)
  const bulan = total % 12
  const teks = tahun === 0 ? `${bulan} bln` : bulan === 0 ? `${tahun} th` : `${tahun} th ${bulan} bln`
  return anak.tanggal_lahir ? teks : `${teks} (perkiraan)`
}

/** Dikelompokkan menurut kategori, urut abjad. Yang tanpa kategori paling akhir. */
export function perKategori<T extends { kategori: string }>(daftar: T[]): [string, T[]][] {
  const nama = [...new Set(daftar.map((l) => l.kategori))].sort((a, b) => (a && b ? a.localeCompare(b, 'id') : a ? -1 : 1))
  return nama.map((k) => [k, daftar.filter((l) => l.kategori === k)])
}

export type BagianHari = 'Pagi' | 'Siang' | 'Sore'
export const BAGIAN_HARI: BagianHari[] = ['Pagi', 'Siang', 'Sore']
/** Pagi sebelum 12.00, siang sebelum 15.00, sisanya sore. */
export const bagianHari = (jam: string): BagianHari => (jam < '12:00' ? 'Pagi' : jam < '15:00' ? 'Siang' : 'Sore')

/** "35 menit", "2 jam", "1 jam 20 menit" */
export function tulisLama(menit: number) {
  const jam = Math.floor(menit / 60)
  return [jam && `${jam} jam`, (menit % 60 || !jam) && `${menit % 60} menit`].filter(Boolean).join(' ')
}

/** Keadaan kunjungan hari ini terhadap jam sekarang. */
export type Langkah =
  | { jenis: 'berlangsung'; sisa: number }
  /**
   * `berangkat`: homecare yang sisa waktunya tinggal selama perjalanan.
   * `tunggu`: jam selesai kunjungan sebelumnya, jika bidannya masih di sana.
   */
  | { jenis: 'menunggu'; sisa: number; segera: boolean; berangkat: boolean; tunggu: string | null }

/** Kosong jika kunjungannya sudah lewat. Semua dalam menit, `mulai` dan `sekarang` sejak tengah malam. */
export function langkahKini(mulai: number, lama: number, sekarang: number, perjalanan = 0, selesaiSebelumnya = 0): Langkah | null {
  if (sekarang >= mulai + lama) return null
  if (sekarang >= mulai) return { jenis: 'berlangsung', sisa: mulai + lama - sekarang }
  const sisa = mulai - sekarang
  const berangkat = sisa <= perjalanan
  return { jenis: 'menunggu', sisa, segera: sisa <= 15, berangkat, tunggu: berangkat && sekarang < selesaiSebelumnya ? keJam(selesaiSebelumnya) : null }
}

/**
 * Jam mulai untuk kalender jam, 08.00 sampai 19.00: tiap jam bulat. Jam setengahan hanya
 * ikut kalau jam bulatnya penuh tetapi setengahnya kosong, supaya daftarnya pendek.
 */
export const jamRingkas = (kosong: (jam: string) => boolean) =>
  Array.from({ length: 23 }, (_, i) => keJam(8 * 60 + i * 30))
    .filter((j) => j.endsWith(':00') || (kosong(j) && !kosong(`${j.slice(0, 2)}:00`)))
