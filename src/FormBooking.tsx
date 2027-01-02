import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useBlocker, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { lamaMenit, PILIH_BOOKING, rentang, type Booking } from './booking'
import { useData } from './data'
import { Gagal } from './Gagal'
import { Jejak } from './Jejak'
import { Kosong } from './Kosong'
import { Memuat } from './Memuat'
import { Jam, PanahKanan, Rumah, Seru, Tambah, Toko } from './Ikon'
import { InputAngka } from './InputAngka'
import { ambilJeda } from './jeda'
import { kabarkan } from './Kabar'
import { Kembali } from './Kembali'
import { FormAnak, FormOrtu, saringPelanggan } from './Pelanggan'
import { Pilih } from './Pilih'
import { PilihLayanan, type BarisItem } from './PilihLayanan'
import { supabase } from './supabase'
import { idSah, hariIni, jamRingkas, jamSekarang, jarakMenit, jedaAntara, keJam, keMenit, rupiah, saranJam, tagihan, tanggalAtauHariIni, tulisLama, tulisWa, tumpangTindih, type Jeda } from './util'

type Ortu = { id: string; nama_ortu: string; no_wa: string; alamat: string }
type Pilihan = {
  anak: { id: string; nama: string }[]
  layanan: { id: string; nama: string; kategori: string; harga: number; durasi_menit: number; aktif: boolean }[]
  bidan: { id: string; nama: string }[]
  jeda: Jeda
  /** Kosong jika pelanggannya tidak ada lagi. */
  ortu: Ortu | null
}

// 08.00 sampai 19.00 per 15 menit
const JAM = Array.from({ length: 45 }, (_, i) => keJam(8 * 60 + i * 15))

// Sebelum mencari, cukup beberapa nama supaya daftarnya pendek.
const AWAL = 6

/** Menentukan booking baru atau ubah, dan pelanggan mana yang dipakai. */
export function FormBooking() {
  const { id } = useParams()
  const [param] = useSearchParams()
  const lama = useData<Booking[]>(
    () => (idSah(id) ? supabase.from('booking').select(PILIH_BOOKING).eq('id', id) : Promise.resolve({ data: [], error: null })),
    id ?? 'baru',
  )
  const [dipilih, setDipilih] = useState(() => (idSah(param.get('pelanggan')) ? param.get('pelanggan') : null))

  if (lama.galat || !lama.data) {
    return <><div className="pita"><Kembali ke="/" /></div>{lama.galat ? <Gagal pesan={lama.galat} onUlang={lama.muatUlang} /> : <Memuat />}</>
  }
  const awal = id ? lama.data.find((b) => b.id === id) : null
  if (awal === undefined) return <><div className="pita"><Kembali ke="/" /></div><Kosong judul="Booking tidak ditemukan"><p>Tautannya mungkin salah.</p></Kosong></>

  const pelangganId = awal?.pelanggan_id ?? dipilih
  return (
    <>
      <div className="pita">
        <Kembali ke={awal ? `/booking/${awal.id}` : '/'} />
        <h1>{awal ? 'Ubah booking' : 'Booking baru'}</h1>
      </div>
      {pelangganId ? (
        <Isian
          key={pelangganId}
          awal={awal}
          pelangganId={pelangganId}
          tanggalAwal={tanggalAtauHariIni(param.get('tanggal'))}
          onGantiPelanggan={awal ? undefined : () => setDipilih(null)}
        />
      ) : (
        <PilihPelanggan onPilih={setDipilih} />
      )}
    </>
  )
}

