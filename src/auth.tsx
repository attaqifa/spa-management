import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { lupakanData } from './data'
import { supabase } from './supabase'

export type Pengguna = {
  id: string
  nama: string
  peran: 'admin' | 'bidan'
  aktif: boolean
}

type Keadaan =
  | { status: 'memuat' }
  | { status: 'keluar' }
  | { status: 'ditolak'; pesan: string }
  | { status: 'gagal'; ulangi: () => void }
  | { status: 'masuk'; pengguna: Pengguna; gantiNama: (nama: string) => void }

const Konteks = createContext<Keadaan>({ status: 'memuat' })

export function PenyediaAuth({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [keadaan, setKeadaan] = useState<Keadaan>({ status: 'memuat' })
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (userId === undefined) return
    lupakanData()
    if (userId === null) {
      setKeadaan({ status: 'keluar' })
      return
    }

    let batal = false
    setKeadaan({ status: 'memuat' })
    supabase
      .from('pengguna')
      .select('id, nama, peran, aktif')
      .eq('id', userId)
      .maybeSingle<Pengguna>()
      .then(({ data, error }) => {
        if (batal) return
        if (error) {
          const ulangi = () => {
            setKeadaan({ status: 'memuat' })
            setVersi((v) => v + 1)
          }
          setKeadaan({ status: 'gagal', ulangi })
          return
        }
        if (!data || !data.aktif) setKeadaan({ status: 'ditolak', pesan: 'Akun ini tidak aktif.' })
        else {
          // Tanpa memuat ulang akun, supaya halaman yang terbuka tidak hilang.
          const gantiNama = (nama: string) => {
            lupakanData()
            setKeadaan({ status: 'masuk', pengguna: { ...data, nama }, gantiNama })
          }
          setKeadaan({ status: 'masuk', pengguna: data, gantiNama })
        }
      })
    return () => {
      batal = true
    }
  }, [userId, versi])

  return <Konteks.Provider value={keadaan}>{children}</Konteks.Provider>
}

export const useAuth = () => useContext(Konteks)
