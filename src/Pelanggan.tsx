import { useState, type FormEvent } from 'react'
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { PILIH_BOOKING, tulisTanggal, type Booking } from './booking'
import { useData } from './data'
import { Gagal } from './Gagal'
import { Jejak } from './Jejak'
import { Kosong } from './Kosong'
import { Memuat } from './Memuat'
import { Chat, PanahKanan, Pensil, Tambah } from './Ikon'
import { InputAngka } from './InputAngka'
import { kabarkan } from './Kabar'
import { Kembali } from './Kembali'
import { Pilih } from './Pilih'
import { Status } from './Status'
import { supabase } from './supabase'
import { hariIni, idSah, normalkanWa, tulisUmur, tulisWa, umurBulan, type DataUmur } from './util'

type Ortu = { id: string; nama_ortu: string; no_wa: string; alamat: string }
type Anak = DataUmur & { id: string; nama: string }

const BATAS = 50
const AWAL = 10
const RIWAYAT = 5

/** Filter PostgREST untuk nama atau nomor WA. `kata` harus sudah bebas karakter khusus. */
export function saringPelanggan(kata: string) {
  const nomor = kata.replace(/\D/g, '').replace(/^0/, '62')
  return nomor.length >= 3 ? `nama_ortu.ilike.%${kata}%,no_wa.ilike.%${nomor}%` : `nama_ortu.ilike.%${kata}%`
}

export function Pelanggan() {
  return (
    <Routes>
      <Route index element={<Daftar />} />
      <Route path=":id" element={<Rincian />} />
    </Routes>
  )
}

