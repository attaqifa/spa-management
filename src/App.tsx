import { useEffect, useLayoutEffect, useRef, type ComponentType, type ReactNode, type RefObject } from 'react'
import { Link, NavLink, Navigate, Route, Routes, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom'
import kaki from './aset/kaki.svg'
import nama from './aset/nama.svg'
import { Akun } from './Akun'
import { useAuth, type Pengguna } from './auth'
import { BelumBeres } from './BelumBeres'
import { Bidan } from './Bidan'
import { FormBooking } from './FormBooking'
import { Gagal } from './Gagal'
import { Jadwal } from './Jadwal'
import { RincianBooking } from './RincianBooking'
import { Batang, Botol, Kalender, Lencana, Orang, Pensil } from './Ikon'
import { Jejak } from './Jejak'
import { Kabar, kabarkan } from './Kabar'
import { Layanan } from './Layanan'
import { Masuk } from './Masuk'
import { Nota } from './Nota'
import { Pelanggan } from './Pelanggan'
import { Pindah } from './pindah'
import { Rekap } from './Rekap'
import { supabase } from './supabase'

const halaman: { path: string; judul: string; hanyaAdmin: boolean; Ikon: ComponentType; isi: ReactNode }[] = [
  { path: '/', judul: 'Jadwal', hanyaAdmin: false, Ikon: Kalender, isi: <Jadwal /> },
  { path: '/pelanggan', judul: 'Pelanggan', hanyaAdmin: true, Ikon: Orang, isi: <Pelanggan /> },
  { path: '/layanan', judul: 'Layanan', hanyaAdmin: true, Ikon: Botol, isi: <Layanan /> },
  { path: '/bidan', judul: 'Bidan', hanyaAdmin: true, Ikon: Lencana, isi: <Bidan /> },
  { path: '/rekap', judul: 'Rekap', hanyaAdmin: true, Ikon: Batang, isi: <Rekap /> },
]

async function keluar() {
  const { error } = await supabase.auth.signOut()
  if (error) kabarkan('Belum bisa keluar. Periksa koneksi lalu coba lagi.')
}

/** Judul tab, supaya beberapa tab dan riwayat browser bisa dibedakan. */
function judulHalaman(pathname: string) {
  if (pathname === '/booking/baru') return 'Booking baru'
  if (/^\/booking\/[^/]+\/nota$/.test(pathname)) return 'Nota'
  if (pathname.startsWith('/booking/')) return pathname.endsWith('/ubah') ? 'Ubah booking' : 'Rincian booking'
  if (pathname === '/akun') return 'Pengaturan akun'
  if (pathname === '/belum-beres') return 'Belum beres'
  return halaman.find((h) => h.path !== '/' && pathname.startsWith(h.path))?.judul ?? 'Jadwal'
}

/** Penanda kuning meluncur dari menu sebelumnya ke menu yang baru dibuka. */
function useLuncuran(menu: RefObject<HTMLElement | null>, aktif: string) {
  const lalu = useRef<DOMRect>(null)
  useLayoutEffect(() => {
    const tujuan = menu.current?.querySelector('a.active')
    const kotak = tujuan?.getBoundingClientRect()
    const dari = lalu.current
    // Lebarnya nol selama menu disembunyikan.
    lalu.current = kotak?.width ? kotak : null
    if (!tujuan || !kotak || !dari || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const x = dari.x + dari.width / 2 - kotak.x - kotak.width / 2
    const y = dari.y - kotak.y
    if (x || y) tujuan.animate({ translate: [`${x}px ${y}px`, '0 0'] }, { duration: 280, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::before' })
  }, [menu, aktif])
}

function Rangka({ pengguna }: { pengguna: Pengguna }) {
  // Menu hanya memudahkan. Pembatasan sebenarnya ada di database (RLS).
  const boleh = halaman.filter((h) => !h.hanyaAdmin || pengguna.peran === 'admin')

  const pindah = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = `${judulHalaman(pathname)} · Bee Babyspa`
    return () => {
      document.title = 'Bee Babyspa'
    }
  }, [pathname])
  // Halaman ini dibuka dari Jadwal, jadi menunya tetap ditandai.
  const diJadwal = /^\/(booking|belum-beres)/.test(pathname)
  const menu = useRef<HTMLElement>(null)
  useLuncuran(menu, diJadwal ? '/' : pathname.split('/')[1])
  // Saat mengisi booking di HP, menu bawah disembunyikan agar tempatnya untuk isian.
  const mengisi = /^\/booking\/(baru|[^/]+\/ubah)$/.test(pathname)

  return (
    <div className={`rangka${boleh.length > 1 ? ' ada-menu' : ''}${mengisi ? ' mengisi' : ''}`}>
      <ScrollRestoration />
      <meta name="theme-color" content="#ffffff" />
      <header>
        <img src={kaki} alt="" width="27" height="28" />
        <img className="nama" src={nama} alt="Bee Babyspa" width="100" height="27" />
        <button className="tautan" popoverTarget="akun"><Orang /><span>{pengguna.nama}</span></button>
        <div id="akun" popover="auto">
          <p>
            <strong>{pengguna.nama}</strong>
            <br />
            Masuk sebagai {pengguna.peran}
          </p>
          <Link className="tombol-kedua" to="/akun" onClick={() => document.getElementById('akun')?.hidePopover()}><Pensil />Pengaturan akun</Link>
          <button className="kedua" onClick={keluar}>Keluar</button>
        </div>
      </header>
      <main>
        <Pindah value={pindah}>
          <Routes>
            {boleh.map((h) => (
              <Route key={h.path} path={h.path === '/' ? '/' : `${h.path}/*`} element={h.isi} />
            ))}
            <Route path="/akun" element={<Akun />} />
            <Route path="/belum-beres" element={<BelumBeres />} />
            <Route path="/booking/:id" element={<RincianBooking />} />
            <Route path="/booking/:id/nota" element={<Nota />} />
            {pengguna.peran === 'admin' && (
              <>
                <Route path="/booking/baru" element={<FormBooking />} />
                <Route path="/booking/:id/ubah" element={<FormBooking />} />
              </>
            )}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Pindah>
      </main>
      {boleh.length > 1 && (
        <nav aria-label="Menu utama" ref={menu}>
          {boleh.map((h) => (
            <NavLink
              key={h.path}
              to={h.path}
              end={h.path === '/'}
              className={({ isActive }) => (isActive || (diJadwal && h.path === '/') ? 'active' : undefined)}
            >
              <h.Ikon />
              {h.judul}
            </NavLink>
          ))}
        </nav>
      )}
      <Kabar />
    </div>
  )
}

export function App() {
  const auth = useAuth()

  if (auth.status === 'memuat') return <main className="tengah" role="status"><Jejak gerak="jalan" /><p>Memuat…</p></main>
  if (auth.status === 'keluar') return <Masuk />
  if (auth.status === 'gagal') {
    return (
      <main className="tengah">
        <Gagal pesan="Gagal memuat akun. Periksa koneksi lalu coba lagi." onUlang={auth.ulangi} />
        <button className="tautan" onClick={keluar}>Keluar</button>
        <Kabar />
      </main>
    )
  }
  if (auth.status === 'ditolak') {
    return (
      <main className="tengah">
        <p className="galat">{auth.pesan}</p>
        <p>Hubungi admin untuk mengaktifkannya lagi.</p>
        <button onClick={keluar}>Keluar</button>
        <Kabar />
      </main>
    )
  }
  return <Rangka pengguna={auth.pengguna} />
}
