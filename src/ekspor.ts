import { ambilSemua } from './data'
import { supabase } from './supabase'
import { buatCsv, hariIni, nomorNota } from './util'

type Sel = string | number | boolean | null
type Baris = Record<string, Sel | Record<string, Sel> | null>

type Tabel = {
  judul: string
  tabel: string
  pilih: string
  /** nama kolom CSV dan cara mengambil nilainya */
  kolom: [string, (b: Baris) => Sel][]
}

const k = (nama: string): [string, (b: Baris) => Sel] => [nama, (b) => b[nama] as Sel]
const relasi = (judul: string, tabel: string, nama: string): [string, (b: Baris) => Sel] => [
  judul,
  (b) => (b[tabel] as Record<string, Sel> | null)?.[nama] ?? null,
]

export const EKSPOR: Tabel[] = [
  {
    judul: 'Booking',
    tabel: 'booking',
    pilih: '*, pelanggan(nama_ortu), pengguna(nama)',
    kolom: [
      k('id'), ['no_nota', (b) => nomorNota(b.nomor as number)], k('tanggal'), k('jam_mulai'), k('pelanggan_id'), relasi('orang_tua', 'pelanggan', 'nama_ortu'),
      relasi('bidan', 'pengguna', 'nama'), k('lokasi'), k('alamat_kunjungan'), k('status'), k('biaya_transport'),
      k('potongan'), k('status_bayar'), k('metode_bayar'), k('tanggal_bayar'), k('catatan'),
    ],
  },
  {
    judul: 'Rincian layanan',
    tabel: 'booking_item',
    pilih: '*, anak(nama)',
    kolom: [k('id'), k('booking_id'), k('anak_id'), relasi('anak', 'anak', 'nama'), k('nama_layanan'), k('harga'), k('durasi_menit')],
  },
  {
    judul: 'Pelanggan',
    tabel: 'pelanggan',
    pilih: '*',
    // Spasi membuat Excel memperlakukan nomor sebagai teks, bukan angka 6,28E+12.
    kolom: [k('id'), k('nama_ortu'), ['no_wa', (b) => String(b.no_wa).replace(/^62/, '62 ')], k('alamat')],
  },
  {
    judul: 'Anak',
    tabel: 'anak',
    pilih: '*',
    kolom: [k('id'), k('pelanggan_id'), k('nama'), k('tanggal_lahir'), k('umur_perkiraan_bulan'), k('umur_dicatat_pada')],
  },
  { judul: 'Layanan', tabel: 'layanan', pilih: '*', kolom: [k('id'), k('nama'), k('kategori'), k('harga'), k('durasi_menit'), k('aktif')] },
]

/** Mengunduh seluruh isi satu tabel. Mengembalikan false jika gagal memuat. */
export async function unduh({ tabel, pilih, kolom }: Tabel): Promise<boolean> {
  const { data } = await ambilSemua<Baris>((dari, sampai) => supabase.from(tabel).select(pilih).order('id').range(dari, sampai))
  if (!data) return false

  const csv = buatCsv(
    kolom.map(([nama]) => nama),
    data.map((b) => kolom.map(([, nilai]) => nilai(b))),
  )
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
  const tautan = document.createElement('a')
  tautan.href = url
  tautan.download = `beebabyspa-${tabel}-${hariIni()}.csv`
  tautan.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
