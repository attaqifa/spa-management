import type { ReactNode } from 'react'

// Ikon hanya petunjuk sekilas: artinya selalu tertulis juga di sebelahnya.
const gambar = (isi: ReactNode) => () => (
  <svg className="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {isi}
  </svg>
)

export const PanahKiri = gambar(<path d="m14.5 5.5-6.5 6.5 6.5 6.5" />)
export const PanahKanan = gambar(<path d="m9.5 5.5 6.5 6.5-6.5 6.5" />)
export const PanahAtas = gambar(<path d="M12 19V5M6 11l6-6 6 6" />)
export const PanahBawah = gambar(<path d="M12 5v14M6 13l6 6 6-6" />)
export const Tambah = gambar(<path d="M12 5v14M5 12h14" />)
export const Centang = gambar(<path d="m5 12.5 4.5 4.5L19 7.5" />)
export const Kalender = gambar(<><rect x="4" y="5.5" width="16" height="14.5" rx="3.5" /><path d="M8.5 3.5v4M15.5 3.5v4M4 11h16" /></>)
export const Orang = gambar(<><circle cx="12" cy="8" r="4" /><path d="M4.5 20c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6" /></>)
export const Botol = gambar(<><path d="M9.5 3.500h5M12 3.500V8" /><path d="M8 12a4 4 0 0 1 8 0v6a2.5 2.5 0 0 1-2.5 2.500h-3A2.5 2.5 0 0 1 8 18z" /><path d="M8 14.500h8" /></>)
export const Lencana = gambar(<><rect x="5" y="4" width="14" height="16.5" rx="3.5" /><circle cx="12" cy="10.5" r="2.2" /><path d="M8.5 16.500c.6-1.7 1.9-2.5 3.5-2.500s2.9.8 3.5 2.5" /></>)
export const Batang = gambar(<path d="M5.5 20v-6M12 20V5M18.5 20V10" />)
export const Chat = gambar(<path d="M4 20l1.3-4A8 8 0 1 1 8.5 19z" />)
export const Jam = gambar(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>)
export const Terbit = gambar(<path d="M3.500 18.500h17M7 18.500a5 5 0 0 1 10 0M12 9.500v-5M9.500 6.500 12 4l2.500 2.500M5 11.500l1.500 1.500M19 11.500 17.500 13" />)
export const Matahari = gambar(<><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400" /></>)
export const Terbenam = gambar(<path d="M3.500 18.500h17M7 18.500a5 5 0 0 1 10 0M12 4v5.500M9.500 7 12 9.500 14.500 7M5 11.500l1.500 1.500M19 11.500 17.500 13" />)
export const Silang = gambar(<path d="m6.5 6.5 11 11M17.500 6.500l-11 11" />)
export const Seru = gambar(<path d="M12 4 3 19.500h18zM12 10v4M12 16.800v.1" />)
export const Uang = gambar(<><rect x="3" y="6" width="18" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.5" /></>)
export const Rumah = gambar(<path d="M4 11.500 12 4.500l8 7M6 10v9.500h12V10M10 19.500v-5h4v5" />)
export const Toko = gambar(<path d="M5 11v8.500h14V11M4 9.500 5.500 4.500h13L20 9.500a2.700 2.700 0 0 1-5.300 0 2.700 2.700 0 0 1-5.400 0 2.700 2.700 0 0 1-5.300 0M10 19.500v-4.500h4v4.500" />)
export const Pensil = gambar(<path d="m5 19 1-4L16 5l3 3L9 18zM14 7l3 3" />)
export const Unduh = gambar(<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14" />)
export const Cetak = gambar(<><path d="M7 9V4h10v5M7 17H4.500V9h15v8H17" /><path d="M7 14h10v6H7z" /></>)
export const Pin = gambar(<><path d="M12 21c4.5-4.3 7-7.7 7-11a7 7 0 1 0-14 0c0 3.3 2.5 6.7 7 11z" /><circle cx="12" cy="10" r="2.5" /></>)
