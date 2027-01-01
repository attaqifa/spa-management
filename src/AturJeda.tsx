import { useState, type FormEvent } from 'react'
import { Gagal } from './Gagal'
import { Pensil } from './Ikon'
import { InputAngka } from './InputAngka'
import { useJeda } from './jeda'
import { kabarkan } from './Kabar'
import { supabase } from './supabase'
import { tulisLama, type Jeda } from './util'

/** Waktu kosong di antara dua booking bidan yang sama. Dipakai di form booking, jadwal, dan halaman pelanggan. */
export function AturJeda() {
  const { data, galat, muatUlang } = useJeda()
  const [buka, setBuka] = useState(false)

  return (
    <section className="atur-jeda" aria-label="Jeda antar booking">
      <h2>Jeda antar booking</h2>
      {galat && <Gagal pesan={galat} onUlang={muatUlang} />}
      {data && !buka && (
        <ul className="daftar padat">
          <li>
            <button className="baris baris-dua" onClick={() => setBuka(true)}>
              <strong>Persiapan {tulisLama(data.persiapan_menit)} <small>Perjalanan homecare {tulisLama(data.perjalanan_menit)}</small></strong>
              <Pensil />
            </button>
          </li>
        </ul>
      )}
      {data && buka && (
        <FormJeda
          awal={data}
          onBatal={() => setBuka(false)}
          onSelesai={() => {
            setBuka(false)
            kabarkan('Jeda tersimpan.')
            muatUlang()
          }}
        />
      )}
    </section>
  )
}

function FormJeda({ awal, onSelesai, onBatal }: { awal: Jeda; onSelesai: () => void; onBatal: () => void }) {
  const [persiapan, setPersiapan] = useState(String(awal.persiapan_menit))
  const [perjalanan, setPerjalanan] = useState(String(awal.perjalanan_menit))
  const [pesan, setPesan] = useState('')
  const [proses, setProses] = useState(false)

  async function simpan(e: FormEvent) {
    e.preventDefault()
    if (Number(persiapan) > 240 || Number(perjalanan) > 240) {
      setPesan('Jeda paling lama 240 menit.')
      return
    }
    setProses(true)
    setPesan('')
    const { data, error } = await supabase
      .from('pengaturan')
      .update({ persiapan_menit: Number(persiapan), perjalanan_menit: Number(perjalanan) })
      .eq('id', true)
      .select('id')
    setProses(false)
    if (error || data.length === 0) setPesan('Gagal menyimpan. Periksa isian dan koneksi, lalu coba lagi.')
    else onSelesai()
  }

  return (
    <form className="kartu" onSubmit={simpan}>
      <p className="catatan">Persiapan berlaku di antara semua booking. Perjalanan ditambahkan jika salah satunya homecare. Isi 0 jika tidak perlu.</p>
      <div className="dua">
        <label>
          Persiapan (menit)
          <InputAngka required value={persiapan} onUbah={setPersiapan} />
        </label>
        <label>
          Perjalanan (menit)
          <InputAngka required value={perjalanan} onUbah={setPerjalanan} />
        </label>
      </div>
      {pesan && <p className="galat" role="alert">{pesan}</p>}
      <div className="tombol">
        <button type="submit" disabled={proses}>{proses ? 'Menyimpan…' : 'Simpan'}</button>
        <button type="button" className="tautan" onClick={onBatal}>Batal</button>
      </div>
    </form>
  )
}
