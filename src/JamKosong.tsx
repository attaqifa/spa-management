import { useEffect, useState, type CSSProperties } from 'react'
import kaki from './aset/kaki.svg'
import nama from './aset/nama.svg'
import { tulisTanggal } from './booking'
import { useData } from './data'
import { Gagal } from './Gagal'
import { Chat, PanahKanan, PanahKiri, Rumah, Toko } from './Ikon'
import { Jejak } from './Jejak'
import { Kosong } from './Kosong'
import { Memuat } from './Memuat'
import { Pilih } from './Pilih'
import { supabase } from './supabase'
import { geserTanggal, hariIni, jamRingkas, jamSekarang, normalkanWa, perKategori, tulisLama, type Lokasi } from './util'

type Layanan = { id: string; nama: string; kategori: string; durasi_menit: number }

const NOMOR = normalkanWa(import.meta.env.VITE_NO_WA_ADMIN ?? '')
/** Sama dengan batas di fungsi database jam_kosong. */
const HARI_KE_DEPAN = 30

const lamaTotal = (layanan: Layanan[]) => layanan.reduce((total, l) => total + l.durasi_menit, 0)
/** "A, B, dan C" */
const tulisDaftar = (layanan: Layanan[]) => new Intl.ListFormat('id-ID').format(layanan.map((l) => l.nama))

const tautanAdmin = (pesan: string) => `https://wa.me/${NOMOR}?text=${encodeURIComponent(pesan)}`

