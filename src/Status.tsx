import type { ReactNode } from 'react'
import type { Booking } from './booking'
import { Centang, Jam, Seru, Silang, Uang } from './Ikon'
import { CapKini } from './Kini'
import type { Langkah } from './util'

/** Status kunjungan dan pembayaran: ikon dan warna untuk dipindai, tulisan untuk kepastian. Yang paling menonjol adalah yang perlu ditindaklanjuti. */
export function Status({ booking: b, langkah, terlewat, children }: { booking: Booking; langkah?: Langkah | null; terlewat?: boolean; children?: ReactNode }) {
  const lunas = b.status_bayar === 'lunas'
  return (
    <span className="status">
      {children}
      {b.status === 'dipesan' && (langkah ? <CapKini langkah={langkah} /> : <span className={terlewat ? 'cap terlewat' : 'cap biasa'}><Jam />{terlewat ? 'Belum ditandai selesai' : 'Dipesan'}</span>)}
      {b.status === 'dipesan' && lunas && <span className="cap beres"><Uang />Lunas</span>}
      {b.status === 'selesai' && lunas && <span className="cap beres"><Centang />Selesai, lunas</span>}
      {b.status === 'selesai' && !lunas && <span className="cap tagih"><Uang />Selesai, belum dibayar</span>}
      {b.status === 'batal' && <span className="cap"><Silang />Batal</span>}
      {b.status === 'batal' && lunas && <span className="cap tagih"><Seru />Masih tercatat lunas</span>}
    </span>
  )
}
