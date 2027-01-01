import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

type Tautan = { ke: string; judul: string }

let pasang: ((teks: string, tautan?: Tautan) => void) | null = null

/** Menampilkan pesan berhasil sebentar, tetap terlihat walau halamannya berpindah. */
export const kabarkan = (teks: string, tautan?: Tautan) => pasang?.(teks, tautan)

export function Kabar() {
  const [isi, setIsi] = useState<{ teks: string; tautan?: Tautan; urutan: number }>({ teks: '', urutan: 0 })

  useEffect(() => {
    pasang = (teks, tautan) => setIsi((s) => ({ teks, tautan, urutan: s.urutan + 1 }))
    return () => {
      pasang = null
    }
  }, [])

  useEffect(() => {
    if (!isi.teks) return
    const id = setTimeout(() => setIsi((s) => ({ ...s, teks: '' })), isi.tautan ? 10000 : 5000)
    return () => clearTimeout(id)
  }, [isi])

  return (
    <div className="kabar" role="status">
      {isi.teks && <p key={isi.urutan}>{isi.teks}{isi.tautan && <> <Link to={isi.tautan.ke} onClick={() => setIsi((s) => ({ ...s, teks: '' }))}>{isi.tautan.judul}</Link></>}</p>}
    </div>
  )
}
