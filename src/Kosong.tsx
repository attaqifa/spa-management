import type { ReactNode } from 'react'

/** Keadaan kosong: apa yang belum ada, gunanya, dan langkah berikutnya. */
export function Kosong({ hias, judul, children }: { hias?: ReactNode; judul: string; children?: ReactNode }) {
  return (
    <div className="kosong">
      {hias}
      <strong>{judul}</strong>
      {children}
    </div>
  )
}