/** Halaman publik tanpa login: pelanggan memilih jam kosong, lalu chat admin dengan pesan yang sudah terisi. */
export function JamKosong() {
  const layanan = useData<Layanan[]>(() => supabase.rpc('layanan_publik'), 'layanan-publik')
  const [dipilih, setDipilih] = useState<string[] | null>(null)
  const [lokasi, setLokasi] = useState<Lokasi>('outlet')
  const [geser, setGeser] = useState(0)

  useEffect(() => {
    document.title = 'Jam kosong · Bee Babyspa'
  }, [])

  // Kalau layanannya hanya satu, langsung terpilih.
  const pilihan = (layanan.data ?? []).filter((l) => dipilih?.includes(l.id) ?? layanan.data?.length === 1)
  const tanggal = geserTanggal(hariIni(), geser)
  const awalMinggu = geser - (geser % 7)

  return (
    <>
      <meta name="theme-color" content="#ffffff" />
      <header>
        <img src={kaki} alt="" width="27" height="28" />
        <img className="nama" src={nama} alt="Bee Babyspa" width="100" height="27" />
      </header>
      <main className="jam-kosong">
        <div className="pita">
          <h1>Cek jam kosong</h1>
          <p className="catatan">Pilih layanan dan hari, lalu ketuk jam yang kosong.</p>
        </div>

        {!NOMOR && <p className="peringatan">Nomor WhatsApp admin belum diatur, jadi jam belum bisa dipesan dari sini.</p>}
        {layanan.galat && <Gagal pesan={layanan.galat} onUlang={layanan.muatUlang} />}
        {!layanan.data && !layanan.galat && <Memuat />}
        {layanan.data?.length === 0 && <Kosong hias={<Jejak />} judul="Belum ada layanan yang bisa dipesan" />}

        {layanan.data && layanan.data.length > 0 && (
          <>
            <PilihLayanan layanan={layanan.data} pilihan={pilihan} onUbah={(isi) => setDipilih(isi.map((l) => l.id))} />

            <Pilih
              label="Tempat"
              opsi={[{ nilai: 'outlet', judul: 'Outlet', ikon: <Toko /> }, { nilai: 'homecare', judul: 'Homecare', ikon: <Rumah /> }]}
              nilai={lokasi}
              onUbah={setLokasi}
            />

            <h2>{tulisTanggal(tanggal)}</h2>
            <div className="minggu" role="group" aria-label="Pilih hari" style={{ '--ke': geser - awalMinggu } as CSSProperties}>
              <i className="penanda" aria-hidden="true" />
              <button className="tautan" aria-label="7 hari sebelumnya" disabled={awalMinggu === 0} onClick={() => setGeser(awalMinggu - 7)}><PanahKiri /></button>
              {Array.from({ length: 7 }, (_, i) => {
                const n = awalMinggu + i
                const t = geserTanggal(hariIni(), n)
                return (
                  <button
                    key={i}
                    className={n === 0 ? 'hari hari-ini' : 'hari'}
                    aria-pressed={n === geser}
                    aria-label={`${tulisTanggal(t)}${n === 0 ? ', hari ini' : ''}`}
                    disabled={n > HARI_KE_DEPAN}
                    onClick={() => setGeser(n)}
                  >
                    <span>{new Date(`${t}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'short' })}</span>
                    <strong>{Number(t.slice(8))}</strong>
                  </button>
                )
              })}
              <button className="tautan" aria-label="7 hari berikutnya" disabled={awalMinggu + 7 > HARI_KE_DEPAN} onClick={() => setGeser(awalMinggu + 7)}><PanahKanan /></button>
            </div>

            {pilihan.length > 0
              ? <KalenderJam key={tanggal} layanan={pilihan} lokasi={lokasi} tanggal={tanggal} onBesok={geser < HARI_KE_DEPAN ? () => setGeser(geser + 1) : undefined} />
              : <Kosong hias={<Jejak />} judul="Pilih layanan dulu"><p>Jam kosong mengikuti lama semua layanan yang dipilih.</p></Kosong>}
          </>
        )}

        {NOMOR && (
          <a className="tombol-kedua" href={tautanAdmin('Halo Bee Babyspa, saya mau bertanya.')} target="_blank" rel="noreferrer">
            <Chat />Tanya admin
          </a>
        )}
      </main>
    </>
  )
}

/** Boleh lebih dari satu. Dibagi per kategori supaya daftarnya pendek dan kalendernya cepat terlihat. */
function PilihLayanan({ layanan, pilihan, onUbah }: { layanan: Layanan[]; pilihan: Layanan[]; onUbah: (pilihan: Layanan[]) => void }) {
  const kelompok = perKategori(layanan)
  const [kategori, setKategori] = useState(kelompok[0][0])
  const isi = kelompok.find(([k]) => k === kategori)?.[1] ?? []

  return (
    <section className="kartu" aria-label="Layanan">
      <fieldset className="pilih-layanan">
        <legend>Layanan <small>boleh lebih dari satu</small></legend>
        {kelompok.length > 1 && (
          <div className="keping" role="group" aria-label="Kategori layanan">
            {kelompok.map(([k, daftar]) => {
              const n = daftar.filter((l) => pilihan.includes(l)).length
              return (
                <button key={k} type="button" aria-pressed={k === kategori} onClick={() => setKategori(k)}>
                  {k || 'Lainnya'}{n > 0 && <small>{n}<span className="tersembunyi"> dipilih</span></small>}
                </button>
              )
            })}
          </div>
        )}
        {isi.map((l) => (
          <label key={l.id}>
            <input type="checkbox" checked={pilihan.includes(l)} onChange={() => onUbah(pilihan.includes(l) ? pilihan.filter((x) => x !== l) : [...pilihan, l])} />
            <span>{l.nama}</span>
            <small>{tulisLama(l.durasi_menit)}</small>
          </label>
        ))}
      </fieldset>
      {/* Yang dipilih bisa ada di kategori lain, jadi namanya ditulis lagi di sini. */}
      {pilihan.length > (kelompok.length > 1 ? 0 : 1) && (
        <p className="total-layanan" role="status">
          <strong>{pilihan.length} layanan, total {tulisLama(lamaTotal(pilihan))}</strong>
          {kelompok.length > 1 && <span>{tulisDaftar(pilihan)}</span>}
        </p>
      )}
    </section>
  )
}

const susunJam = (kosong: string[], tanggal: string) =>
  jamRingkas((j) => kosong.includes(j))
    .filter((j) => tanggal > hariIni() || j > jamSekarang())
    .map((jam) => ({ jam, kosong: kosong.includes(jam) }))

function KalenderJam({ layanan, lokasi, tanggal, onBesok }: { layanan: Layanan[]; lokasi: Lokasi; tanggal: string; onBesok?: () => void }) {
  const [dipilih, setDipilih] = useState('')
  const id = layanan.map((l) => l.id)
  const { data, basi, galat, muatUlang } = useData<string[]>(
    () => supabase.rpc('jam_kosong', { p_tanggal: tanggal, p_daftar_layanan: id, p_homecare: lokasi === 'homecare' }),
    `${tanggal}|${lokasi}|${id}`,
  )

  // Pelanggan sering kembali dari WhatsApp ke halaman ini, dan jamnya bisa sudah terisi.
  useEffect(() => {
    const segarkan = () => document.visibilityState === 'visible' && muatUlang()
    document.addEventListener('visibilitychange', segarkan)
    return () => document.removeEventListener('visibilitychange', segarkan)
  }, [muatUlang])

  if (galat) return <Gagal pesan={galat} onUlang={muatUlang} />
  if (!data || basi) return <Memuat baris={2} />

  const daftar = susunJam(data.map((j) => j.slice(0, 5)), tanggal)
  // Jam yang dipilih bisa jadi penuh saat data disegarkan atau layanannya ditambah.
  const jam = daftar.find((j) => j.kosong && j.jam === dipilih)?.jam

  return (
    <>
      {daftar.length > 0 && (
        <div className="kalender-jam" role="group" aria-label="Pilih jam">
          {daftar.map((j) => (
            <button key={j.jam} aria-pressed={j.jam === jam} disabled={!j.kosong} onClick={() => setDipilih(j.jam)}>
              <strong>{j.jam}</strong>
              <small>{j.jam === jam ? 'Dipilih' : j.kosong ? 'Kosong' : 'Penuh'}</small>
            </button>
          ))}
        </div>
      )}
      {!daftar.some((j) => j.kosong) && (
        <Kosong judul={daftar.length > 0 ? 'Semua jam di hari ini penuh' : 'Jam untuk hari ini sudah lewat'}>
          {onBesok && <button onClick={onBesok}>Lihat hari berikutnya</button>}
        </Kosong>
      )}
      {jam && NOMOR && (
        <div className="pesan-jam">
          <a
            className="tombol-utama"
            href={tautanAdmin(`Halo Bee Babyspa, saya mau booking ${tulisDaftar(layanan)} (total ${tulisLama(lamaTotal(layanan))}) ${lokasi === 'homecare' ? 'homecare di rumah' : 'di outlet'} pada ${tulisTanggal(tanggal)} pukul ${jam}. Apakah masih bisa?`)}
            target="_blank"
            rel="noreferrer"
          >
            <Chat />Pesan jam {jam} lewat WhatsApp
          </a>
        </div>
      )}
      <p className="catatan">Jam baru pasti setelah dikonfirmasi admin.{lokasi === 'homecare' && ' Sebutkan alamatnya di chat.'}</p>
    </>
  )
}