function Daftar() {
  const [cari, setCari] = useState('')
  const [tambah, setTambah] = useState(false)
  const [semua, setSemua] = useState(false)
  const pindah = useNavigate()
  // Buang karakter yang bermakna khusus di filter PostgREST.
  const kata = cari.replace(/[,()%*_\\"]/g, '').trim()

  const { data, basi, galat, muatUlang } = useData<Ortu[]>(() => {
    let q = supabase.from('pelanggan').select('*').order('nama_ortu').limit(BATAS)
    if (kata) q = q.or(saringPelanggan(kata))
    return q
  }, kata)
  const belumAda = data?.length === 0 && !kata && !basi

  return (
    <>
      <div className="pita">
        <div className="kepala">
          <h1>Pelanggan</h1>
          {!tambah && !belumAda && <button onClick={() => setTambah(true)}><Tambah />Pelanggan baru</button>}
        </div>
        {!tambah && !belumAda && (
          <input type="search" aria-label="Cari pelanggan" placeholder="Cari nama atau nomor WA" value={cari} onChange={(e) => setCari(e.target.value)} />
        )}
      </div>
      {tambah && <FormOrtu awal={null} isianAwal={cari} onSelesai={(id) => pindah(id)} onBatal={() => setTambah(false)} />}
      {galat && <Gagal pesan={galat} onUlang={muatUlang} />}
      {!data && !galat && <Memuat />}
      {belumAda && !tambah && (
        <Kosong hias={<Jejak />} judul="Belum ada pelanggan">
          <p>Simpan nama, nomor WhatsApp, dan data anak sekali saja, lalu pakai lagi di setiap booking.</p>
          <button onClick={() => setTambah(true)}><Tambah />Pelanggan pertama</button>
        </Kosong>
      )}
      {data?.length === 0 && kata && !basi && !galat && !tambah && (
        <Kosong judul={`“${kata}” tidak ditemukan`}>
          <p>Periksa ejaannya, atau ketuk Pelanggan baru untuk menambahkannya.</p>
        </Kosong>
      )}
      <ul className="daftar padat">
        {data?.slice(0, semua || kata ? undefined : AWAL).map((p) => (
          <li key={p.id}>
            <Link className="baris" to={p.id}>
              <strong>{p.nama_ortu}</strong>
              <span>{tulisWa(p.no_wa)}</span>
              <PanahKanan />
            </Link>
          </li>
        ))}
      </ul>
      {!semua && !kata && (data?.length ?? 0) > AWAL && (
        <button className="tautan" onClick={() => setSemua(true)}>Tampilkan lebih banyak</button>
      )}
      {(semua || kata) && data?.length === BATAS && <p>Menampilkan {BATAS} pertama. Gunakan pencarian untuk yang lain.</p>}
    </>
  )
}

function Rincian() {
  const alamat = useParams().id
  // Id yang salah bentuk diganti id yang pasti tidak ada, supaya hasilnya "tidak ditemukan".
  const id = idSah(alamat) ? alamat : '00000000-0000-0000-0000-000000000000'
  const ortu = useData<Ortu[]>(() => supabase.from('pelanggan').select('*').eq('id', id), id)
  const anak = useData<Anak[]>(() => supabase.from('anak').select('*').eq('pelanggan_id', id).order('nama'), id)
  const riwayat = useData<Booking[]>(
    () => supabase.from('booking').select(PILIH_BOOKING).eq('pelanggan_id', id).order('tanggal', { ascending: false }).limit(20),
    id,
  )
  const [semua, setSemua] = useState(false)
  const [ubahOrtu, setUbahOrtu] = useState(false)
  const [anakDiubah, setAnakDiubah] = useState<Anak | 'baru' | null>(null)
  const p = ortu.data?.[0]
  const formAnak = (awal: Anak | null) => (
    <FormAnak
      pelangganId={id}
      awal={awal}
      onSelesai={() => {
        setAnakDiubah(null)
        anak.muatUlang()
      }}
      onBatal={() => setAnakDiubah(null)}
    />
  )

  return (
    <>
      <div className="pita">
        <Kembali ke="/pelanggan" />
        {p && (
          <div className="kepala">
            <h1>{p.nama_ortu}</h1>
            {!ubahOrtu && <button className="tautan" onClick={() => setUbahOrtu(true)}><Pensil />Ubah</button>}
          </div>
        )}
      </div>
      {ortu.galat && <Gagal pesan={ortu.galat} onUlang={ortu.muatUlang} />}
      {!ortu.data && !ortu.galat && <Memuat />}
      {ortu.data?.length === 0 && <Kosong judul="Pelanggan tidak ditemukan"><p>Tautannya mungkin salah.</p></Kosong>}
      {p && (
        <>
          {ubahOrtu ? (
            <FormOrtu
              awal={p}
              onSelesai={() => {
                setUbahOrtu(false)
                ortu.muatUlang()
              }}
              onBatal={() => setUbahOrtu(false)}
            />
          ) : (
            <>
              <p>
                {tulisWa(p.no_wa)}
                <br />
                {p.alamat || 'Alamat belum diisi'}
              </p>
              <div className="tombol">
                <Link className="tombol-utama" to={`/booking/baru?pelanggan=${p.id}`}><Tambah />Booking baru</Link>
                <a className="tombol-kedua" href={`https://wa.me/${p.no_wa}`} target="_blank" rel="noreferrer"><Chat />Chat WA</a>
              </div>
            </>
          )}

          <div className="kepala bagian">
            <h2>Anak</h2>
            {anakDiubah !== 'baru' && <button className="tautan" onClick={() => setAnakDiubah('baru')}><Tambah />Tambah anak</button>}
          </div>
          {anakDiubah === 'baru' && formAnak(null)}
          {anak.galat && <Gagal pesan={anak.galat} onUlang={anak.muatUlang} />}
          {!anak.data && !anak.galat && <Memuat baris={1} />}
          {anak.data?.length === 0 && anakDiubah !== 'baru' && <p className="catatan">Belum ada data anak. Diperlukan saat membuat booking.</p>}
          <ul className="daftar">
            {anak.data?.map((a) => (
              <li key={a.id}>
                {anakDiubah !== 'baru' && anakDiubah?.id === a.id ? (
                  formAnak(a)
                ) : (
                  <button className="baris" onClick={() => setAnakDiubah(a)}>
                    <strong>{a.nama}</strong>
                    <span>{tulisUmur(a)}</span>
                    <Pensil />
                  </button>
                )}
              </li>
            ))}
          </ul>

          <h2>Riwayat booking</h2>
          {riwayat.galat && <Gagal pesan={riwayat.galat} onUlang={riwayat.muatUlang} />}
          {!riwayat.data && !riwayat.galat && <Memuat baris={1} />}
          {riwayat.data?.length === 0 && <p className="catatan">Belum pernah booking.</p>}
          <ul className="daftar">
            {riwayat.data?.slice(0, semua ? undefined : RIWAYAT).map((b) => (
              <li key={b.id}>
                <Link className="baris" to={`/booking/${b.id}`}>
                  <strong>{tulisTanggal(b.tanggal, 'hari')}</strong>
                  <span>{b.booking_item.map((i) => i.nama_layanan).join(', ')}</span>
                  <Status booking={b} />
                  <PanahKanan />
                </Link>
              </li>
            ))}
          </ul>
          {!semua && (riwayat.data?.length ?? 0) > RIWAYAT && (
            <button className="tautan" onClick={() => setSemua(true)}>Tampilkan {riwayat.data!.length - RIWAYAT} lainnya</button>
          )}
        </>
      )}
    </>
  )
}

type PropOrtu = {
  awal: Ortu | null
  /** Kata yang sudah diketik di pencarian: masuk ke nama atau nomor WA. */
  isianAwal?: string
  onSelesai: (id: string) => void
  onBatal: () => void
}

export function FormOrtu({ awal, isianAwal = '', onSelesai, onBatal }: PropOrtu) {
  const isianNomor = /\d/.test(isianAwal)
  const [nama, setNama] = useState(awal?.nama_ortu ?? (isianNomor ? '' : isianAwal))
  const [wa, setWa] = useState(awal ? tulisWa(awal.no_wa) : isianNomor ? isianAwal : '')
  const [kembar, setKembar] = useState<Ortu | null>(null)
  const [alamat, setAlamat] = useState(awal?.alamat ?? '')
  const [pesan, setPesan] = useState('')
  const [proses, setProses] = useState(false)

  async function simpan(e: FormEvent | null) {
    e?.preventDefault()
    setPesan('')
    const no_wa = normalkanWa(wa)
    if (!no_wa) {
      setPesan('Nomor WhatsApp tidak dikenali. Contoh: 081234567890.')
      return
    }
    setProses(true)
    // `e` kosong berarti admin sudah melihat peringatan nomor kembar dan tetap ingin menyimpan.
    if (e && no_wa !== awal?.no_wa) {
      const { data, error } = await supabase.from('pelanggan').select('*').eq('no_wa', no_wa).limit(1)
      // Jangan lanjut menyimpan tanpa tahu nomornya kembar atau tidak.
      if (error) {
        setPesan('Gagal memeriksa nomor. Periksa koneksi lalu coba lagi.')
        setProses(false)
        return
      }
      if (data[0]) {
        setKembar(data[0])
        setProses(false)
        return
      }
    }
    const isi = { nama_ortu: nama.trim(), no_wa, alamat: alamat.trim() }
    const q = awal ? supabase.from('pelanggan').update(isi).eq('id', awal.id) : supabase.from('pelanggan').insert(isi)
    const { data, error } = await q.select('id').single()
    setProses(false)
    if (error) setPesan('Gagal menyimpan. Periksa koneksi lalu coba lagi.')
    else {
      kabarkan('Data pelanggan tersimpan.')
      onSelesai(data.id)
    }
  }

  return (
    <form className="kartu" onSubmit={simpan}>
      <label>
        Nama orang tua
        <input required autoFocus={!awal} pattern=".*\S.*" value={nama} onChange={(e) => setNama(e.target.value)} />
      </label>
      <label>
        Nomor WhatsApp
        <input
          type="tel"
          required
          placeholder="0812-3456-7890"
          value={wa}
          onChange={(e) => {
            setWa(e.target.value)
            setKembar(null)
          }}
        />
      </label>
      <label>
        Alamat (boleh kosong)
        <textarea rows={3} value={alamat} onChange={(e) => setAlamat(e.target.value)} />
      </label>
      {pesan && <p className="galat" role="alert">{pesan}</p>}
      {kembar && (
        <div className="peringatan" role="alert">
          <p>Nomor ini sudah dipakai <strong>{kembar.nama_ortu}</strong>.</p>
          <div className="tombol">
            {!awal && <button type="button" onClick={() => onSelesai(kembar.id)}>Pakai data itu</button>}
            <button type="button" className="kedua" disabled={proses} onClick={() => simpan(null)}>Tetap simpan</button>
          </div>
        </div>
      )}
      <div className="tombol">
        {!kembar && <button type="submit" disabled={proses}>{proses ? 'Menyimpan…' : 'Simpan'}</button>}
        <button type="button" className="tautan" onClick={onBatal}>Batal</button>
      </div>
    </form>
  )
}

export function FormAnak({ pelangganId, awal, onSelesai, onBatal }: { pelangganId: string; awal: Anak | null; onSelesai: () => void; onBatal?: () => void }) {
  const umurAwal = awal && !awal.tanggal_lahir ? umurBulan(awal) : null
  const tahunAwal = umurAwal === null ? '' : String(Math.floor(umurAwal / 12))
  const bulanAwal = umurAwal === null ? '' : String(umurAwal % 12)

  const [nama, setNama] = useState(awal?.nama ?? '')
  const [cara, setCara] = useState<'lahir' | 'umur'>(umurAwal === null ? 'lahir' : 'umur')
  const [lahir, setLahir] = useState(awal?.tanggal_lahir ?? '')
  const [tahun, setTahun] = useState(tahunAwal)
  const [bulan, setBulan] = useState(bulanAwal)
  const [pesan, setPesan] = useState('')
  const [proses, setProses] = useState(false)
  const [yakinHapus, setYakinHapus] = useState(false)

  function dataUmur(): DataUmur {
    if (cara === 'lahir') return { tanggal_lahir: lahir, umur_perkiraan_bulan: null, umur_dicatat_pada: null }
    // Kalau angkanya tidak diubah, pertahankan tanggal pencatatan semula.
    if (umurAwal !== null && tahun === tahunAwal && bulan === bulanAwal) {
      return { tanggal_lahir: null, umur_perkiraan_bulan: awal!.umur_perkiraan_bulan, umur_dicatat_pada: awal!.umur_dicatat_pada }
    }
    return { tanggal_lahir: null, umur_perkiraan_bulan: Number(tahun) * 12 + Number(bulan), umur_dicatat_pada: hariIni() }
  }

  async function simpan(e: FormEvent) {
    e.preventDefault()
    if (cara === 'umur' && tahun === '' && bulan === '') {
      setPesan('Isi umur dalam tahun atau bulan.')
      return
    }
    setProses(true)
    setPesan('')
    const isi = { pelanggan_id: pelangganId, nama: nama.trim(), ...dataUmur() }
    const { error } = awal
      ? await supabase.from('anak').update(isi).eq('id', awal.id)
      : await supabase.from('anak').insert(isi)
    setProses(false)
    if (error) setPesan('Gagal menyimpan. Periksa isian dan koneksi, lalu coba lagi.')
    else {
      kabarkan('Data anak tersimpan.')
      onSelesai()
    }
  }

  async function hapus() {
    setProses(true)
    setPesan('')
    const { error } = await supabase.from('anak').delete().eq('id', awal!.id)
    setProses(false)
    setYakinHapus(false)
    // 23503: masih dipakai oleh booking
    if (error) setPesan(error.code === '23503' ? 'Tidak bisa dihapus karena sudah punya booking.' : 'Gagal menghapus. Periksa koneksi lalu coba lagi.')
    else {
      kabarkan('Data anak dihapus.')
      onSelesai()
    }
  }

  return (
    <form className="kartu" onSubmit={simpan}>
      <label>
        Nama anak
        <input required pattern=".*\S.*" value={nama} onChange={(e) => setNama(e.target.value)} />
      </label>
      <Pilih
        label="Isi umur dengan"
        opsi={[{ nilai: 'lahir', judul: 'Tanggal lahir' }, { nilai: 'umur', judul: 'Umur perkiraan' }]}
        nilai={cara}
        onUbah={setCara}
      />
      {cara === 'lahir' ? (
        <label>
          Tanggal lahir
          <input type="date" required max={hariIni()} value={lahir} onChange={(e) => setLahir(e.target.value)} />
        </label>
      ) : (
        <div className="dua">
          <label>
            Tahun
            <InputAngka pattern="1[0-7]|0?[0-9]" title="0 sampai 17" value={tahun} onUbah={setTahun} />
          </label>
          <label>
            Bulan
            <InputAngka pattern="1[01]|0?[0-9]" title="0 sampai 11" value={bulan} onUbah={setBulan} />
          </label>
        </div>
      )}
      {pesan && <p className="galat" role="alert">{pesan}</p>}
      <div className="tombol">
        <button type="submit" disabled={proses}>{proses ? 'Menyimpan…' : 'Simpan'}</button>
        {onBatal && <button type="button" className="tautan" onClick={onBatal}>Batal</button>}
        {awal && (
          <button type="button" className="tautan bahaya" disabled={proses} onClick={yakinHapus ? hapus : () => setYakinHapus(true)}>
            {yakinHapus ? 'Ya, hapus' : 'Hapus'}
          </button>
        )}
      </div>
    </form>
  )
}
