import { Link, useLocation, useNavigate } from 'react-router-dom'
import { PanahKiri } from './Ikon'

/** Kembali ke halaman asal. `ke` dipakai jika halaman ini dibuka langsung, misalnya dari tautan. */
export function Kembali({ ke }: { ke: string }) {
  const pindah = useNavigate()
  const adaRiwayat = useLocation().key !== 'default'

  return (
    <Link
      className="kembali"
      to={ke}
      onClick={(e) => {
        if (!adaRiwayat || e.ctrlKey || e.metaKey || e.shiftKey) return
        e.preventDefault()
        pindah(-1)
      }}
    >
      <PanahKiri />
      Kembali
    </Link>
  )
}
