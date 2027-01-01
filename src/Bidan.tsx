import { FunctionsHttpError } from '@supabase/supabase-js'
import { useState, type FormEvent } from 'react'
import { FormAkun } from './Akun'
import { useData } from './data'
import { Gagal } from './Gagal'
import { Memuat } from './Memuat'
import { Pensil, Tambah } from './Ikon'
import { kabarkan } from './Kabar'
import { supabase } from './supabase'

type Baris = { id: string; nama: string; aktif: boolean }

export function Bidan() {
  const { data, galat, memuat, muatUlang } = useData<Baris[]>(
    () => supabase.from('pengguna').select('id, nama, aktif').eq('peran', 'bidan').order('nama'),
    'pengguna',
  )
  const [tambah, setTambah] = useState(false)
  const [diubah, setDiubah] = useState<string | null>(null)
  const [pesan, setPesan] = useState('')
  const [proses, setProses] = useState(false)
  // Sakelar langsung mengikuti ketukan, lalu mengikuti data lagi setelah tersimpan atau gagal.
  const [tujuan, setTujuan] = useState<{ id: string; nyala: boolean } | null>(null)
  const sibuk = proses || memuat
  const nyala = (id: string, semula: boolean) => (sibuk && tujuan?.id === id ? tujuan.nyala : semula)

  async function ubah(id: string, aktif: boolean) {
    // Tidak memakai `disabled`, supaya fokus keyboard tidak lepas dari sakelar.
    if (sibuk) return
    setTujuan({ id, nyala: aktif })
    setProses(true)
    const { error } = await supabase.from('pengguna').update({ aktif }).eq('id', id)
    setProses(false)
    setPesan(error ? 'Gagal menyimpan. Periksa koneksi lalu coba lagi.' : '')
    if (error) setTujuan(null)
    else kabarkan('Perubahan tersimpan.')
    muatUlang()
  }

  return (
    <>
      <div className="pita">
        <div className="kepala">
          <h1>Bidan</h1>
          {!tambah && <button onClick={() => setTambah(true)}><Tambah />Bidan baru</button>}
        </div>
      </div>
      {galat && <Gagal pesan={galat} onUlang={muatUlang} />}
      {pesan && <p className="galat" role="alert">{pesan}</p>}
      {!data && !galat && <Memuat />}
      {tambah && (
        <FormBidan
          onSelesai={() => {
            setTambah(false)
            kabarkan('Akun bidan dibuat.')
            muatUlang()
          }}
          onBatal={() => setTambah(false)}
        />
      )}
      {data && !tambah && data.length === 0 && (
        <p className="catatan">Belum ada akun bidan. Dengan akunnya, bidan bisa melihat dan menandai kunjungannya sendiri.</p>
      )}
      <ul className="daftar">
        {data?.map((p) => (
          <li key={p.id} className={p.aktif ? 'kartu' : 'kartu nonaktif'}>
            <strong>{p.nama}</strong>
            {!p.aktif && <span>Nonaktif</span>}
            <label className="saklar">
              <input type="checkbox" role="switch" aria-busy={sibuk} checked={nyala(p.id, p.aktif)} onChange={(e) => ubah(p.id, e.target.checked)} />
              Bisa masuk dan ditugaskan
            </label>
            {diubah !== p.id && (
              <button className="tautan" aria-label={`Ubah akun ${p.nama}`} onClick={() => setDiubah(p.id)}><Pensil />Ubah akun</button>
            )}
            {diubah === p.id && (
              <FormAkun
                id={p.id}
                onSelesai={() => {
                  setDiubah(null)
                  muatUlang()
                }}
                onBatal={() => setDiubah(null)}
              />
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

function FormBidan({ onSelesai, onBatal }: { onSelesai: () => void; onBatal: () => void }) {
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [sandi, setSandi] = useState('')
  const [pesan, setPesan] = useState('')
  const [proses, setProses] = useState(false)

  async function simpan(e: FormEvent) {
    e.preventDefault()
    setProses(true)
    setPesan('')
    const { error } = await supabase.functions.invoke('buat-bidan', { body: { nama, email, password: sandi } })
    setProses(false)
    if (!error) return onSelesai()
    const isi = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null
    setPesan(isi?.pesan ?? 'Akun gagal dibuat. Periksa koneksi lalu coba lagi.')
  }

  return (
    <form className="kartu" onSubmit={simpan}>
      <h2>Akun bidan baru</h2>
      <label>
        Nama
        <input required autoFocus pattern=".*\S.*" value={nama} onChange={(e) => setNama(e.target.value)} />
      </label>
      <label>
        Email
        <input type="email" autoComplete="off" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label>
        Password awal (minimal 8 karakter)
        {/* Terlihat karena admin harus menyampaikannya ke bidan. */}
        <input type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} required minLength={8} value={sandi} onChange={(e) => setSandi(e.target.value)} />
      </label>
      {pesan && <p className="galat" role="alert">{pesan}</p>}
      <div className="tombol">
        <button type="submit" disabled={proses}>{proses ? 'Membuat…' : 'Buat akun'}</button>
        <button type="button" className="tautan" onClick={onBatal}>Batal</button>
      </div>
    </form>
  )
}
