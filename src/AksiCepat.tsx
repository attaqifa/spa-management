import { lamaMenit, tautanPeta, tautanWa, type Booking } from './booking'
import { Chat, Pin } from './Ikon'
import { hariIni, keMenit } from './util'

type Prop = {
  booking: Booking
  /** Menit sejak tengah malam (WIB). */
  sekarang: number
}

/** Pintasan sebelum dan selama kunjungan. Bayar dan selesai hanya ada di rincian, supaya tidak tertekan saat menggulir jadwal. */
export function AksiCepat({ booking: b, sekarang }: Prop) {
  const hari = hariIni()
  const mulai = keMenit(b.jam_mulai)
  const belumMulai = b.tanggal > hari || (b.tanggal === hari && sekarang < mulai)
  const belumBerakhir = b.tanggal > hari || (b.tanggal === hari && sekarang < mulai + lamaMenit(b))
  const ingatkan = belumMulai && b.pelanggan
  const peta = belumBerakhir && b.lokasi === 'homecare' && b.alamat_kunjungan
  if (b.status !== 'dipesan' || (!ingatkan && !peta)) return null

  return (
    <div className="cepat" role="group" aria-label={`Pintasan untuk ${b.pelanggan?.nama_ortu ?? ''}, ${b.jam_mulai.slice(0, 5)}`}>
      {ingatkan && <a className="tombol-kedua ingat" href={tautanWa(b)} target="_blank" rel="noreferrer"><Chat /><span>Ingatkan</span></a>}
      {peta && <a className="tombol-kedua peta" href={tautanPeta(peta)} target="_blank" rel="noreferrer"><Pin />Peta</a>}
    </div>
  )
}
