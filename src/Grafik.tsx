import type { KeyboardEvent, PointerEvent } from 'react'
import { rupiah, rupiahRingkas, skalaAtas } from './util'

export type Kolom = { tanggal: string; nilai: number; label: string; /** Dibacakan pembaca layar. */ nama: string }
type Prop = {
  judul: string
  kolom: Kolom[]
  terpilih: string | null
  onPilih: (tanggal: string) => void
  /** Banyak kolom tipis: pakai sumbu angka, dan kolom terpilih mengikuti jari atau kursor. */
  rapat?: boolean
}

/** Grafik batang per hari. Tiap kolom bisa diketuk setinggi grafiknya, bukan hanya batangnya. */
export function Grafik({ judul, kolom, terpilih, onPilih, rapat = false }: Prop) {
  const atas = skalaAtas(Math.max(...kolom.map((k) => k.nilai)))
  const fokus = terpilih ?? kolom[0].tanggal

  function geser(e: PointerEvent<HTMLDivElement>) {
    const { left, width } = e.currentTarget.getBoundingClientRect()
    const k = kolom[Math.floor(((e.clientX - left) / width) * kolom.length)]
    if (k && k.tanggal !== terpilih) onPilih(k.tanggal)
  }

  function tombol(e: KeyboardEvent<HTMLDivElement>) {
    const arah = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const i = kolom.findIndex((k) => k.tanggal === fokus) + arah
    if (!arah || !kolom[i]) return
    e.preventDefault()
    onPilih(kolom[i].tanggal)
    ;(e.currentTarget.children[i] as HTMLElement).focus()
  }

  return (
    <div className={rapat ? 'grafik rapat' : 'grafik'}>
      {rapat && (
        <div className="sumbu" aria-hidden="true">
          {[atas, atas / 2, 0].map((n) => <span key={n}>{rupiahRingkas(n)}</span>)}
        </div>
      )}
      <div
        className="kolom"
        role="group"
        aria-label={judul}
        onKeyDown={tombol}
        onPointerMove={rapat ? geser : undefined}
      >
        {kolom.map((k) => (
          <button
            key={k.tanggal}
            type="button"
            aria-pressed={k.tanggal === terpilih}
            aria-label={`${k.nama}, ${rupiah(k.nilai)}`}
            tabIndex={k.tanggal === fokus ? 0 : -1}
            onClick={() => onPilih(k.tanggal)}
          >
            <span className="bidang">
              {!rapat && <small>{rupiahRingkas(k.nilai)}</small>}
              <i style={{ height: `${(k.nilai / atas) * 100}%` }} />
            </span>
            <span className="nama">{k.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
