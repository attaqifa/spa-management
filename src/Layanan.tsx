import { useState, type FormEvent } from 'react'
import { AturBayar } from './AturBayar'
import { AturJeda } from './AturJeda'
import { useData } from './data'
import { Gagal } from './Gagal'
import { Jejak } from './Jejak'
import { Kosong } from './Kosong'
import { Memuat } from './Memuat'
import { PanahKanan, Pensil, Tambah } from './Ikon'
import { InputAngka } from './InputAngka'
import { kabarkan } from './Kabar'
import { supabase } from './supabase'
import { perKategori, rupiah, tulisLama } from './util'

type Baris = { id: string; nama: string; kategori: string; harga: number; durasi_menit: number; aktif: boolean }

const KATEGORI_AWAL = ['Bayi', 'Ibu', 'Paket']

export function Layanan() {
  const { data, galat, muatUlang } = useData<Baris[]>(
    () => supabase.from('layanan').select('*').order('aktif', { ascending: false }).order('nama'),
    'layanan',
  )
  // null = form tertutup, 'baru' = menambah
  const [diubah, setDiubah] = useState<Baris | 'baru' | null>(null)

  const aktif = data?.filter((l) => l.aktif) ?? []
  const nonaktif = data?.filter((l) => !l.aktif) ?? []
  const kelompok = perKategori(aktif)
  const kategori = [...new Set([...KATEGORI_AWAL, ...(data ?? []).map((l) => l.kategori)])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'id'))

  const baris = (l: Baris) => (
    <li key={l.id} className={l.aktif ? undefined : 'nonaktif'}>
      {/* Form menggantikan barisnya, jadi tetap di tempat yang diketuk. */}
      {diubah !== 'baru' && diubah?.id === l.id ? (
        <FormLayanan awal={l} kategori={kategori} onSelesai={selesai} onBatal={() => setDiubah(null)} />
      ) : (
        <button className="baris baris-dua" onClick={() => setDiubah(l)}>
          <strong>{l.nama} <small>{tulisLama(l.durasi_menit)}</small></strong>
          <b>{rupiah(l.harga)}</b>
          <Pensil />
        </button>
      )}
    </li>
  )

  function selesai() {
    setDiubah(null)
    kabarkan('Layanan tersimpan.')
    muatUlang()
  }

  return (
    <>
      <div className="pita">
        <div className="kepala">
          <h1>Layanan</h1>
          {diubah !== 'baru' && data?.length !== 0 && <button onClick={() => setDiubah('baru')}><Tambah />Layanan baru</button>}
        </div>
      </div>
      {galat && <Gagal pesan={galat} onUlang={muatUlang} />}
      {!data && !galat && <Memuat />}
      {diubah === 'baru' && <FormLayanan awal={null} kategori={kategori} onSelesai={selesai} onBatal={() => setDiubah(null)} />}
      {data?.length === 0 && !diubah && (
        <Kosong hias={<Jejak />} judul="Belum ada layanan">
          <p>Tambahkan nama, harga, dan durasinya agar bisa dipilih di booking.</p>
          <button onClick={() => setDiubah('baru')}><Tambah />Layanan pertama</button>
        </Kosong>
      )}
      {aktif.length > 0 && (
        <div className="daftar padat">
          {kelompok.map(([k, isi]) => (
            <section key={k} aria-label={k || 'Lainnya'}>
              {(k || kelompok.length > 1) && <h2>{k || 'Lainnya'}</h2>}
              <ul>{isi.map(baris)}</ul>
            </section>
          ))}
        </div>
      )}
      {nonaktif.length > 0 && (
        <details className="lipat">
          <summary><PanahKanan />{nonaktif.length} nonaktif</summary>
          <ul className="daftar padat">{nonaktif.map(baris)}</ul>
        </details>
      )}
      {data && data.length > 0 && <><AturJeda /><AturBayar /></>}
    </>
  )
}

/** Nilai khusus di pilihan kategori, tidak pernah disimpan. */
const BARU = '__baru__'

function FormLayanan({ awal, kategori, onSelesai, onBatal }: { awal: Baris | null; kategori: string[]; onSelesai: () => void; onBatal: () => void }) {
  const [nama, setNama] = useState(awal?.nama ?? '')
  const [dipilih, setDipilih] = useState(awal?.kategori ?? '')
  const [buatan, setBuatan] = useState('')
  const [harga, setHarga] = useState(String(awal?.harga ?? ''))
  const [durasi, setDurasi] = useState(String(awal?.durasi_menit ?? '60'))
  const [aktif, setAktif] = useState(awal?.aktif ?? true)
  const [pesan, setPesan] = useState('')
  const [proses, setProses] = useState(false)

  async function simpan(e: FormEvent) {
    e.preventDefault()
    setProses(true)
    setPesan('')
    const isi = { nama: nama.trim(), kategori: dipilih === BARU ? buatan.trim() : dipilih, harga: Number(harga), durasi_menit: Number(durasi), aktif }
    const { error } = awal
      ? await supabase.from('layanan').update(isi).eq('id', awal.id)
      : await supabase.from('layanan').insert(isi)
    setProses(false)
    if (error) setPesan('Gagal menyimpan. Periksa isian dan koneksi, lalu coba lagi.')
    else onSelesai()
  }

  return (
    <form className="kartu" onSubmit={simpan}>
      <h2>{awal ? 'Ubah layanan' : 'Layanan baru'}</h2>
      {awal && <p className="catatan">Harga baru hanya berlaku untuk booking berikutnya.</p>}
      <label>
        Nama
        <input required autoFocus={!awal} pattern=".*\S.*" value={nama} onChange={(e) => setNama(e.target.value)} />
      </label>
      <label>
        Kategori
        <select value={dipilih} onChange={(e) => setDipilih(e.target.value)}>
          {kategori.map((k) => <option key={k} value={k}>{k}</option>)}
          <option value="">Lainnya</option>
          <option value={BARU}>Buat kategori baru…</option>
        </select>
      </label>
      {dipilih === BARU && (
        <label>
          Nama kategori baru
          <input required autoFocus pattern=".*\S.*" value={buatan} onChange={(e) => setBuatan(e.target.value)} />
        </label>
      )}
      <div className="dua">
        <label>
          Harga (Rp)
          <InputAngka uang required value={harga} onUbah={setHarga} />
        </label>
        <label>
          Durasi (menit)
          <InputAngka required pattern="0*[1-9][0-9]*" value={durasi} onUbah={setDurasi} />
        </label>
      </div>
      {awal && (
        <label className="centang">
          <input type="checkbox" checked={aktif} onChange={(e) => setAktif(e.target.checked)} />
          Aktif (bisa dipilih di booking baru)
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
