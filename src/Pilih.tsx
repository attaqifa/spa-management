import { useId, type ReactNode } from 'react'

type Opsi<T> = { nilai: T; judul: string; ket?: string; ikon?: ReactNode; tanda?: boolean; mepet?: boolean; rentang?: boolean }
type Prop<T> = {
  label: string
  opsi: Opsi<T>[]
  nilai: T | ''
  onUbah: (nilai: T) => void
  disabled?: boolean
  /** Dimatikan jika pilihannya sedang tidak ditampilkan. */
  wajib?: boolean
  /** `jam` untuk kotak kecil berjajar. */
  bentuk?: 'jam'
}

// Di atas jumlah ini, daftar turun lebih cepat dipindai daripada deretan tombol.
const BATAS = 4

/** Satu pilihan dari beberapa: tombol jika sedikit, daftar turun jika banyak. */
export function Pilih<T extends string>({ label, opsi, nilai, onUbah, disabled, bentuk, wajib = true }: Prop<T>) {
  const nama = useId()

  if (!bentuk && opsi.length > BATAS) {
    return (
      <label>
        {label}
        <select required value={nilai} disabled={disabled} onChange={(e) => onUbah(e.target.value as T)}>
          <option value="" disabled>Pilih {label.toLowerCase()}</option>
          {opsi.map((o) => (
            <option key={o.nilai} value={o.nilai}>{o.ket ? `${o.judul} · ${o.ket}` : o.judul}</option>
          ))}
        </select>
      </label>
    )
  }

  return (
    <fieldset className={bentuk === 'jam' ? `pilih jam-pilih${opsi.some((o) => o.ket !== undefined) ? ' berket' : ''}` : 'pilih'}>
      <legend>{label}</legend>
      {opsi.map((o) => (
        <label key={o.nilai} className={o.tanda ? 'terisi' : o.rentang ? 'rentang' : o.mepet ? 'mepet' : undefined}>
          <input type="radio" required={wajib} name={nama} value={o.nilai} checked={nilai === o.nilai} disabled={disabled} onChange={() => onUbah(o.nilai)} />
          <span className={o.ikon ? 'berikon' : undefined}>{o.ikon}{o.judul}</span>
          {o.ket && <small>{o.ket}</small>}
          {(o.tanda || o.mepet) && !o.ket && <span className="tersembunyi">, {o.tanda ? 'bentrok' : 'mepet'}</span>}
        </label>
      ))}
    </fieldset>
  )
}
