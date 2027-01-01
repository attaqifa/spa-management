import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from './auth'
import { BarisBooking } from './BarisBooking'
import { useBelumBeres } from './BelumBeres'
import { lamaMenit, PILIH_BOOKING, tulisTanggal, type Booking } from './booking'
import { titipData, useData, useMenitIni } from './data'
import { Gagal } from './Gagal'
import { Jejak } from './Jejak'
import { useJeda } from './jeda'
import { Kosong } from './Kosong'
import { Lebah } from './Lebah'
import { Mulai } from './Mulai'
import { Matahari, PanahKanan, PanahKiri, Seru, Tambah, Terbenam, Terbit } from './Ikon'
import { PilihTanggal } from './PilihTanggal'
import { supabase } from './supabase'
import { BAGIAN_HARI, bagianHari, cariBentrok, cariMepet, geserTanggal, hariIni, keMenit, seminggu, tanggalAtauHariIni, tulisLama } from './util'

const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const IKON_WAKTU = { Pagi: Terbit, Siang: Matahari, Sore: Terbenam }

/** Hari yang daftar beresnya dibuka. Di luar komponen, supaya tetap terbuka saat kembali dari rincian. */
let beresTerbuka: string | null = null

export function Jadwal() {
  const auth = useAuth()
  const admin = auth.status === 'masuk' && auth.pengguna.peran === 'admin'
  const [param, setParam] = useSearchParams()
  const sekarang = useMenitIni()
  const tanggal = tanggalAtauHariIni(param.get('tanggal'))
  const iniHariIni = tanggal === hariIni()
  const minggu = seminggu(tanggal)
  // Jadwal baru datang dari arah harinya: hari berikutnya dari kanan, hari sebelumnya dari kiri.
  const [arah, setArah] = useState<'maju' | 'mundur'>()
  const keTanggal = (t: string) => {
    if (t !== tanggal) setArah(t > tanggal ? 'maju' : 'mundur')
    setParam({ tanggal: t }, { replace: true, preventScrollReset: true })
  }

  // RLS sudah membatasi bidan ke booking miliknya.
  const { data: daftar, galat, muatUlang } = useData<Booking[]>(
    () => supabase.from('booking').select(PILIH_BOOKING).eq('tanggal', tanggal).order('jam_mulai'),
    `jadwal|${tanggal}`,
    true,
  )
  const jeda = useJeda()
  const bentrok = cariBentrok(daftar ?? [])
  const mepet = jeda.data ? cariMepet(daftar ?? [], jeda.data) : null

  // Seminggu sekaligus: untuk jumlah per hari, dan supaya hari yang diketuk langsung tampil.
  const jumlah = useData<Booking[]>(
    async () => {
      const hasil = await supabase.from('booking').select(PILIH_BOOKING).gte('tanggal', minggu[0]).lte('tanggal', minggu[6]).order('jam_mulai')
      if (hasil.data) for (const t of minggu) titipData(`jadwal|${t}`, hasil.data.filter((b) => b.tanggal === t))
      return hasil
    },
    `minggu|${minggu[0]}`,
    true,
  )
  const belumBeres = useBelumBeres()
  const lama = belumBeres.data?.filter((b) => b.tanggal < hariIni()).length ?? 0
  const muatJumlah = jumlah.muatUlang
  const muatBelumBeres = belumBeres.muatUlang

  // Jadwal bisa diubah orang lain, jadi disegarkan saat aplikasi dibuka lagi.
  useEffect(() => {
    const segarkan = () => {
      if (document.visibilityState !== 'visible') return
      muatUlang()
      muatJumlah()
      muatBelumBeres()
    }
    document.addEventListener('visibilitychange', segarkan)
    return () => document.removeEventListener('visibilitychange', segarkan)
  }, [muatUlang, muatJumlah, muatBelumBeres])

  const berlaku = (daftar ?? []).filter((b) => b.status !== 'batal')
  const selesai = berlaku.filter((b) => b.status === 'selesai')
  const belumBayar = selesai.filter((b) => b.status_bayar === 'belum').length
  // Yang sudah beres dilipat selama masih ada yang perlu dikerjakan, supaya daftarnya pendek di HP.
  const sudahBeres = (daftar ?? []).filter((b) => b.status_bayar === (b.status === 'batal' ? 'belum' : 'lunas') && b.status !== 'dipesan')
  const perlu = (daftar ?? []).filter((b) => !sudahBeres.includes(b))
  const batal = (daftar?.length ?? 0) - berlaku.length

  const dipesan = iniHariIni ? berlaku.filter((b) => b.status === 'dipesan') : []
  const berlangsung = (b: Booking) => keMenit(b.jam_mulai) <= sekarang && sekarang < keMenit(b.jam_mulai) + lamaMenit(b)
  const jamBerikut = dipesan.find((b) => keMenit(b.jam_mulai) > sekarang)?.jam_mulai
  const penanda = (b: Booking) =>
    !dipesan.includes(b) ? null : berlangsung(b) ? 'Sekarang' : b.jam_mulai === jamBerikut ? `${tulisLama(keMenit(b.jam_mulai) - sekarang)} lagi` : null

  const baris = (b: Booking, terlipat = false) => (
    <BarisBooking
      key={b.id}
      booking={b}
      admin={admin}
      sekarang={sekarang}
      penanda={penanda(b)}
      bentrok={bentrok.get(b.id)}
      mepet={mepet?.get(b.id)}
      terlipat={terlipat}
      onBerubah={muatUlang}
    />
  )

  const semuaBeres = berlaku.length > 0 && perlu.length === 0
  const tampil = perlu.length > 0 ? perlu : (daftar ?? [])
  const kelompok = BAGIAN_HARI.map((w) => [w, tampil.filter((b) => bagianHari(b.jam_mulai) === w)] as const).filter(([, isi]) => isi.length > 0)

  return (
    <>
      <div className="pita">
        <h1 className="tersembunyi">Jadwal</h1>
        <div className="kepala">
          <PilihTanggal label="Tanggal" teks={tulisTanggal(tanggal, 'hari')} nilai={tanggal} onUbah={keTanggal} />
          {admin && <Link className="tombol-utama" aria-label="Booking baru" to={`/booking/baru?tanggal=${tanggal}`}><Tambah />Booking</Link>}
        </div>

        <div className="minggu" role="group" aria-label="Hari dalam minggu ini" style={{ '--ke': minggu.indexOf(tanggal) } as CSSProperties}>
          <i className="penanda" aria-hidden="true" />
          <button className="tautan" aria-label="Minggu sebelumnya" onClick={() => keTanggal(geserTanggal(tanggal, -7))}><PanahKiri /></button>
          {minggu.map((t, i) => {
            const n = jumlah.data?.filter((b) => b.tanggal === t && b.status !== 'batal').length ?? 0
            return (
              <button
                key={i}
                className={t === hariIni() ? 'hari hari-ini' : 'hari'}
                aria-pressed={t === tanggal}
                aria-label={`${tulisTanggal(t)}${t === hariIni() ? ', hari ini' : ''}${n ? `, ${n} booking` : ''}`}
                onClick={() => keTanggal(t)}
              >
                <span>{HARI[i]}</span>
                <strong>{Number(t.slice(8))}</strong>
                <small>{n || ''}</small>
              </button>
            )
          })}
          <button className="tautan" aria-label="Minggu berikutnya" onClick={() => keTanggal(geserTanggal(tanggal, 7))}><PanahKanan /></button>
        </div>
      </div>

      {lama > 0 && (
        <Link className="pengingat" to="/belum-beres">
          <Seru />
          <span>{lama} booking lama belum beres</span>
          <PanahKanan />
        </Link>
      )}

      <div className={semuaBeres ? 'ringkasan semua-beres' : 'ringkasan'}>
        <p role="status">
          {!daftar && !galat && 'Memuat…'}
          {/* Jadwal yang kosong sudah dijelaskan di bawahnya, jadi di sini hanya untuk pembaca layar. */}
          {daftar?.length === 0 && <span className="tersembunyi">Belum ada booking</span>}
          {berlaku.length === 0 && batal > 0 && `Semua booking batal (${batal})`}
          {semuaBeres && (
            <span className="tuntas">
              <Jejak key={tanggal} gerak="tiba" />
              <span>{berlaku.length} booking, semua beres{batal > 0 && `, ${batal} batal`}</span>
            </span>
          )}
          {berlaku.length > 0 && !semuaBeres && (
            <>
              {berlaku.length} booking, {selesai.length} selesai
              {batal > 0 && `, ${batal} batal`}
              {belumBayar > 0 && (
                <>
                  {', '}
                  <strong>{belumBayar} belum dibayar</strong>
                </>
              )}
            </>
          )}
        </p>
        {!iniHariIni && <button className="tautan" onClick={() => keTanggal(hariIni())}>Ke hari ini</button>}
        {semuaBeres && iniHariIni && <Lebah />}
      </div>
      {galat && <Gagal pesan={galat} onUlang={muatUlang} />}

      {!daftar && !galat && (
        <div className="kerangka" aria-hidden="true"><i /><i /><i /></div>
      )}

      {daftar?.length === 0 && (
        admin ? <Mulai /> : (
          <Kosong hias={<Jejak />} judul="Tidak ada kunjungan">
            <p>Kunjungan yang ditugaskan ke Anda di tanggal ini akan tampil di sini.</p>
          </Kosong>
        )
      )}

      {daftar && daftar.length > 0 && (
        <div key={tanggal} className="sehari" data-arah={arah}>
          {/* Dibagi menurut waktu, supaya jam yang dicari cepat ketemu. */}
          <div className="agenda">
            {kelompok.map(([waktu, isi]) => {
              const IkonWaktu = IKON_WAKTU[waktu]
              return (
                <section key={waktu} aria-label={waktu}>
                  <h2 className={`waktu ${waktu.toLowerCase()}`}><IkonWaktu />{waktu}</h2>
                  <ul>{isi.map((b) => baris(b))}</ul>
                </section>
              )
            })}
          </div>
          {perlu.length > 0 && sudahBeres.length > 0 && (
            <details className="lipat" open={beresTerbuka === tanggal} onToggle={(e) => { beresTerbuka = e.currentTarget.open ? tanggal : null }}>
              <summary><PanahKanan />{sudahBeres.length} sudah beres</summary>
              <ul className="agenda">{sudahBeres.map((b) => baris(b, true))}</ul>
            </details>
          )}
        </div>
      )}
    </>
  )
}
