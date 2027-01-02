import { useEffect, useState } from 'react'
import { tautanNota, type Booking } from './booking'
import { gambarNota } from './gambarNota'
import { Chat, Unduh } from './Ikon'
import { nomorNota } from './util'

/**
 * Tautan WA bisa menuju nomor pelanggan tetapi tidak bisa membawa gambar.
 * Jadi gambarnya disalin dulu, lalu chatnya dibuka, dan admin menempelkannya.
 */
export function KirimNota({ booking: b, kepala }: { booking: Booking; kepala: string }) {
  // Disiapkan sejak halaman dibuka: browser hanya mengizinkan salin dan buka tab sesaat setelah tombol ditekan.
  const [berkas, setBerkas] = useState<File | null>(null)
  const [galat, setGalat] = useState('')

  useEffect(() => {
    let batal = false
    setBerkas(null)
    gambarNota(b, kepala).then(
      (isi) => !batal && setBerkas(new File([isi], `nota-${nomorNota(b.nomor)}.png`, { type: 'image/png' })),
      () => !batal && setGalat('Gambar nota gagal dibuat. Muat ulang halaman ini.'),
    )
    return () => {
      batal = true
    }
  }, [b, kepala])

  const bisaBagikan = berkas && navigator.canShare?.({ files: [berkas] })

  async function kirim() {
    setGalat('')
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': berkas! })])
    } catch {
      setGalat(`Gambar tidak bisa disalin di perangkat ini. Pakai ${bisaBagikan ? 'Bagikan' : 'Unduh'} gambar.`)
      return
    }
    const tab = window.open(tautanNota(b), '_blank')
    if (tab) tab.opener = null
    else location.href = tautanNota(b)
  }

  async function bagikan() {
    setGalat('')
    try {
      await navigator.share({ files: [berkas!] })
    } catch (e) {
      // Menutup menu bagikan bukan kegagalan.
      if ((e as Error).name !== 'AbortError') setGalat('Gambar tidak bisa dibagikan. Coba lagi.')
    }
  }

  function unduh() {
    const url = URL.createObjectURL(berkas!)
    const tautan = document.createElement('a')
    tautan.href = url
    tautan.download = berkas!.name
    tautan.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="kirim-nota">
      <div className="tombol">
        <button className="tombol-kedua" disabled={!berkas} onClick={kirim}><Chat />Kirim gambar lewat WA</button>
        <button className="tombol-kedua" disabled={!berkas} onClick={bisaBagikan ? bagikan : unduh}><Unduh />{bisaBagikan ? 'Bagikan gambar' : 'Unduh gambar'}</button>
      </div>
      <p>Gambarnya disalin otomatis, lalu chat pelanggan terbuka. Tempel di kolom pesan dan kirim. Jika tidak bisa ditempel, pakai {bisaBagikan ? 'Bagikan' : 'Unduh'} gambar.</p>
      {galat && <p className="galat" role="alert">{galat}</p>}
    </div>
  )
}
