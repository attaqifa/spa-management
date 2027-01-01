import { useState, type ChangeEvent, type FormEvent } from 'react'
import { bacaGambarQr } from './bacaGambarQr'
import { useAturanBayar, type AturanBayar } from './bayar'
import { Gagal } from './Gagal'
import { Pensil } from './Ikon'
import { InputAngka } from './InputAngka'
import { kabarkan } from './Kabar'
import { supabase } from './supabase'
import { bacaQris } from './util'

const tulisToko = (qris: string) => {
  const toko = bacaQris(qris)
  return 'nama' in toko ? `${toko.nama}, ${toko.kota}` : ''
}

/** Kode QRIS, rekening, dan kepala nota. Dipakai saat menagih dan mencetak nota. */
export function AturBayar() {
  const { data, galat, muatUlang } = useAturanBayar()
  const [buka, setBuka] = useState(false)

  return (
    <section className="atur-jeda" aria-label="Pembayaran dan nota">
      <h2>Pembayaran dan nota</h2>
      {galat && <Gagal pesan={galat} onUlang={muatUlang} />}
      {data && !buka && (
        <ul className="daftar">
          <li>
            <button className="baris" onClick={() => setBuka(true)}>
              <strong>QRIS {data.qris ? tulisToko(data.qris) : 'belum diatur'}</strong>
              <span>{data.no_rekening ? `${data.bank} ${data.no_rekening} a.n. ${data.nama_rekening}` : 'Rekening transfer belum diatur'}</span>
              <Pensil />
            </button>
          </li>
        </ul>
      )}
      {data && buka && (
        <FormBayar
          awal={data}
          onBatal={() => setBuka(false)}
          onSelesai={() => {
            setBuka(false)
            kabarkan('Pengaturan pembayaran tersimpan.')
            muatUlang()
          }}
        />
      )}
    </section>
  )
}

function FormBayar({ awal, onSelesai, onBatal }: { awal: AturanBayar; onSelesai: () => void; onBatal: () => void }) {
  const [isi, setIsi] = useState(awal)
  const [pesan, setPesan] = useState('')
  const [galatQr, setGalatQr] = useState('')
  const [proses, setProses] = useState(false)
  const ubah = (baru: Partial<AturanBayar>) => setIsi((s) => ({ ...s, ...baru }))
  const adaRekening = Boolean(isi.bank.trim() || isi.no_rekening || isi.nama_rekening.trim())

  async function pilihGambar(e: ChangeEvent<HTMLInputElement>) {
    const berkas = e.target.files?.[0]
    if (!berkas) return
    setGalatQr('')
    const teks = (await bacaGambarQr(berkas).catch(() => null))?.trim()
    if (!teks) return setGalatQr('Kode QR tidak terbaca. Pakai gambar yang lurus, terang, dan hanya berisi satu kode.')
    const toko = bacaQris(teks)
    if ('galat' in toko) setGalatQr(toko.galat)
    else ubah({ qris: teks })
  }

  async function simpan(e: FormEvent) {
    e.preventDefault()
    setProses(true)
    setPesan('')
    const { data, error } = await supabase
      .from('pengaturan')
      .update({
        qris: isi.qris,
        bank: isi.bank.trim(),
        no_rekening: isi.no_rekening,
        nama_rekening: isi.nama_rekening.trim(),
        kepala_nota: isi.kepala_nota.trim(),
      })
      .eq('id', true)
      .select('id')
    setProses(false)
    if (error || data.length === 0) setPesan('Gagal menyimpan. Periksa isian dan koneksi, lalu coba lagi.')
    else onSelesai()
  }

  return (
    <form className="kartu" onSubmit={simpan}>
      <label>
        Gambar QRIS dari BNI Merchant
        <input type="file" accept="image/*" onChange={pilihGambar} />
      </label>
      <div role="status">
        {isi.qris
          ? <p className="berhasil">QRIS terbaca: {tulisToko(isi.qris)}. Pastikan ini nama usaha Anda.</p>
          : <p className="catatan">Pakai QRIS statis, yaitu yang dicetak atau ditempel di kasir. Nominalnya ditambahkan otomatis saat menagih.</p>}
      </div>
      {galatQr && <p className="galat" role="alert">{galatQr}</p>}
      {isi.qris && <button type="button" className="tautan bahaya" onClick={() => ubah({ qris: '' })}>Hapus QRIS</button>}
      <div className="dua">
        <label>
          Bank
          <input maxLength={40} required={adaRekening} pattern=".*\S.*" placeholder="BNI" value={isi.bank} onChange={(e) => ubah({ bank: e.target.value })} />
        </label>
        <label>
          Nomor rekening
          <InputAngka maxLength={20} required={adaRekening} value={isi.no_rekening} onUbah={(no_rekening) => ubah({ no_rekening })} />
        </label>
      </div>
      <label>
        Atas nama
        <input maxLength={80} required={adaRekening} pattern=".*\S.*" value={isi.nama_rekening} onChange={(e) => ubah({ nama_rekening: e.target.value })} />
      </label>
      <label>
        Alamat dan telepon di nota
        <textarea rows={2} maxLength={200} value={isi.kepala_nota} onChange={(e) => ubah({ kepala_nota: e.target.value })} />
      </label>
      {pesan && <p className="galat" role="alert">{pesan}</p>}
      <div className="tombol">
        <button type="submit" disabled={proses}>{proses ? 'Menyimpan…' : 'Simpan'}</button>
        <button type="button" className="tautan" onClick={onBatal}>Batal</button>
      </div>
    </form>
  )
}
