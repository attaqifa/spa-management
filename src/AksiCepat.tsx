import { useRef, useState } from 'react'
import { catatBayar, pesanGalat, tandaiStatus, type Metode } from './aksi'
import { lamaMenit, tautanPeta, tautanWa, type Booking } from './booking'
import { Centang, Chat, Pin, Uang } from './Ikon'
import { kabarkan } from './Kabar'
import { hariIni, keMenit, rupiah, tagihan } from './util'

type Prop = {
  booking: Booking
  admin: boolean
  /** Menit sejak tengah malam (WIB). */
  sekarang: number
  memuat: boolean
  onBerubah: () => void
}

/** Langkah berikutnya untuk satu booking, langsung dari Jadwal. Kosong jika sudah beres. */
export function AksiCepat({ booking: b, admin, sekarang, memuat, onBerubah }: Prop) {
  const [tahap, setTahap] = useState<'selesai' | 'bayar' | null>(null)
  const [proses, setProses] = useState(false)
  const [galat, setGalat] = useState('')
  const wadah = useRef<HTMLDivElement>(null)

  const hari = hariIni()
  const mulai = keMenit(b.jam_mulai)
  const dipesan = b.status === 'dipesan'
  const sudahMulai = b.tanggal < hari || (b.tanggal === hari && mulai <= sekarang)
  const belumBerakhir = b.tanggal > hari || (b.tanggal === hari && sekarang < mulai + lamaMenit(b))
  const tagih = b.status === 'selesai' && b.status_bayar === 'belum'
  if (!dipesan && !tagih && !galat) return null

  const nama = b.pelanggan?.nama_ortu ?? ''
  const total = rupiah(tagihan(b.booking_item, b.potongan, b.biaya_transport).total)
  const sibuk = proses || memuat

  function buka(t: typeof tahap) {
    setTahap(t)
    setGalat('')
    wadah.current?.focus({ preventScroll: true })
  }

  async function jalankan(aksi: PromiseLike<{ error: { code?: string; pesan?: string } | null }>, berhasil: string) {
    setProses(true)
    const { error } = await aksi
    setProses(false)
    setTahap(null)
    setGalat(error ? (error.pesan ?? pesanGalat(error)) : '')
    if (!error) kabarkan(berhasil)
    // Tombolnya bisa hilang, jadi fokus kembali ke booking ini.
    document.getElementById(`booking-${b.id}`)?.focus({ preventScroll: true })
    onBerubah()
  }

  const lunas = b.status_bayar === 'lunas'

  /** Selesai dan pembayaran dalam satu langkah, karena biasanya terjadi bersamaan. */
  async function selesaiDanBayar(m: Metode) {
    const status = await tandaiStatus(b.id, 'selesai')
    if (status.error) return status
    const { error } = await catatBayar(b.id, m)
    return { error: error && { pesan: 'Kunjungan sudah ditandai selesai, tetapi pembayarannya belum tentu tercatat. Periksa statusnya.' } }
  }

  const bayar = (m: Metode) => jalankan(catatBayar(b.id, m), `${nama}: ${total} lunas, ${m}.`)

  return (
    <div className="cepat" ref={wadah} tabIndex={-1} role="group" aria-label={`Aksi untuk ${nama}, ${b.jam_mulai.slice(0, 5)}`}>
      {galat && <p className="galat" role="alert">{galat}</p>}

      {tahap === null && dipesan && (
        <>
          {!sudahMulai && b.pelanggan && (
            <a className="tombol-kedua ingat" href={tautanWa(b)} target="_blank" rel="noreferrer"><Chat /><span>Ingatkan</span></a>
          )}
          {belumBerakhir && b.lokasi === 'homecare' && b.alamat_kunjungan && (
            <a className="tombol-kedua peta" href={tautanPeta(b.alamat_kunjungan)} target="_blank" rel="noreferrer"><Pin />Peta</a>
          )}
          {sudahMulai && (
            <button className="utama" disabled={sibuk} onClick={() => buka('selesai')}><Centang />Selesai</button>
          )}
        </>
      )}
      {tahap === null && tagih && (
        <button className="tagih" disabled={sibuk} onClick={() => buka('bayar')}><Uang />Terima {total}</button>
      )}

      {tahap !== null && (
        <>
          <p>
            {tahap === 'bayar' ? `${total} diterima lewat apa?` : lunas ? 'Kunjungan sudah selesai?' : `Selesai. ${total} sudah dibayar?`}
            {!admin && <small>Setelah disimpan, hanya admin yang bisa mengubah.</small>}
          </p>
          {proses && <span>Menyimpan…</span>}
          {!proses && tahap === 'selesai' && !lunas && (
            <>
              <button disabled={sibuk} onClick={() => jalankan(selesaiDanBayar('tunai'), `${nama}: selesai, ${total} lunas, tunai.`)}>Tunai</button>
              <button disabled={sibuk} onClick={() => jalankan(selesaiDanBayar('transfer'), `${nama}: selesai, ${total} lunas, transfer.`)}>Transfer</button>
              <button className="kedua" disabled={sibuk} onClick={() => jalankan(tandaiStatus(b.id, 'selesai'), `Kunjungan ${nama} selesai, belum dibayar.`)}>Belum dibayar</button>
            </>
          )}
          {!proses && tahap === 'selesai' && lunas && (
            <button className="utama" disabled={sibuk} onClick={() => jalankan(tandaiStatus(b.id, 'selesai'), `Kunjungan ${nama} selesai.`)}>Ya, selesai</button>
          )}
          {!proses && tahap === 'bayar' && (
            <>
              <button className="tagih" disabled={sibuk} onClick={() => bayar('tunai')}>Tunai</button>
              <button className="tagih" disabled={sibuk} onClick={() => bayar('transfer')}>Transfer</button>
            </>
          )}
          {!proses && <button className="tautan" onClick={() => buka(null)}>Tidak jadi</button>}
        </>
      )}
    </div>
  )
}
