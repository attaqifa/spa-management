import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from './auth'
import { BarisBooking } from './BarisBooking'
import { useBelumBeres } from './BelumBeres'
import { lamaMenit, PILIH_BOOKING, tulisTanggal, type Booking } from './booking'
import { useData } from './data'
import { Gagal } from './Gagal'
import { Jejak } from './Jejak'
import { useJeda } from './jeda'
import { Kosong } from './Kosong'
import { Mulai } from './Mulai'
import { PanahKanan, PanahKiri, Seru, Tambah } from './Ikon'
import { PilihTanggal } from './PilihTanggal'
import { supabase } from './supabase'
import { BAGIAN_HARI, bagianHari, cariBentrok, geserTanggal, hariIni, jamSekarang, keMenit, seminggu, tanggalAtauHariIni, tulisLama } from './util'

const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

export function Jadwal() {
  const auth = useAuth()
  const admin = auth.status === 'masuk' && auth.pengguna.peran === 'admin'
  const [param, setParam] = useSearchParams()
  const sekarang = useMenitIni()
  const tanggal = tanggalAtauHariIni(param.get('tanggal'))
  const iniHariIni = tanggal === hariIni()
  const minggu = seminggu(tanggal)
  const keTanggal = (t: string) => setParam({ tanggal: t }, { replace: true, preventScrollReset: true })

  // RLS sudah membatasi bidan ke booking miliknya.
  const { data: daftar, galat, memuat, muatUlang } = useData<Booking[]>(
    () => supabase.from('booking').select(PILIH_BOOKING).eq('tanggal', tanggal).order('jam_mulai'),
    `jadwal|${tanggal}`,
    true,
  )
  const jeda = useJeda()
  const bentrok = cariBentrok(daftar ?? [])
  const denganJeda = cariBentrok(daftar ?? [], jeda.data ?? undefined)

  const jumlah = useData<{ tanggal: string }[]>(
    () => supabase.from('booking').select('tanggal').gte('tanggal', minggu[0]).lte('tanggal', minggu[6]).neq('status', 'batal'),
    `jumlah|${minggu[0]}`,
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

  const baris = (b: Booking) => (
    <BarisBooking
      key={b.id}
      booking={b}
      admin={admin}
      sekarang={sekarang}
      memuat={memuat}
      onBerubah={() => {
        muatUlang()
        muatBelumBeres()
      }}
      penanda={penanda(b)}
      bentrok={bentrok.get(b.id)}
      mepet={denganJeda.get(b.id)?.filter((j) => !bentrok.get(b.id)?.includes(j))}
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
          {admin && <Link className="tombol-utama" to={`/booking/baru?tanggal=${tanggal}`}><Tambah />Booking</Link>}
        </div>

        <div className="minggu" role="group" aria-label="Hari dalam minggu ini">
          <button className="tautan" aria-label="Minggu sebelumnya" onClick={() => keTanggal(geserTanggal(tanggal, -7))}><PanahKiri /></button>
          {minggu.map((t, i) => {
            const n = jumlah.data?.filter((b) => b.tanggal === t).length ?? 0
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

      <div className="ringkasan">
        <p role="status">
          {!daftar && !galat && 'Memuat…'}
          {/* Jadwal yang kosong sudah dijelaskan di bawahnya, jadi di sini hanya untuk pembaca layar. */}
          {daftar?.length === 0 && <span className="tersembunyi">Belum ada booking</span>}
          {berlaku.length === 0 && batal > 0 && `Semua booking batal (${batal})`}
          {semuaBeres && (
            <span className="tuntas">
              <Jejak key={tanggal} gerak="tiba" />
              {berlaku.length} booking, semua beres{batal > 0 && `, ${batal} batal`}
            </span>
          )}
          {berlaku.length > 0 && !semuaBeres && (
            <>
              {berlaku.length} booking, {selesai.length} selesai
              {batal > 0 && `, ${batal} batal`}
              {belumBayar > 0 && (
                <>
                  {', '}
                  <strong>{belumBayar} belum bayar</strong>
                </>
              )}
            </>
          )}
        </p>
        {!iniHariIni && <button className="tautan" onClick={() => keTanggal(hariIni())}>Ke hari ini</button>}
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
        <>
          {/* Dibagi menurut waktu, supaya jam yang dicari cepat ketemu. */}
          <div className="agenda">
            {kelompok.map(([waktu, isi]) => (
              <section key={waktu} aria-label={waktu}>
                {kelompok.length > 1 && <h2>{waktu}</h2>}
                <ul>{isi.map(baris)}</ul>
              </section>
            ))}
          </div>
          {perlu.length > 0 && sudahBeres.length > 0 && (
            <details className="lipat">
              <summary><PanahKanan />{sudahBeres.length} sudah beres</summary>
              <ul className="agenda">{sudahBeres.map(baris)}</ul>
            </details>
          )}
        </>
      )}
    </>
  )
}

/** Menit sejak tengah malam (WIB), diperbarui selama halaman terbuka. */
function useMenitIni() {
  const [menit, setMenit] = useState(() => keMenit(jamSekarang()))
  useEffect(() => {
    const id = setInterval(() => setMenit(keMenit(jamSekarang())), 30_000)
    return () => clearInterval(id)
  }, [])
  return menit
}
