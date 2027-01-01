/** Pesan gagal memuat, dengan tombol untuk mencoba lagi. */
export function Gagal({ pesan, onUlang }: { pesan: string; onUlang: () => void }) {
  return (
    <div className="gagal" role="alert">
      <p className="galat">{pesan}</p>
      <button className="kedua" onClick={onUlang}>Coba lagi</button>
    </div>
  )
}
