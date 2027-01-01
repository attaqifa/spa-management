import { useAuth } from './auth'
import { BarisBooking } from './BarisBooking'
import { PILIH_BOOKING, tulisTanggal, type Booking } from './booking'
import { useData } from './data'
import { Gagal } from './Gagal'
import { Jejak } from './Jejak'
import { Kosong } from './Kosong'
import { Memuat } from './Memuat'
import { Kembali } from './Kembali'
import { supabase } from './supabase'
import { hariIni, jamSekarang, keMenit } from './util'

const BATAS = 100

/**
 * Booking yang masih butuh tindakan: lewat harinya tetapi belum ditandai,
 * selesai tetapi belum dibayar, atau batal tetapi masih tercatat lunas.
 * RLS membatasi bidan ke booking miliknya.
 */
export const useBelumBeres = () =>
  useData<Booking[]>(
    () =>
      supabase
        .from('booking')
        .select(PILIH_BOOKING)
        .or(
          `and(status.eq.dipesan,tanggal.lt.${hariIni()}),and(status.eq.selesai,status_bayar.eq.belum),and(status.eq.batal,status_bayar.eq.lunas)`,
        )
        .order('tanggal')
        .order('jam_mulai')
        .limit(BATAS),
    'belum-beres',
    true,
  )

export function BelumBeres() {
  const auth = useAuth()
  const admin = auth.status === 'masuk' && auth.pengguna.peran === 'admin'
  const { data, galat, memuat, muatUlang } = useBelumBeres()
  const perTanggal = [...new Set(data?.map((b) => b.tanggal))]

  return (
    <>
      <div className="pita">
        <Kembali ke="/" />
        <h1>Belum beres</h1>
        <p className="catatan">Lewat harinya tetapi belum ditandai selesai, belum dibayar, atau batal tetapi masih tercatat lunas.</p>
      </div>
      {galat && <Gagal pesan={galat} onUlang={muatUlang} />}
      {!data && !galat && <Memuat />}
      {data?.length === 0 && <Kosong hias={<Jejak gerak="tiba" />} judul="Semua booking sudah beres" />}
      {perTanggal.map((t) => (
        <section key={t} className="tunggakan">
          <h2>{t === hariIni() ? 'Hari ini' : tulisTanggal(t)}</h2>
          <ul className="agenda">
            {data!
              .filter((b) => b.tanggal === t)
              .map((b) => (
                <BarisBooking key={b.id} booking={b} admin={admin} sekarang={keMenit(jamSekarang())} memuat={memuat} onBerubah={muatUlang} />
              ))}
          </ul>
        </section>
      ))}
      {data?.length === BATAS && <p>Menampilkan {BATAS} yang paling lama.</p>}
    </>
  )
}
