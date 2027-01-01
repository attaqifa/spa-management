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
  | { status: 'masuk'; pengguna: Pengguna }

const Konteks = createContext<Keadaan>({ status: 'memuat' })

export function PenyediaAuth({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [keadaan, setKeadaan] = useState<Keadaan>({ status: 'memuat' })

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
        if (error) setKeadaan({ status: 'ditolak', pesan: 'Gagal memuat akun. Coba muat ulang.' })
        else if (!data || !data.aktif) setKeadaan({ status: 'ditolak', pesan: 'Akun ini tidak aktif.' })
        else setKeadaan({ status: 'masuk', pengguna: data })
      })
    return () => {
      batal = true
    }
  }, [userId])

  return <Konteks.Provider value={keadaan}>{children}</Konteks.Provider>
}

export const useAuth = () => useContext(Konteks)
