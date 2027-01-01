import { Kalender } from './Ikon'

/** Tulisan tanggal yang membuka kalender bawaan saat diketuk. */
export function PilihTanggal({ label, teks, nilai, onUbah }: { label: string; teks: string; nilai: string; onUbah: (tanggal: string) => void }) {
  return (
    <div className="tanggal">
      <span aria-hidden="true">{teks}</span>
      <Kalender />
      {/* Isian asli menutupi tulisannya, jadi ketukan di mana pun membuka kalender. */}
      <input
        type="date"
        aria-label={label}
        value={nilai}
        onClick={(e) => e.currentTarget.showPicker?.()}
        onChange={(e) => e.target.value && onUbah(e.target.value)}
      />
    </div>
  )
}
