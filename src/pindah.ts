import { createContext, useContext } from 'react'
import type { MouseEvent } from 'react'
import type { NavigateFunction } from 'react-router-dom'

/**
 * Navigasi dari luar <Routes>. Di dalam <Routes>, React Router membuang opsi
 * viewTransition tanpa peringatan, jadi perpindahannya tidak beranimasi.
 */
export const Pindah = createContext<NavigateFunction | null>(null)

/** Untuk onClick sebuah Link: membuka tujuannya dengan transisi halaman. */
export function useBukaHalus(tujuan: string) {
  const pindah = useContext(Pindah)
  return (e: MouseEvent) => {
    // Ctrl+klik dan sejenisnya tetap membuka tab baru.
    if (!pindah || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    pindah(tujuan, { viewTransition: true })
  }
}
