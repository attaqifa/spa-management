import { FunctionsHttpError } from '@supabase/supabase-js'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './auth'
import { useData } from './data'
import { Gagal } from './Gagal'
import { kabarkan } from './Kabar'
import { Kembali } from './Kembali'
import { Memuat } from './Memuat'
import { supabase } from './supabase'

type DataAkun = { nama: string; email: string }

/** Pengaturan akun sendiri, dibuka dari nama di kanan atas. */
export function Akun() {
  const auth = useAuth()
  const pindah = useNavigate()
  if (auth.status !== 'masuk') return null

  return (
    <>
      <div className="pita">
        <Kembali ke="/" />
        <h1>Pengaturan akun</h1>
      </div>
      <FormAkun
        id={auth.pengguna.id}
        sendiri
        onSelesai={(nama) => {
          auth.gantiNama(nama)
          pindah('/')
        }}
        onBatal={() => pindah('/')}
      />
    </>
  )
}

type Prop = {
  id: string
  /** Akun yang sedang dipakai masuk. Email dan password baru perlu password sekarang. */
  sendiri?: boolean
  onSelesai: (nama: string) => void
  onBatal: () => void
}

/** Email tidak ada di tabel pengguna, jadi dibaca lewat fungsi server. */
export function FormAkun(prop: Prop) {
  const { data, galat, muatUlang } = useData<DataAkun>(() => supabase.functions.invoke('ubah-akun', { body: { id: prop.id } }), prop.id)
  if (galat) return <Gagal pesan={galat} onUlang={muatUlang} />
  if (!data) return <Memuat baris={2} />
  return <Isian {...prop} awal={data} />
}

function Isian({ id, sendiri = false, awal, onSelesai, onBatal }: Prop & { awal: DataAkun }) {
  const [nama, setNama] = useState(awal.nama)
  const [email, setEmail] = useState(awal.email)
  const [sandi, setSandi] = useState('')
  const [sandiLama, setSandiLama] = useState('')
  const [lihat, setLihat] = useState(!sendiri)
  const [pesan, setPesan] = useState('')
  const [proses, setProses] = useState(false)
  const gantiEmail = email.trim().toLowerCase() !== awal.email
  const perluSandiLama = sendiri && (gantiEmail || sandi !== '')
  const jenis = lihat ? 'text' : 'password'

  async function simpan(e: FormEvent) {
    e.preventDefault()
    setProses(true)
    setPesan('')
    const { data, error } = await supabase.functions.invoke<DataAkun>('ubah-akun', {
      body: { id, nama, email, password: sandi || undefined, password_lama: perluSandiLama ? sandiLama : undefined },
    })
    if (error || !data) {
      const isi = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null
      setPesan(isi?.pesan ?? 'Belum tentu tersimpan. Periksa koneksi lalu coba lagi.')
      setProses(false)
      return
    }
    // Password baru mengakhiri semua sesi akun itu, termasuk yang ini, jadi langsung masuk lagi.
    if (sendiri && sandi) {
      const masuk = await supabase.auth.signInWithPassword({ email: data.email, password: sandi })
      if (masuk.error) {
        setPesan('Password sudah diganti. Keluar, lalu masuk lagi dengan password baru.')
        setProses(false)
        return
      }
    }
    setProses(false)
    kabarkan(sandi ? 'Akun tersimpan, password sudah diganti.' : 'Akun tersimpan.')
    onSelesai(data.nama)
  }

  return (
    <form className="kartu" onSubmit={simpan}>
      <label>
        Nama
        <input required pattern=".*\S.*" autoComplete="off" value={nama} onChange={(e) => setNama(e.target.value)} />
      </label>
      <label>
        Email untuk masuk
        <input type="email" required autoComplete={sendiri ? 'username' : 'off'} value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      {gantiEmail && <p className="catatan">Periksa ejaannya. Email ini langsung dipakai untuk masuk, tanpa email konfirmasi.</p>}
      <label>
        Password baru (kosongkan jika tidak diganti)
        <input type={jenis} minLength={8} autoCapitalize="none" spellCheck={false} autoComplete={sendiri ? 'new-password' : 'off'} value={sandi} onChange={(e) => setSandi(e.target.value)} />
      </label>
      {sandi && <p className="catatan">Minimal 8 karakter. {sendiri ? 'Perangkat lain yang memakai akun ini harus masuk lagi.' : 'Sampaikan ke bidan, karena ia harus masuk lagi dengan password ini.'}</p>}
      {perluSandiLama && (
        <label>
          Password sekarang
          <input type={jenis} required autoCapitalize="none" spellCheck={false} autoComplete="current-password" value={sandiLama} onChange={(e) => setSandiLama(e.target.value)} />
        </label>
      )}
      {sendiri && perluSandiLama && (
        <label className="centang">
          <input type="checkbox" checked={lihat} onChange={(e) => setLihat(e.target.checked)} />
          Tampilkan password
        </label>
      )}
      {pesan && <p className="galat" role="alert">{pesan}</p>}
      <div className="tombol">
        <button type="submit" disabled={proses}>{proses ? 'Menyimpan…' : 'Simpan'}</button>
        <button type="button" className="tautan" onClick={onBatal}>Batal</button>
      </div>
    </form>
  )
}
