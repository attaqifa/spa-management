import { useData } from './data'
import { supabase } from './supabase'
import type { Jeda } from './util'

export const ambilJeda = () => supabase.from('pengaturan').select('persiapan_menit, perjalanan_menit').single<Jeda>()

/** Jeda antar booking yang diatur admin di halaman Layanan. */
export const useJeda = () => useData<Jeda>(ambilJeda, 'jeda', true)
