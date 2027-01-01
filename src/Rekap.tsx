import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { tulisTanggal } from './booking'
import { ambilSemua, useData } from './data'
import { EKSPOR, unduh } from './ekspor'
import { Gagal } from './Gagal'
import { Grafik } from './Grafik'
import { PanahAtas, PanahBawah, PanahKanan, PanahKiri, Unduh } from './Ikon'
import { Kosong } from './Kosong'
import { Memuat } from './Memuat'
import { PilihTanggal } from './PilihTanggal'
import { supabase } from './supabase'
import { geserBulan, geserTanggal, hariIni, hitungRekap, rentangBulan, rupiah, seminggu, tanggalAtauHariIni, type BookingRekap } from './util'

type Hitungan = ReturnType<typeof hitungRekap>

const namaBulan = (bulan: string, tahun = true) =>
  new Date(`${bulan}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'long', year: tahun ? 'numeric' : undefined })

export function Rekap() {
  // Periode disimpan di alamat, jadi tidak hilang saat kembali dari halaman lain.
  const [param, setParam] = useSearchParams()
  const mode = param.get('periode') === 'hari' ? 'hari' : 'bulan'
  const tanggal = tanggalAtauHariIni(param.get('tanggal'))
  const atur = (periode: string, t: string) => setParam({ periode, tanggal: t }, { replace: true, preventScrollReset: true })
  const setTanggal = (t: string) => atur(mode, t)

  const bulan = tanggal.slice(0, 7)
  const geser = (n: number) => setTanggal(mode === 'hari' ? geserTanggal(tanggal, n) : `${geserBulan(bulan, n)}-01`)
  const satuan = mode === 'hari' ? 'Hari' : 'Bulan'
  const minggu = seminggu(tanggal)
  const bulanLalu = geserBulan(bulan, -1)

  const [awal, akhir] = mode === 'hari' ? [tanggal, tanggal] : rentangBulan(bulan)
  // Yang dimuat lebih luas dari periodenya: seminggu untuk grafik, atau bulan lalu untuk pembanding.
  const [muatAwal, muatAkhir] = mode === 'hari' ? [minggu[0], minggu[6]] : [`${bulanLalu}-01`, akhir]
  const kunci = `${muatAwal}|${muatAkhir}`

  const { data, galat, muatUlang } = useData<{ kunci: string; daftar: BookingRekap[] }>(async () => {
    const hasil = await ambilSemua<BookingRekap>((dari, sampai) =>
      supabase
        .from('booking')
        .select('tanggal, status, status_bayar, metode_bayar, tanggal_bayar, potongan, biaya_transport, booking_item(harga)')
        .or(`and(tanggal.gte.${muatAwal},tanggal.lte.${muatAkhir}),and(tanggal_bayar.gte.${muatAwal},tanggal_bayar.lte.${muatAkhir})`)
        .order('id')
        .range(dari, sampai),
    )
    return hasil.data ? { data: { kunci, daftar: hasil.data }, error: null } : { data: null, error: hasil.error }
  }, kunci)
  // Jangan tampilkan angka periode lain selagi memuat.
  const daftar = data?.kunci === kunci ? data.daftar : null
  const rekap = daftar && hitungRekap(daftar, awal, akhir)

  return (
    <div className="rekap">
      <div className="pita">
        <div className="kepala">
          <h1>Rekap</h1>
          <div className="ruas" role="group" aria-label="Periode">
            <button aria-pressed={mode === 'hari'} onClick={() => atur('hari', tanggal)}>Harian</button>
            <button aria-pressed={mode === 'bulan'} onClick={() => atur('bulan', tanggal)}>Bulanan</button>
          </div>
        </div>
        <div className="geser">
          <button className="kedua" aria-label={`${satuan} sebelumnya`} onClick={() => geser(-1)}><PanahKiri /></button>
          <PilihTanggal
            label={mode === 'hari' ? 'Tanggal' : 'Pilih tanggal di bulan yang dicari'}
            teks={mode === 'hari' ? tulisTanggal(tanggal, 'hari') : namaBulan(bulan)}
            nilai={tanggal}
            onUbah={setTanggal}
          />
          <button className="kedua" aria-label={`${satuan} berikutnya`} onClick={() => geser(1)}><PanahKanan /></button>
        </div>
      </div>
      {galat && <Gagal pesan={galat} onUlang={muatUlang} />}
      {!rekap && !galat && <Memuat />}
      {rekap && (
        <div className="papan">
          <Ringkasan rekap={rekap} banding={mode === 'bulan' ? <Banding daftar={daftar} bulan={bulan} kini={rekap.pemasukan} /> : null} />
          {mode === 'hari' ? (
            <GrafikMinggu rekap={hitungRekap(daftar, minggu[0], minggu[6])} minggu={minggu} tanggal={tanggal} onPilih={setTanggal} />
          ) : (
            <GrafikBulan key={bulan} rekap={rekap} bulan={bulan} />
          )}
        </div>
      )}
      <Ekspor />
    </div>
  )
}

function Ringkasan({ rekap, banding }: { rekap: Hitungan; banding: ReactNode }) {
  return (
    <section className="kartu ringkas" aria-label="Ringkasan">
      <div className="utama">
        <h2>Pemasukan</h2>
        <p className="angka">{rupiah(rekap.pemasukan)}</p>
        {banding}
      </div>
      {rekap.pemasukan > 0 && (
        <div className="belah" aria-hidden="true">
          {rekap.tunai > 0 && <i className="tunai" style={{ flexGrow: rekap.tunai }} />}
          {rekap.qris > 0 && <i className="qris" style={{ flexGrow: rekap.qris }} />}
          {rekap.transfer > 0 && <i className="transfer" style={{ flexGrow: rekap.transfer }} />}
        </div>
      )}
      <dl className="tagihan">
        <div><dt className="tunai">Tunai</dt><dd>{rupiah(rekap.tunai)}</dd></div>
        <div><dt className="qris">QRIS</dt><dd>{rupiah(rekap.qris)}</dd></div>
        <div><dt className="transfer">Transfer</dt><dd>{rupiah(rekap.transfer)}</dd></div>
        <div className="pisah"><dt>Kunjungan selesai</dt><dd>{rekap.kunjungan}</dd></div>
        <div><dt>Transport<small>Tidak dihitung sebagai pemasukan</small></dt><dd>{rupiah(rekap.transport)}</dd></div>
        <div className={rekap.belumDibayar > 0 ? 'tertagih' : undefined}>
          <dt>Belum dibayar</dt>
          <dd>{rekap.belumDibayar > 0 ? <Link to="/belum-beres" aria-label={`${rupiah(rekap.belumDibayar)}, lihat yang belum dibayar`}>{rupiah(rekap.belumDibayar)}<PanahKanan /></Link> : rupiah(0)}</dd>
        </div>
      </dl>
    </section>
  )
}

/** Bulan berjalan dibandingkan dengan tanggal yang sama di bulan lalu, supaya adil. */
function Banding({ daftar, bulan, kini }: { daftar: BookingRekap[]; bulan: string; kini: number }) {
  const hari = hariIni()
  if (bulan > hari.slice(0, 7)) return null
  const berjalan = bulan === hari.slice(0, 7)
  const [awal, ujung] = rentangBulan(geserBulan(bulan, -1))
  const sama = `${awal.slice(0, 8)}${hari.slice(8)}`
  const akhir = berjalan && sama < ujung ? sama : ujung
  const lalu = hitungRekap(daftar, awal, akhir).pemasukan
  if (lalu === 0) return null

  const tgl = Number(akhir.slice(8))
  const pembanding = akhir === ujung ? namaBulan(awal.slice(0, 7)) : `${tgl === 1 ? '1' : `1–${tgl}`} ${namaBulan(awal.slice(0, 7), false)}`
  const beda = kini - lalu
  if (beda === 0) return <p className="banding">Sama dengan {pembanding}</p>
  return (
    <p className={beda > 0 ? 'banding naik' : 'banding'}>
      {beda > 0 ? <PanahAtas /> : <PanahBawah />}
      <span>{beda > 0 ? 'Naik' : 'Turun'} {rupiah(Math.abs(beda))} dari {pembanding}</span>
    </p>
  )
}

function GrafikMinggu({ rekap, minggu, tanggal, onPilih }: { rekap: Hitungan; minggu: string[]; tanggal: string; onPilih: (t: string) => void }) {
  return (
    <section className="kartu">
      <div>
        <h2>Pemasukan seminggu</h2>
        <p className="catatan">{tulisTanggal(minggu[0], 'ringkas')} sampai {tulisTanggal(minggu[6], 'ringkas')}. Ketuk hari untuk melihat rekapnya.</p>
      </div>
      <Grafik
        judul="Pemasukan per hari dalam seminggu"
        terpilih={tanggal}
        onPilih={onPilih}
        kolom={minggu.map((t) => ({
          tanggal: t,
          nilai: rekap.perHari.find((h) => h.tanggal === t)?.pemasukan ?? 0,
          label: new Date(`${t}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'short' }),
          nama: tulisTanggal(t),
        }))}
      />
      <Link className="tombol-kedua" to={`/?tanggal=${tanggal}`}>Lihat jadwal {tulisTanggal(tanggal, 'ringkas')}</Link>
    </section>
  )
}

