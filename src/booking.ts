import { hariIni, jamSekarang, keJam, keMenit, langkahKini, NAMA_METODE, nomorNota, rupiah, tagihan, tulisLama, type DataUmur, type Jeda, type Metode } from './util'

export type Item = {
  id: string
  anak_id: string
  layanan_id: string
  nama_layanan: string
  harga: number
  durasi_menit: number
  anak: (DataUmur & { nama: string }) | null
}

export type Booking = {
  id: string
  /** Dasar nomor nota. */
  nomor: number
  pelanggan_id: string
  bidan_id: string
  tanggal: string
  jam_mulai: string
  lokasi: 'outlet' | 'homecare'
  alamat_kunjungan: string
  status: 'dipesan' | 'selesai' | 'batal'
  biaya_transport: number
  potongan: number
  status_bayar: 'belum' | 'lunas'
  metode_bayar: Metode | null
  tanggal_bayar: string | null
  catatan: string
  /** Kapan pengingat WA terakhir dibuka. Bukan bukti terkirim. */
  diingatkan_pada: string | null
  /** Kapan statusnya menjadi selesai. */
  selesai_pada: string | null
  /** `no_wa` kosong untuk bidan: nomornya tidak dikirim database. */
  pelanggan: { nama_ortu: string; no_wa: string | null } | null
  pengguna: { nama: string } | null
  booking_item: Item[]
}

export const PILIH_BOOKING = '*, pelanggan:ortu(nama_ortu, no_wa), pengguna(nama), booking_item(*, anak(nama, tanggal_lahir, umur_perkiraan_bulan, umur_dicatat_pada))'

export const lamaMenit = (b: { booking_item: { durasi_menit: number }[] }) =>
  b.booking_item.reduce((total, i) => total + i.durasi_menit, 0)

/** Berlangsung atau berapa lama lagi, hanya untuk booking hari ini yang belum selesai. */
export const langkahBooking = (b: Booking, sekarang: number, jeda: Jeda | null) =>
  b.status === 'dipesan' && b.tanggal === hariIni()
    ? langkahKini(keMenit(b.jam_mulai), lamaMenit(b), sekarang, b.lokasi === 'homecare' ? jeda?.perjalanan_menit : 0)
    : null

/** Nama layanan dikumpulkan per anak, supaya nama anak tidak berulang. */
export function layananPerAnak(item: Item[]): [string, string[]][] {
  const hasil = new Map<string, [string, string[]]>()
  for (const i of item) {
    if (!hasil.has(i.anak_id)) hasil.set(i.anak_id, [i.anak?.nama ?? '-', []])
    hasil.get(i.anak_id)![1].push(i.nama_layanan)
  }
  return [...hasil.values()]
}

/** "3 layanan, 1 jam 30 menit" */
export const tulisJumlah = (b: { booking_item: { durasi_menit: number }[] }) => `${b.booking_item.length} layanan, ${tulisLama(lamaMenit(b))}`

/** "09:00–10:30" */
export const rentang = (jam: string, menit: number) => `${jam.slice(0, 5)}–${keJam(keMenit(jam) + menit)}`

/** Bentuk `hari` menulis tahunnya hanya jika bukan tahun ini. */
export const tulisTanggal = (tanggal: string, bentuk: 'panjang' | 'hari' | 'pendek' | 'ringkas' = 'panjang') =>
  new Date(tanggal + 'T00:00:00').toLocaleDateString(
    'id-ID',
    bentuk === 'panjang'
      ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
      : bentuk === 'ringkas'
        ? { weekday: 'short', day: 'numeric', month: 'short' }
        : bentuk === 'hari'
          ? { weekday: 'long', day: 'numeric', month: 'short', year: tanggal.slice(0, 4) === hariIni().slice(0, 4) ? undefined : 'numeric' }
          : { day: 'numeric', month: 'short', year: 'numeric' },
  )

export const tautanPeta = (alamat: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(alamat)}`

/** Booking yang belum lewat: pesannya sudah berisi pengingat. Selain itu chat kosong. */
export const perluDiingatkan = (b: Booking) => b.status === 'dipesan' && `${b.tanggal} ${b.jam_mulai}` > `${hariIni()} ${jamSekarang()}`

/** Batas bidan mengurungkan selesai, sama dengan di fungsi `urungkan_selesai`. Kosong jika sudah lewat. */
export function batasUrung(b: Booking) {
  if (b.status !== 'selesai' || !b.selesai_pada) return null
  const batas = new Date(Date.parse(b.selesai_pada) + 10 * 60_000)
  return batas > new Date() ? batas : null
}

/** "WA dibuka 16:20", dengan tanggal jika bukan hari ini. */
export function tulisPengingat(pada: string) {
  const saat = new Date(pada)
  const hari = hariIni(saat)
  return `WA dibuka ${hari === hariIni() ? '' : `${tulisTanggal(hari, 'ringkas')}, `}${jamSekarang(saat)}`
}

export function tautanWa(b: Booking) {
  const nomor = `https://wa.me/${b.pelanggan!.no_wa}`
  if (!perluDiingatkan(b)) return nomor
  const layanan = layananPerAnak(b.booking_item).map(([anak, nama]) => `${new Intl.ListFormat('id-ID').format(nama)} untuk ${anak}`).join(', ')
  const tempat = b.lokasi === 'homecare' ? `Bidan kami akan datang ke ${b.alamat_kunjungan}.` : 'Kami tunggu di outlet Bee Babyspa.'
  const pesan = `Halo ${b.pelanggan!.nama_ortu}, kami dari Bee Babyspa ingin mengingatkan jadwal ${layanan} pada ${tulisTanggal(b.tanggal)} pukul ${b.jam_mulai.slice(0, 5)}. ${tempat} Terima kasih.`
  return `${nomor}?text=${encodeURIComponent(pesan)}`
}

/** Nota berupa teks untuk dikirim ke pelanggan. Hanya untuk booking yang sudah lunas. */
export function tautanNota(b: Booking) {
  const baris = [
    `*Nota Bee Babyspa ${nomorNota(b.nomor)}*`,
    `${b.pelanggan!.nama_ortu}, kunjungan ${tulisTanggal(b.tanggal, 'pendek')}`,
    '',
    ...b.booking_item.map((i) => `${i.nama_layanan}${i.anak ? ` (${i.anak.nama})` : ''}: ${rupiah(i.harga)}`),
    ...(b.potongan > 0 ? [`Potongan: −${rupiah(b.potongan)}`] : []),
    ...(b.biaya_transport > 0 ? [`Transport: ${rupiah(b.biaya_transport)}`] : []),
    `*Total: ${rupiah(tagihan(b.booking_item, b.potongan, b.biaya_transport).total)}*`,
    `Lunas, ${NAMA_METODE[b.metode_bayar!]}, ${tulisTanggal(b.tanggal_bayar!, 'pendek')}`,
    '',
    'Terima kasih atas kunjungannya.',
  ]
  return `https://wa.me/${b.pelanggan!.no_wa}?text=${encodeURIComponent(baris.join('\n'))}`
}
