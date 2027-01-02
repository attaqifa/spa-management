import { Jam, Pin } from './Ikon'
import { tulisLama, type Langkah } from './util'

/** Angkanya bergulir setiap menitnya berganti. */
const Hitungan = ({ menit }: { menit: number }) => <span className="hitungan">{tulisLama(menit)}</span>

/** Tanda kunjungan yang berlangsung atau ditunggu. Artinya selalu tertulis, jadi tetap jelas tanpa gerakan. */
export function CapKini({ langkah }: { langkah: Langkah }) {
  if (langkah.jenis === 'berlangsung') {
    return <span className="cap kini"><i className="denyar" aria-hidden="true" /><span>Sekarang, sisa <Hitungan key={langkah.sisa} menit={langkah.sisa} /></span></span>
  }
  return (
    <>
      <span className={langkah.segera ? 'cap kini segera' : 'cap kini'}><Jam /><span><Hitungan key={langkah.sisa} menit={langkah.sisa} /> lagi</span></span>
      {langkah.berangkat && <span className="cap berangkat"><Pin />{langkah.tunggu ? `Berangkat setelah ${langkah.tunggu}` : 'Waktunya berangkat'}</span>}
    </>
  )
}
