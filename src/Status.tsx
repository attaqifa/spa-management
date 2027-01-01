import type { ReactNode } from 'react'
import type { Booking } from './booking'
import { Centang, Jam, Seru, Silang, Uang } from './Ikon'

/** Status kunjungan dan pembayaran: ikon dan warna untuk dipindai, tulisan untuk kepastian. Yang paling menonjol adalah yang perlu ditindaklanjuti. */
export function Status({ booking: b, kini, children }: { booking: Booking; kini?: string | null; children?: ReactNode }) {
  const lunas = b.status_bayar === 'lunas'
  return (
    <span className="status">
      {children}
      {b.status === 'dipesan' && <span className={kini ? 'cap kini' : 'cap biasa'}><Jam />{kini ?? 'Dipesan'}</span>}
      {b.status === 'dipesan' && lunas && <span className="cap beres"><Uang />Lunas</span>}
      {b.status === 'selesai' && lunas && <span className="cap beres"><Centang />Selesai, lunas</span>}
      {b.status === 'selesai' && !lunas && <span className="cap tagih"><Uang />Selesai, belum dibayar</span>}
      {b.status === 'batal' && <span className="cap"><Silang />Batal</span>}
      {b.status === 'batal' && lunas && <span className="cap tagih"><Seru />Masih tercatat lunas</span>}
    </span>
  )
}
