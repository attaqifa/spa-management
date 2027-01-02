import { useState, type CSSProperties } from 'react'
import { Pin } from './Ikon'
import { tulisLama, type Langkah } from './util'

/**
 * Tanda kunjungan yang berlangsung atau ditunggu. Geraknya menunjukkan bahwa hitungannya berjalan,
 * dan artinya selalu tertulis, jadi tetap jelas tanpa gerakan.
 */
export function CapKini({ langkah }: { langkah: Langkah }) {
  // Jarumnya dimulai dari detik sebenarnya, jadi kembali ke atas saat menitnya berganti.
  const [detik] = useState(() => new Date().getSeconds())
  if (langkah.jenis === 'berlangsung') {
    return <span className="cap kini"><i className="denyar" aria-hidden="true" />Sekarang, sisa {tulisLama(langkah.sisa)}</span>
  }
  return (
    <>
      <span className={langkah.segera ? 'cap kini segera' : 'cap kini'}>
        <i className="cincin" aria-hidden="true" style={{ '--sisa': Math.min(langkah.sisa / 60, 1), '--detik': `-${detik}s` } as CSSProperties} />
        {tulisLama(langkah.sisa)} lagi
      </span>
      {langkah.berangkat && <span className="cap berangkat"><Pin />Waktunya berangkat</span>}
    </>
  )
}

/** Garis kemajuan kunjungan yang berlangsung. Sisa waktunya tertulis di `CapKini`. */
export const Laju = ({ langkah }: { langkah?: Langkah | null }) =>
  langkah?.jenis === 'berlangsung' ? <i className="laju" aria-hidden="true" style={{ '--bagian': langkah.bagian } as CSSProperties} /> : null