function GrafikBulan({ rekap, bulan }: { rekap: Hitungan; bulan: string }) {
  const [pilih, setPilih] = useState<string | null>(null)
  if (rekap.perHari.length === 0) {
    return (
      <Kosong judul="Belum ada pemasukan">
        <p>Grafik per hari muncul setelah ada kunjungan selesai atau pembayaran di bulan ini.</p>
      </Kosong>
    )
  }

  const isi = new Map(rekap.perHari.map((h) => [h.tanggal, h]))
  const tertinggi = rekap.perHari.reduce((a, b) => (b.pemasukan > a.pemasukan ? b : a))
  const tanggal = pilih ?? tertinggi.tanggal
  const hari = isi.get(tanggal)
  const jumlahHari = Number(rentangBulan(bulan)[1].slice(8))

  return (
    <section className="kartu">
      <h2>Pemasukan per hari</h2>
      <div className="terbaca">
        <p>
          <strong>{rupiah(hari?.pemasukan ?? 0)}</strong>
          <span>
            {tulisTanggal(tanggal, 'ringkas')}, {hari?.kunjungan ?? 0} kunjungan
            {tanggal === tertinggi.tanggal && tertinggi.pemasukan > 0 && ' (tertinggi)'}
          </span>
        </p>
        <Link to={`/?tanggal=${tanggal}`}>Lihat jadwal</Link>
      </div>
      <Grafik
        rapat
        judul={`Pemasukan per hari, ${namaBulan(bulan)}`}
        terpilih={tanggal}
        onPilih={setPilih}
        kolom={Array.from({ length: jumlahHari }, (_, i) => {
          const t = `${bulan}-${String(i + 1).padStart(2, '0')}`
          // Tanggal 1, 8, 15, 22, 29: cukup untuk menandai tiap minggu tanpa berdesakan.
          return { tanggal: t, nilai: isi.get(t)?.pemasukan ?? 0, label: i % 7 === 0 ? String(i + 1) : '', nama: tulisTanggal(t) }
        })}
      />
      <details>
        <summary><PanahKanan />Lihat sebagai tabel</summary>
        <table>
          <thead>
            <tr><th scope="col">Tanggal</th><th scope="col">Kunjungan</th><th scope="col">Pemasukan</th></tr>
          </thead>
          <tbody>
            {rekap.perHari.map((h) => (
              <tr key={h.tanggal}>
                <th scope="row"><Link to={`/?tanggal=${h.tanggal}`}>{tulisTanggal(h.tanggal, 'ringkas')}</Link></th>
                <td>{h.kunjungan}</td>
                <td>{rupiah(h.pemasukan)}{h.transport > 0 && <small>+ transport {rupiah(h.transport)}</small>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}

function Ekspor() {
  const [pesan, setPesan] = useState('')
  const [proses, setProses] = useState<string | null>(null)

  async function mulai(t: (typeof EKSPOR)[number]) {
    setProses(t.tabel)
    setPesan('')
    const berhasil = await unduh(t).catch(() => false)
    setProses(null)
    if (!berhasil) setPesan(`Gagal mengunduh ${t.judul}. Periksa koneksi lalu coba lagi.`)
  }

  return (
    <details className="ekspor">
      <summary><PanahKanan />Unduh cadangan data (CSV)</summary>
      <p>Berisi seluruh data, bukan hanya periode di atas. Simpan seminggu sekali.</p>
      <div className="tombol">
        {EKSPOR.map((t) => (
          <button key={t.tabel} className="kedua" disabled={proses !== null} onClick={() => mulai(t)}>
            <Unduh />
            {proses === t.tabel ? 'Mengunduh…' : t.judul}
          </button>
        ))}
      </div>
      {pesan && <p className="galat" role="alert">{pesan}</p>}
    </details>
  )
}
