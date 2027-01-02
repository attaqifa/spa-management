import { useCallback, useEffect, useState } from 'react'
import { jamSekarang, keMenit } from './util'

type Hasil<T> = PromiseLike<{ data: T | null; error: { message: string } | null }>

const HALAMAN = 1000

/** Mengambil semua baris. Supabase membatasi 1000 baris per permintaan. */
export async function ambilSemua<T>(halaman: (dari: number, sampai: number) => Hasil<unknown>) {
  const semua: T[] = []
  for (;;) {
    const { data, error } = await halaman(semua.length, semua.length + HALAMAN - 1)
    if (error) return { data: null, error }
    const baris = data as T[]
    semua.push(...baris)
    if (baris.length < HALAMAN) return { data: semua, error: null }
  }
}

// Data terakhir per kunci, agar kembali ke Jadwal atau pindah hari tidak mulai dari layar kosong.
const ingatan = new Map<string, unknown>()
export const lupakanData = () => ingatan.clear()
/** Menyimpan data yang sudah ada di tangan, supaya halaman berikutnya langsung berisi. */
export const titipData = (kunci: string, data: unknown) => void ingatan.set(kunci, data)

/**
 * Memuat data Supabase. `kunci` menentukan kapan dimuat ulang.
 * Dengan `ingat`, data terakhir untuk kunci itu langsung tampil sambil mengambil yang terbaru.
 */
export function useData<T>(ambil: () => Hasil<T>, kunci: string, ingat = false) {
  // Hasil dan kegagalan dicatat bersama kuncinya, supaya tidak terbaca sebagai milik kunci lain.
  const [hasil, setHasil] = useState<{ kunci: string; data: T | null } | null>(null)
  const [gagal, setGagal] = useState<string | null>(null)
  const [versi, setVersi] = useState(0)
  // Hanya untuk muat ulang. Pemuatan pertama terlihat dari `data` yang masih null.
  const [memuat, setMemuat] = useState(false)

  useEffect(() => {
    let batal = false
    const selesai = (error: unknown, data: T | null) => {
      if (batal) return
      setMemuat(false)
      setGagal(error ? kunci : null)
      if (error) return
      if (ingat) ingatan.set(kunci, data)
      setHasil({ kunci, data })
    }
    ambil().then(({ data, error }) => selesai(error, data), (sebab) => selesai(sebab ?? true, null))
    return () => {
      batal = true
    }
    // `ambil` sengaja tidak dipantau: fungsinya baru di setiap render.
  }, [kunci, versi])

  const muatUlang = useCallback(() => {
    setGagal(null)
    setMemuat(true)
    setVersi((v) => v + 1)
  }, [])
  return {
    data: ingat ? ((ingatan.get(kunci) as T | undefined) ?? null) : (hasil?.data ?? null),
    /** Data masih milik kunci sebelumnya, misalnya hasil pencarian sebelum huruf terakhir diketik. */
    basi: !ingat && hasil?.kunci !== kunci,
    /** Sudah dicocokkan dengan database, bukan hanya dari ingatan. */
    segar: hasil?.kunci === kunci,
    galat: gagal === kunci ? 'Gagal memuat data. Periksa koneksi lalu coba lagi.' : '',
    memuat,
    muatUlang,
  }
}

/** Menit sejak tengah malam (WIB), diperbarui selama halaman terbuka. */
export function useMenitIni() {
  const [menit, setMenit] = useState(() => keMenit(jamSekarang()))
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>
    // Tepat saat menitnya berganti, dan langsung saat layar HP dinyalakan lagi.
    const perbarui = () => {
      clearTimeout(id)
      setMenit(keMenit(jamSekarang()))
      id = setTimeout(perbarui, 60_000 - (Date.now() % 60_000))
    }
    perbarui()
    document.addEventListener('visibilitychange', perbarui)
    return () => {
      clearTimeout(id)
      document.removeEventListener('visibilitychange', perbarui)
    }
  }, [])
  return menit
}
