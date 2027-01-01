import { supabase } from './supabase'
import type { Metode } from './util'

// Bidan dan admin sama-sama lewat fungsi database, yang memeriksa hak dan status.
export const tandaiStatus = (id: string, p_status: 'selesai' | 'batal') => supabase.rpc('tandai_status', { p_booking: id, p_status })
export const catatBayar = (id: string, p_metode: Metode) => supabase.rpc('catat_pembayaran', { p_booking: id, p_metode })
export const catatPengingat = (id: string) => supabase.rpc('catat_pengingat', { p_booking: id })
export const urungkanSelesai = (id: string) => supabase.rpc('urungkan_selesai', { p_booking: id })

export function pesanGalat({ code }: { code?: string }) {
  // 42501 dari fungsi database, PGRST116 dari `single`: barisnya sudah tidak cocok.
  return code === '42501' || code === 'PGRST116'
    ? 'Tidak disimpan karena booking ini sudah berubah. Periksa status terbarunya.'
    : 'Belum tentu tersimpan. Periksa koneksi dan status booking sebelum mencoba lagi.'
}
