import { catatPengingat } from './aksi'
import { lamaMenit, tautanPeta, tautanWa, type Booking } from './booking'
import { Chat, Pin } from './Ikon'
import { kabarkan } from './Kabar'
import { hariIni, keMenit } from './util'

type Prop = {
  booking: Booking
  /** Menit sejak tengah malam (WIB). */
  sekarang: number
  onBerubah: () => void
}

/** Membuka WA berisi pengingat dan mencatat waktunya, supaya terlihat siapa yang sudah diurus. */
export function TautanIngat({ booking: b, className, teks, onBerubah }: { booking: Booking; className: string; teks: string; onBerubah: () => void }) {
  // Tautannya tetap dibuka walau pencatatannya gagal.
  async function catat() {
    const { error } = await catatPengingat(b.id)
    if (error) kabarkan('Waktu pengingat belum tercatat. Periksa koneksi.')
    else onBerubah()
  }
  return <a className={className} href={tautanWa(b)} target="_blank" rel="noreferrer" onClick={catat}><Chat /><span>{teks}</span></a>
}

/** Pintasan sebelum dan selama kunjungan. Bayar dan selesai hanya ada di rincian, supaya tidak tertekan saat menggulir jadwal. */
export function AksiCepat({ booking: b, sekarang, onBerubah }: Prop) {
  const hari = hariIni()
  const mulai = keMenit(b.jam_mulai)
  const belumMulai = b.tanggal > hari || (b.tanggal === hari && sekarang < mulai)
  const belumBerakhir = b.tanggal > hari || (b.tanggal === hari && sekarang < mulai + lamaMenit(b))
  const ingatkan = belumMulai && b.pelanggan?.no_wa
  const peta = belumBerakhir && b.lokasi === 'homecare' && b.alamat_kunjungan
  if (b.status !== 'dipesan' || (!ingatkan && !peta)) return null

  return (
    <div className="cepat" role="group" aria-label={`Pintasan untuk ${b.pelanggan?.nama_ortu ?? ''}, ${b.jam_mulai.slice(0, 5)}`}>
      {ingatkan && <TautanIngat booking={b} className="tombol-kedua ingat" teks="Ingatkan" onBerubah={onBerubah} />}
      {peta && <a className="tombol-kedua peta" href={tautanPeta(peta)} target="_blank" rel="noreferrer"><Pin />Peta</a>}
    </div>
  )
}
