import { Link } from 'react-router-dom'
import { AksiCepat } from './AksiCepat'
import { lamaMenit, layananPerAnak, tulisJumlah, type Booking } from './booking'
import { Jam, Rumah, Seru, Toko } from './Ikon'
import { Status } from './Status'
import { hariIni, keJam, keMenit, rupiah, tagihan, tulisLama, type Mepet } from './util'

type Prop = {
  booking: Booking
  admin: boolean
  /** Menit sejak tengah malam (WIB). */
  sekarang: number
  penanda?: string | null
  bentrok?: string[]
  /** Jeda dari booking sebelumnya kurang dari saran. */
  mepet?: Mepet
}

/** Satu booking di daftar: isi singkat dan statusnya. Ketuk untuk bayar atau menandai selesai. */
export function BarisBooking({ booking: b, admin, sekarang, penanda, bentrok, mepet }: Prop) {
  const akhir = keMenit(b.jam_mulai) + lamaMenit(b)
  const beres = b.status === 'batal' || (b.status === 'selesai' && b.status_bayar === 'lunas')
  const terlewat = b.status === 'dipesan' && (b.tanggal < hariIni() || (b.tanggal === hariIni() && akhir <= sekarang))

  return (
    <li className={penanda ? 'kini' : beres ? `beres ${b.status}` : undefined}>
      <Link id={`booking-${b.id}`} to={`/booking/${b.id}`}>
        <span className="jam">
          <strong>{b.jam_mulai.slice(0, 5)}</strong>
          {!beres && <span><span className="tersembunyi">sampai </span><span aria-hidden="true">–</span>{keJam(akhir)}</span>}
        </span>
        <span className="isi">
          <span className="orang">
            <strong>{b.pelanggan?.nama_ortu}</strong>
            <Status booking={b} kini={penanda ?? (terlewat ? 'Belum ditandai selesai' : null)}>
              {/* Hanya selama masih bisa dihindari. */}
              {bentrok && !beres && !terlewat && <span className="cap bentrok"><Seru />Bentrok dengan {bentrok.join(', ')}</span>}
              {mepet && !beres && !terlewat && (
                <span className="cap mepet"><Jam />{mepet.jarak === 0 ? 'Tanpa jeda' : `Jeda ${tulisLama(mepet.jarak)}`} setelah {mepet.jam}, saran {tulisLama(mepet.saran)}</span>
              )}
            </Status>
          </span>
          {!beres && (
            <>
              {layananPerAnak(b.booking_item).map(([anak, nama], i) => <span key={i}>{anak}: {nama.join(', ')}</span>)}
              {b.booking_item.length > 1 && <span><strong>{tulisJumlah(b)}</strong></span>}
              {b.status === 'selesai' && <span><strong>Tagihan {rupiah(tagihan(b.booking_item, b.potongan, b.biaya_transport).total)}</strong></span>}
              <span className={b.lokasi === 'homecare' ? 'tempat homecare' : 'tempat'}>
                {b.lokasi === 'homecare' ? <Rumah /> : <Toko />}
                {b.lokasi === 'homecare' ? 'Homecare' : 'Outlet'}
                {admin && `, ${b.pengguna?.nama}`}
              </span>
            </>
          )}
        </span>
      </Link>
      <AksiCepat booking={b} sekarang={sekarang} />
    </li>
  )
}
