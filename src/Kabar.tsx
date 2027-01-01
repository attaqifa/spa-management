import { useEffect, useState } from 'react'

let pasang: ((teks: string) => void) | null = null

/** Menampilkan pesan berhasil sebentar, tetap terlihat walau halamannya berpindah. */
export const kabarkan = (teks: string) => pasang?.(teks)

export function Kabar() {
  const [isi, setIsi] = useState({ teks: '', urutan: 0 })

  useEffect(() => {
    pasang = (teks) => setIsi((s) => ({ teks, urutan: s.urutan + 1 }))
    return () => {
      pasang = null
    }
  }, [])

  useEffect(() => {
    if (!isi.teks) return
    const id = setTimeout(() => setIsi((s) => ({ ...s, teks: '' })), 5000)
    return () => clearTimeout(id)
  }, [isi])

  return (
    <div className="kabar" role="status">
      {isi.teks && <p key={isi.urutan}>{isi.teks}</p>}
    </div>
  )
}
