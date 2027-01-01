import { useData } from './data'
import { supabase } from './supabase'

export type AturanBayar = { qris: string; bank: string; no_rekening: string; nama_rekening: string; kepala_nota: string }

/** QRIS, rekening, dan kepala nota yang diatur admin di halaman Layanan. */
export const useAturanBayar = () =>
  useData<AturanBayar>(
    () => supabase.from('pengaturan').select('qris, bank, no_rekening, nama_rekening, kepala_nota').single<AturanBayar>(),
    'aturan-bayar',
    true,
  )
