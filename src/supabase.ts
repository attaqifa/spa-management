import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY belum diisi (lihat .env.example)')
}

// Penanda ini ikut hilang bersama tabnya, tetapi bertahan saat halaman dimuat ulang.
const SEMENTARA = 'login-sementara'

/** Dipanggil sebelum masuk. Tanpa disimpan, login berakhir saat tab ditutup. */
export function aturSimpanLogin(simpan: boolean) {
  if (simpan) sessionStorage.removeItem(SEMENTARA)
  else sessionStorage.setItem(SEMENTARA, '1')
}

const penyimpanan = {
  getItem: (kunci: string) => sessionStorage.getItem(kunci) ?? localStorage.getItem(kunci),
  setItem(kunci: string, nilai: string) {
    const [dipakai, lain] = sessionStorage.getItem(SEMENTARA) ? [sessionStorage, localStorage] : [localStorage, sessionStorage]
    lain.removeItem(kunci)
    dipakai.setItem(kunci, nilai)
  },
  removeItem(kunci: string) {
    sessionStorage.removeItem(kunci)
    localStorage.removeItem(kunci)
  },
}

export const supabase = createClient(url, key, { auth: { storage: penyimpanan } })
