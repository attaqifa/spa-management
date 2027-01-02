import { Link, useViewTransitionState } from 'react-router-dom'
import { AksiCepat } from './AksiCepat'
import { lamaMenit, layananPerAnak, perluDiingatkan, tulisJumlah, tulisPengingat, type Booking } from './booking'
import { titipData } from './data'
import { Chat, Jam, Rumah, Seru, Toko } from './Ikon'
import { Laju } from './Kini'
import { useBukaHalus } from './pindah'
import { Status } from './Status'
import { hariIni, keJam, keMenit, rupiah, tagihan, tulisLama, type Langkah, type Mepet } from './util'

type Prop = {
  booking: Booking
  admin: boolean
  /** Menit sejak tengah malam (WIB). */
  sekarang: number
  /** Diisi untuk kunjungan yang berlangsung dan yang berikutnya. */
  langkah?: Langkah | null
  bentrok?: string[]
  /** Jeda dari booking sebelumnya kurang dari saran. */
  mepet?: Mepet
  /** Di kelompok "sudah beres", yang judulnya sudah menyebut statusnya. */
  terlipat?: boolean
  onBerubah: () => void
}

/** Satu booking di daftar: isi singkat dan statusnya. Ketuk untuk bayar atau menandai selesai. */
export function BarisBooking({ booking: b, admin, sekarang, langkah, bentrok, mepet, terlipat, onBerubah }: Prop) {
  const akhir = keMenit(b.jam_mulai) + lamaMenit(b)
  const beres = b.status === 'batal' || (b.status === 'selesai' && b.status_bayar === 'lunas')
  const terlewat = b.status === 'dipesan' && (b.tanggal < hariIni() || (b.tanggal === hariIni() && akhir <= sekarang))

  const tujuan = `/booking/${b.id}`
  // Baris ini membesar menjadi rinciannya, dan rinciannya mengecil kembali ke sini.
  const membuka = useViewTransitionState(tujuan)
  const buka = useBukaHalus(tujuan)

  return (
    <li className={[langkah ? 'kini' : beres && `beres ${b.status}`, membuka && 'membuka'].filter(Boolean).join(' ') || undefined}>
      <Link id={`booking-${b.id}`} to={tujuan} onClick={(e) => { titipData(`booking|${b.id}`, [b]); buka(e) }}>
        <span className="jam">
          <strong>{b.jam_mulai.slice(0, 5)}</strong>
          {!beres && <span><span className="tersembunyi">sampai </span><span aria-hidden="true">–</span>{keJam(akhir)}</span>}
        </span>
        <span className="isi">
          <span className="orang">
            <strong>{b.pelanggan?.nama_ortu}</strong>
            {terlipat && b.status === 'selesai' ? <span className="tersembunyi">Selesai, lunas</span> : <Status booking={b} langkah={langkah} terlewat={terlewat}>
              {/* Hanya selama masih bisa dihindari. */}
              {bentrok && !beres && !terlewat && <span className="cap bentrok"><Seru />Bentrok dengan {bentrok.join(', ')}</span>}
              {mepet && !beres && !terlewat && (
                <span className="cap mepet"><Jam />{mepet.jarak === 0 ? 'Tanpa jeda' : `Jeda ${tulisLama(mepet.jarak)}`} setelah {mepet.jam}, saran {tulisLama(mepet.saran)}</span>
              )}
            </Status>}
          </span>
          {layananPerAnak(b.booking_item).map(([anak, nama], i) => <span key={i}>{anak}: {nama.join(', ')}</span>)}
          {!beres && (
            <>
              {b.booking_item.length > 1 && <span><strong>{tulisJumlah(b)}</strong></span>}
              {b.status === 'selesai' && <span><strong>Tagihan {rupiah(tagihan(b.booking_item, b.potongan, b.biaya_transport).total)}</strong></span>}
              <span className={b.lokasi === 'homecare' ? 'tempat homecare' : 'tempat'}>
                {b.lokasi === 'homecare' ? <Rumah /> : <Toko />}
                {b.lokasi === 'homecare' ? 'Homecare' : 'Outlet'}
                {admin && `, ${b.pengguna?.nama}`}
              </span>
              {b.diingatkan_pada && perluDiingatkan(b) && <span className="tempat diingatkan"><Chat />{tulisPengingat(b.diingatkan_pada)}</span>}
            </>
          )}
        </span>
      </Link>
      <AksiCepat booking={b} sekarang={sekarang} onBerubah={onBerubah} />
      <Laju langkah={langkah} />
    </li>
  )
}