function PilihPelanggan({ onPilih }: { onPilih: (id: string) => void }) {
  const [tambah, setTambah] = useState(false)
  const [cari, setCari] = useState('')
  const kata = cari.replace(/[,()%*_\\"]/g, '').trim()
  const { data, basi, galat, muatUlang } = useData<Ortu[]>(() => {
    let q = supabase.from('pelanggan').select('*').order('nama_ortu').limit(kata ? 20 : AWAL)
    if (kata) q = q.or(saringPelanggan(kata))
    return q
  }, kata)

  if (tambah) return <FormOrtu awal={null} isianAwal={cari} onSelesai={onPilih} onBatal={() => setTambah(false)} />
  if (data?.length === 0 && !kata && !basi) {
    return (
      <Kosong hias={<Jejak />} judul="Belum ada pelanggan">
        <p>Mulai dari data orang tua, lalu anak dan jadwalnya.</p>
        <button type="button" onClick={() => setTambah(true)}><Tambah />Pelanggan baru</button>
      </Kosong>
    )
  }

  return (
    <>
      <input type="search" aria-label="Cari pelanggan" placeholder="Cari nama atau nomor WA" value={cari} onChange={(e) => setCari(e.target.value)} />
      <div className="tombol bawah-cari">
        <button type="button" className="kedua" onClick={() => setTambah(true)}><Tambah />Pelanggan baru</button>
      </div>
      {galat && <Gagal pesan={galat} onUlang={muatUlang} />}
      {!data && !galat && <Memuat />}
      {data?.length === 0 && kata && !basi && !galat && <p className="catatan">“{kata}” belum terdaftar. Ketuk Pelanggan baru untuk menambahkannya.</p>}
      <ul className="daftar padat">
        {data?.map((p) => (
          <li key={p.id}>
            <button type="button" className="baris" onClick={() => onPilih(p.id)}>
              <strong>{p.nama_ortu}</strong>
              <span>{tulisWa(p.no_wa)}</span>
              <PanahKanan />
            </button>
          </li>
        ))}
      </ul>
      {!kata && data?.length === AWAL && <p className="catatan">Ketik nama atau nomor untuk mencari pelanggan lain.</p>}
    </>
  )
}

type PropIsian = {
  awal: Booking | null
  pelangganId: string
  tanggalAwal: string
  onGantiPelanggan?: () => void
}

function Isian(prop: PropIsian) {
  const { data, galat, muatUlang } = useData<Pilihan>(async () => {
    const [ortu, anak, layanan, bidan, jeda] = await Promise.all([
      supabase.from('pelanggan').select('*').eq('id', prop.pelangganId).maybeSingle(),
      supabase.from('anak').select('id, nama').eq('pelanggan_id', prop.pelangganId).order('nama'),
      supabase.from('layanan').select('*').order('nama'),
      supabase.from('pengguna').select('id, nama').eq('bisa_ditugaskan', true).eq('aktif', true).order('nama'),
      ambilJeda(),
    ])
    const error = ortu.error ?? anak.error ?? layanan.error ?? bidan.error ?? jeda.error
    if (error) return { data: null, error }
    return { data: { ortu: ortu.data, anak: anak.data!, layanan: layanan.data!, bidan: bidan.data!, jeda: jeda.data! }, error: null }
  }, prop.pelangganId)

  if (galat) return <Gagal pesan={galat} onUlang={muatUlang} />
  if (!data) return <Memuat />
  const { ortu } = data
  if (!ortu) {
    return (
      <Kosong judul="Pelanggan tidak ditemukan">
        <p>Tautannya mungkin salah.</p>
        {prop.onGantiPelanggan && <button type="button" onClick={prop.onGantiPelanggan}>Pilih pelanggan lain</button>}
      </Kosong>
    )
  }
  // Saat aplikasi baru dipakai, layanan atau bidan bisa belum ada.
  if (!prop.awal && (data.bidan.length === 0 || !data.layanan.some((l) => l.aktif))) {
    const tanpaLayanan = !data.layanan.some((l) => l.aktif)
    return (
      <Kosong judul={tanpaLayanan ? 'Belum ada layanan yang aktif' : 'Belum ada bidan yang bisa ditugaskan'}>
        <p>Booking baru bisa dibuat setelah itu diisi.</p>
        <Link className="tombol-utama" to={tanpaLayanan ? '/layanan' : '/bidan'}>{tanpaLayanan ? 'Buka Layanan' : 'Buka Bidan'}</Link>
      </Kosong>
    )
  }
  if (data.anak.length === 0) {
    return (
      <>
        <p>Tambahkan anak {ortu.nama_ortu} dulu, lalu lanjut ke jadwal.</p>
        <FormAnak pelangganId={prop.pelangganId} awal={null} onSelesai={muatUlang} onBatal={prop.onGantiPelanggan} />
      </>
    )
  }
  return <Formulir {...prop} pilihan={data} ortu={ortu} />
}

function Formulir({ awal, pelangganId, tanggalAwal, onGantiPelanggan, pilihan, ortu }: PropIsian & { pilihan: Pilihan; ortu: Ortu }) {
  const { anak, layanan } = pilihan
  const pindah = useNavigate()
  const adaRiwayat = useLocation().key !== 'default'
  // Bidan semula tetap tampil walau sudah nonaktif, agar booking lama bisa diubah.
  const bidan =
    awal && !pilihan.bidan.some((b) => b.id === awal.bidan_id)
      ? [...pilihan.bidan, { id: awal.bidan_id, nama: `${awal.pengguna?.nama} (tidak bisa ditugaskan)` }]
      : pilihan.bidan

  const [tanggal, setTanggal] = useState(awal?.tanggal ?? tanggalAwal)
  const [jam, setJam] = useState(awal?.jam_mulai.slice(0, 5) ?? '')
  const [bidanId, setBidanId] = useState(awal?.bidan_id ?? (bidan.length === 1 ? bidan[0].id : ''))
  const [lokasi, setLokasi] = useState(awal?.lokasi ?? 'outlet')
  const [alamat, setAlamat] = useState(awal?.alamat_kunjungan || ortu.alamat)
  const [transport, setTransport] = useState(String(awal?.biaya_transport || ''))
  const [potongan, setPotongan] = useState(String(awal?.potongan || ''))
  const [catatan, setCatatan] = useState(awal?.catatan ?? '')
  const [itemAwal] = useState<BarisItem[]>(
    () => awal?.booking_item.map((i) => ({ kunci: i.id, id: i.id, anak_id: i.anak_id, layanan_id: i.layanan_id })) ?? [],
  )
  const [item, setItem] = useState(itemAwal)
  const [semuaJam, setSemuaJam] = useState(false)
  const [gagal, setGagal] = useState({ teks: '', isian: '' })
  const [proses, setProses] = useState(false)

  // Isian dibandingkan dengan saat form dibuka, supaya perubahan tidak hilang tanpa ditanya.
  const isian = JSON.stringify([tanggal, jam, bidanId, lokasi, alamat, transport, potongan, catatan, item.map((i) => [i.anak_id, i.layanan_id])])
  const [isianAwal] = useState(isian)
  // Pesannya hilang begitu isiannya diperbaiki.
  const pesan = gagal.isian === isian ? gagal.teks : ''
  const setPesan = (teks: string) => setGagal({ teks, isian })
  const tersimpan = useRef(false)
  const berubah = isian !== isianAwal
  const halangan = useBlocker(() => berubah && !tersimpan.current)
  useEffect(() => {
    if (!berubah) return
    const tahan = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', tahan)
    return () => window.removeEventListener('beforeunload', tahan)
  }, [berubah])

  /** Harga dan durasi: salinan lama jika layanannya tidak diganti, selain itu harga sekarang. */
  function rincian(b: BarisItem) {
    const lama = awal?.booking_item.find((i) => i.id === b.id && i.layanan_id === b.layanan_id)
    return lama ?? layanan.find((l) => l.id === b.layanan_id)
  }
  const terisi = item.map(rincian).filter((r) => r !== undefined)
  const durasi = terisi.reduce((n, r) => n + r.durasi_menit, 0)
  const biayaTransport = lokasi === 'homecare' ? Number(transport) : 0
  const { layanan: hargaLayanan, total } = tagihan(terisi, Number(potongan), biayaTransport)

  // Semua bidan sekaligus, supaya terlihat siapa yang kosong di jam yang diminta pelanggan.
  const sehari = useData<{ kunci: string; daftar: Booking[] }>(async () => {
    if (!tanggal) return { data: { kunci: tanggal, daftar: [] }, error: null }
    const hasil = await supabase.from('booking').select(PILIH_BOOKING).eq('tanggal', tanggal).neq('status', 'batal').order('jam_mulai')
    return hasil.data ? { data: { kunci: tanggal, daftar: hasil.data }, error: null } : { data: null, error: hasil.error }
  }, tanggal)
  const terpakai = sehari.data?.kunci === tanggal ? sehari.data.daftar.filter((b) => b.id !== awal?.id) : null
  const jedaKe = (b: Booking) => jedaAntara(pilihan.jeda, lokasi, b.lokasi)
  const bertabrakan = (j: string, b: Booking, jeda = 0) => tumpangTindih(j, durasi || 15, b.jam_mulai, lamaMenit(b), jeda)
  /** Termasuk yang tidak bertabrakan tetapi jedanya kurang. */
  const bentrokPada = (j: string, idBidan: string) => (terpakai ?? []).filter((b) => b.bidan_id === idBidan && bertabrakan(j, b, jedaKe(b)))
  const keadaanBidan = (idBidan: string) => {
    const lawan = bentrokPada(jam, idBidan)
    return lawan.length === 0 ? 'Kosong' : lawan.some((b) => bertabrakan(jam, b)) ? 'Bentrok' : 'Mepet'
  }
  /** Menurut bidan terpilih. Sebelum dipilih: cukup satu bidan bebas, sama seperti halaman pelanggan. */
  const jamKosong = (j: string) =>
    bidanId ? bentrokPada(j, bidanId).length === 0 : pilihan.bidan.some((b) => bentrokPada(j, b.id).length === 0)
  /** Jamnya sendiri kosong, hanya jedanya yang kurang dari saran. */
  const jamMepet = (j: string) =>
    !jamKosong(j) && (bidanId ? [bidanId] : pilihan.bidan.map((b) => b.id)).some((id) => !bentrokPada(j, id).some((b) => bertabrakan(j, b)))
  const bentrok = jam && durasi && bidanId && awal?.status !== 'batal' ? bentrokPada(jam, bidanId) : []

  const tabrakan = bentrok.filter((b) => bertabrakan(jam, b))
  const adaTabrakan = tabrakan.length > 0
  // Database hanya menolak jadwal yang berubah. Booking lama yang terlanjur bentrok tetap bisa diubah catatannya.
  const jadwalTetap =
    awal !== null && tanggal === awal.tanggal && jam === awal.jam_mulai.slice(0, 5) && bidanId === awal.bidan_id &&
    item.every((i) => awal.booking_item.some((a) => a.id === i.id && a.layanan_id === i.layanan_id))
  const ditolak = adaTabrakan && !jadwalTetap
  // Jam yang sudah lewat hari ini tidak disarankan.
  const jamSaran = bentrok.length > 0 ? saranJam(JAM, jam, (j) => jamKosong(j) && (tanggal !== hariIni() || j > jamSekarang())) : []
  const bidanSaran = bentrok.length > 0 ? pilihan.bidan.filter((b) => bentrokPada(jam, b.id).length === 0) : []

  async function simpan(e: FormEvent) {
    e.preventDefault()
    if (item.length === 0) {
      setPesan('Pilih minimal satu layanan.')
      return
    }
    if (Number(potongan) > hargaLayanan) {
      setPesan('Potongan melebihi harga layanan.')
      return
    }
    if (ditolak) {
      setPesan('Jadwal bentrok. Ganti jam atau bidan.')
      return
    }
    setProses(true)
    setPesan('')
    const { data, error } = await supabase.rpc('simpan_booking', {
      p_id: awal?.id ?? null,
      p_data: {
        pelanggan_id: pelangganId,
        bidan_id: bidanId,
        tanggal,
        jam_mulai: jam,
        lokasi,
        alamat_kunjungan: lokasi === 'homecare' ? alamat.trim() : '',
        biaya_transport: biayaTransport,
        potongan: Number(potongan),
        catatan: catatan.trim(),
      },
      p_item: item.map(({ id, anak_id, layanan_id }) => ({ id, anak_id, layanan_id })),
    })
    setProses(false)
    // P0001 = pesan dari fungsi database, sudah dalam bahasa Indonesia.
    if (error) {
      setPesan(error.code === 'P0001' ? error.message : 'Gagal menyimpan. Periksa isian dan koneksi, lalu coba lagi.')
      // Bisa jadi jadwalnya baru saja diisi orang lain.
      sehari.muatUlang()
    } else {
      kabarkan(awal ? 'Perubahan tersimpan.' : 'Booking tersimpan.')
      tersimpan.current = true
      // Setelah mengubah, kembali ke rinciannya tanpa menumpuk riwayat.
      if (awal && adaRiwayat) pindah(-1)
      else pindah(`/booking/${data}`, { replace: true })
    }
  }

  // Jam terpilih selalu tampil, juga yang tidak bulat.
  const pilihanJam = [...new Set([...(semuaJam ? JAM : jamRingkas(jamKosong)), ...(jam ? [jam] : [])])].sort()
  // Hanya tanda yang sedang terlihat yang dijelaskan. Deretan per 15 menit memakai coretan dan warna, bukan tulisan.
  const adaMepet = pilihanJam.some(jamMepet)
  const adaPenuh = pilihanJam.some((j) => !jamKosong(j) && !jamMepet(j))
  const petunjukJam = sehari.galat
    ? 'Jadwal bidan gagal dimuat, jadi bentrok belum bisa diperiksa.'
    : !terpakai
      ? 'Memeriksa jadwal bidan…'
      : !adaPenuh && !adaMepet
        ? `${bidanId ? 'Bidan yang dipilih' : 'Bidan'} masih kosong di semua jam ini.`
        : [
            adaPenuh && `${semuaJam ? 'Dicoret' : 'Penuh'}: ${bidanId ? 'bidan' : 'semua bidan'} sudah ada booking.`,
            adaMepet && `${semuaJam ? 'Kuning' : 'Mepet'}: jedanya pendek, tetap bisa dipilih.`,
          ].filter(Boolean).join(' ')

  // Jam setelah jam mulai yang ikut terpakai, supaya lamanya terlihat di deretan jam.
  const diRentang = (j: string) => Boolean(jam && durasi) && keMenit(j) > keMenit(jam) && keMenit(j) < keMenit(jam) + durasi

  const kurang = item.length === 0
    ? 'Pilih layanan'
    : lokasi === 'homecare' && !alamat.trim()
      ? 'Isi alamat'
      : lokasi === 'homecare' && !transport
        ? 'Isi transport'
        : !jam
          ? 'Pilih jam'
          : !bidanId
            ? 'Pilih bidan'
            : ditolak
              ? 'Jadwal bentrok'
              : null

  return (
    <form className="form-booking" onSubmit={simpan}>
      {halangan.state === 'blocked' && <TinggalkanIsian onYa={halangan.proceed} onTidak={halangan.reset} />}
      <p className="terpilih">
        <span>
          <strong>{ortu.nama_ortu}</strong>
          <span>{tulisWa(ortu.no_wa)}</span>
        </span>
        {onGantiPelanggan && (
          <button type="button" className="tautan" onClick={onGantiPelanggan}>Ganti</button>
        )}
      </p>

      <PilihLayanan anak={anak} layanan={layanan} item={item} onUbah={setItem} semula={itemAwal} rincian={rincian} />

      <section className="kartu" aria-label="Tempat">
      <Pilih
        label="Tempat"
        opsi={[{ nilai: 'outlet', judul: 'Outlet', ikon: <Toko /> }, { nilai: 'homecare', judul: 'Homecare', ikon: <Rumah /> }]}
        nilai={lokasi}
        onUbah={setLokasi}
      />
      {lokasi === 'homecare' && (
        <>
          <label>
            Alamat kunjungan
            <textarea rows={3} required value={alamat} onChange={(e) => setAlamat(e.target.value)} />
          </label>
          <label>
            Biaya transport (Rp)
            <InputAngka uang required value={transport} onUbah={setTransport} />
          </label>
        </>
      )}
      </section>

      <section className="kartu" aria-label="Jadwal">
      <label>
        Tanggal
        <input type="date" required value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
      </label>
      <div className="pilih-jam">
        <Pilih
          label="Jam mulai"
          bentuk="jam"
          wajib={!jam}
          opsi={pilihanJam.map((j) => {
            const mepet = terpakai !== null && jamMepet(j)
            const penuh = terpakai !== null && !mepet && !jamKosong(j)
            return { nilai: j, judul: j, ket: terpakai && !semuaJam ? (penuh ? 'Penuh' : mepet ? 'Mepet' : '') : undefined, tanda: penuh, mepet, rentang: diRentang(j) }
          })}
          nilai={jam}
          onUbah={setJam}
        />
        <p className="catatan" role="status">{petunjukJam}</p>
        {!semuaJam && <button type="button" className="tautan" onClick={() => setSemuaJam(true)}>Tampilkan per 15 menit</button>}
      </div>
      <Pilih
        label="Bidan"
        opsi={bidan.map((b) => ({ nilai: b.id, judul: b.nama, ket: jam && terpakai ? keadaanBidan(b.id) : undefined }))}
        nilai={bidanId}
        onUbah={setBidanId}
      />
      {bentrok.length > 0 && (
        <div className={adaTabrakan ? 'peringatan' : 'peringatan saran'} role="status">
          <strong className="berikon">
            {adaTabrakan ? <Seru /> : <Jam />}
            {adaTabrakan ? 'Jadwal bentrok' : 'Jadwal mepet'}
          </strong>
          {(adaTabrakan ? tabrakan : bentrok).map((b) => {
            const jarak = jarakMenit(jam, durasi, b.jam_mulai, lamaMenit(b))
            const siapa = `${b.pelanggan?.nama_ortu} (${rentang(b.jam_mulai, lamaMenit(b))})`
            return (
              <p key={b.id}>
                {jarak < 0
                  ? `Bidan sudah ada booking ${siapa}.`
                  : `${jarak === 0 ? 'Tanpa jeda' : `Hanya ${tulisLama(jarak)}`} dari ${siapa}, saran ${tulisLama(jedaKe(b))}.`}
              </p>
            )
          })}
          {jamSaran.length + bidanSaran.length > 0 ? (
            <div className="pilihan-saran" role="group" aria-label="Rekomendasi">
              {jamSaran.map((j) => (
                <button key={j} type="button" className="kedua" onClick={() => { setJam(j); kabarkan(`Jam diganti ke ${j}.`) }}>Ganti ke jam {j}</button>
              ))}
              {bidanSaran.map((b) => (
                <button key={b.id} type="button" className="kedua" onClick={() => { setBidanId(b.id); kabarkan(`Bidan diganti ke ${b.nama}.`) }}>Ganti ke {b.nama}</button>
              ))}
            </div>
          ) : ditolak && <p>Tidak ada jam atau bidan lain yang kosong. Coba tanggal lain.</p>}
        </div>
      )}
      </section>

      <details className="tambahan" open={Boolean(awal?.potongan || awal?.catatan)}>
        <summary><PanahKanan />Potongan dan catatan</summary>
        <div>
          <label>
            Potongan (Rp, boleh kosong)
            <InputAngka uang value={potongan} onUbah={setPotongan} />
          </label>
          <label>
            Catatan
            <textarea rows={2} value={catatan} onChange={(e) => setCatatan(e.target.value)} />
          </label>
        </div>
      </details>
      {awal?.status_bayar === 'lunas' && <p className="peringatan">Booking ini sudah lunas. Periksa selisihnya jika total berubah.</p>}
      {pesan && <p className="galat" role="alert">{pesan}</p>}
      <div className="simpan">
        <p>
          <strong>{rupiah(total)}</strong>
          {kurang ? <span className="kurang">{kurang}</span> : <span>{rentang(jam, durasi)}</span>}
        </p>
        <button type="submit" disabled={proses}>{proses ? 'Menyimpan…' : awal ? 'Simpan perubahan' : 'Simpan booking'}</button>
      </div>
    </form>
  )
}

function TinggalkanIsian({ onYa, onTidak }: { onYa: () => void; onTidak: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])

  return (
    <dialog ref={dialog} aria-labelledby="judul-tinggalkan" onCancel={onTidak}>
      <strong id="judul-tinggalkan">Isian belum disimpan</strong>
      <p>Kalau keluar sekarang, isian booking ini hilang.</p>
      <div className="dua">
        <button type="button" className="kedua" onClick={onYa}>Buang isian</button>
        <button type="button" autoFocus onClick={onTidak}>Lanjut mengisi</button>
      </div>
    </dialog>
  )
}
