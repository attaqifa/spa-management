import { useLayoutEffect, useRef, type InputHTMLAttributes } from 'react'

type Prop = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'type'> & {
  value: string
  onUbah: (angka: string) => void
  /** Tampilkan titik ribuan: 100000 menjadi 100.000. Nilainya tetap angka saja. */
  uang?: boolean
}

// Sengaja bukan type="number": menggulir atau menekan panah di atas isian itu
// mengubah nilainya tanpa disadari, padahal isinya uang.
export function InputAngka({ onUbah, value, uang, ...prop }: Prop) {
  const isian = useRef<HTMLInputElement>(null)
  // Jumlah angka di kanan kursor, agar kursor tidak meloncat saat titik ditambahkan.
  const kanan = useRef<number | null>(null)
  const tampil = uang ? value.replace(/\B(?=(\d{3})+$)/g, '.') : value

  useLayoutEffect(() => {
    if (kanan.current === null || !isian.current) return
    let posisi = tampil.length
    for (let sisa = kanan.current; sisa > 0 && posisi > 0; posisi--) if (/\d/.test(tampil[posisi - 1])) sisa--
    // Di kiri titik, supaya tombol hapus mengenai angka.
    if (tampil[posisi - 1] === '.') posisi--
    isian.current.setSelectionRange(posisi, posisi)
    kanan.current = null
  })

  return (
    <input
      // Sampai 999.999.999. Di atas itu kolom uang di database tidak muat.
      maxLength={uang ? 11 : 4}
      {...prop}
      ref={isian}
      type="text"
      inputMode="numeric"
      value={tampil}
      onChange={(e) => {
        const teks = e.target.value
        const posisi = e.target.selectionStart ?? teks.length
        const akhir = teks.slice(posisi).replace(/\D/g, '')
        let awal = teks.slice(0, posisi).replace(/\D/g, '')
        // Yang terhapus hanya titik ribuan: hapus angka di kirinya, sesuai maksud tombolnya.
        if ((e.nativeEvent as InputEvent).inputType === 'deleteContentBackward' && awal + akhir === value) awal = awal.slice(0, -1)
        kanan.current = akhir.length
        onUbah(uang ? (awal + akhir).replace(/^0+(?=\d)/, '') : awal + akhir)
      }}
    />
  )
}
