import { useState, type FormEvent } from 'react'
import logo from './aset/logo.svg'
import { aturSimpanLogin, supabase } from './supabase'

export function Masuk() {
  const [email, setEmail] = useState('')
  const [sandi, setSandi] = useState('')
  const [lihat, setLihat] = useState(false)
  const [simpan, setSimpan] = useState(true)
  const [pesan, setPesan] = useState('')
  const [proses, setProses] = useState(false)

  async function kirim(e: FormEvent) {
    e.preventDefault()
    setProses(true)
    setPesan('')
    aturSimpanLogin(simpan)
    const { error } = await supabase.auth.signInWithPassword({ email, password: sandi })
    if (error) {
      setPesan(
        error.code === 'invalid_credentials'
          ? 'Email atau password salah.'
          : error.status === 429
            ? 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
            : 'Tidak bisa masuk. Periksa koneksi lalu coba lagi.',
      )
    }
    setProses(false)
  }

  return (
    <main className="masuk">
      <meta name="theme-color" content="#ffc94d" />
      <div className="merek"><img src={logo} alt="Bee Babyspa" width="590" height="625" /></div>
      <form onSubmit={kirim}>
        <h1>Masuk</h1>
        <label>
          Email
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <div className="sandi">
          <label htmlFor="sandi">Password</label>
          <input id="sandi" type={lihat ? 'text' : 'password'} autoCapitalize="none" autoComplete="current-password" required value={sandi} onChange={(e) => setSandi(e.target.value)} />
          <button type="button" className="tautan" aria-label={lihat ? 'Sembunyikan password' : 'Lihat password'} onClick={() => setLihat(!lihat)}>{lihat ? 'Sembunyikan' : 'Lihat'}</button>
        </div>
        <label className="centang">
          <input type="checkbox" checked={simpan} onChange={(e) => setSimpan(e.target.checked)} />
          Simpan login di perangkat ini
        </label>
        {!simpan && <p className="catatan">Anda perlu masuk lagi setelah tab ini ditutup.</p>}
        {pesan && <p className="galat" role="alert">{pesan}</p>}
        <button type="submit" disabled={proses}>{proses ? 'Memproses…' : 'Masuk'}</button>
      </form>
    </main>
  )
}
