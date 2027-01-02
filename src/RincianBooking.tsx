import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AksiBooking } from './AksiBooking'
import { TautanIngat } from './AksiCepat'
import { useAuth } from './auth'
import { lamaMenit, langkahBooking, perluDiingatkan, PILIH_BOOKING, tautanPeta, tautanWa, tulisJumlah, tulisPengingat, tulisTanggal, type Booking } from './booking'
import { useData, useMenitIni } from './data'
import { Gagal } from './Gagal'
import { Jejak } from './Jejak'
import { Kosong } from './Kosong'
import { Memuat } from './Memuat'
import { Cetak, Chat, Pensil, Pin, Tambah } from './Ikon'
import { useJeda } from './jeda'
import { Kembali } from './Kembali'
import { Status } from './Status'
import { supabase } from './supabase'
import { bagianHari, hariIni, idSah, keJam, keMenit, NAMA_METODE, rupiah, selesaiSebelum, tagihan, tulisLama, tulisUmur } from './util'

export function RincianBooking() {
  const { id = '' } = useParams()
  const auth = useAuth()
  const admin = auth.status === 'masuk' && auth.pengguna.peran === 'admin'
  const { data, galat, memuat, segar, muatUlang } = useData<Booking[]>(
    () => (idSah(id) ? supabase.from('booking').select(PILIH_BOOKING).eq('id', id) : Promise.resolve({ data: [], error: null })),
    `booking|${id}`,
    true,
  )
  // Aksi utamanya berganti begitu jam kunjungan tiba, jadi halamannya ikut berjalan.
  const sekarang = useMenitIni()
  const jeda = useJeda()
  const b = data?.[0]
  // Tanda berangkat perlu tahu apakah bidannya masih di kunjungan sebelumnya.
  const homecareKini = b?.lokasi === 'homecare' && b.status === 'dipesan' && b.tanggal === hariIni() ? b : null
  const sehari = useData<Booking[]>(
    () => (homecareKini
      ? supabase.from('booking').select(PILIH_BOOKING).eq('tanggal', homecareKini.tanggal).eq('bidan_id', homecareKini.bidan_id)
      : Promise.resolve({ data: [], error: null })),
    `sebelum|${homecareKini?.id}|${homecareKini?.bidan_id}`,
  )

  // Stempel kaki hanya dicetak saat pembayarannya baru saja masuk, bukan setiap halaman dibuka.
  const [bayarLalu, setBayarLalu] = useState(b?.status_bayar)
  const [baruLunas, setBaruLunas] = useState(false)
  if (b && b.status_bayar !== bayarLalu) {
    setBayarLalu(b.status_bayar)
    setBaruLunas(bayarLalu === 'belum' && b.status_bayar === 'lunas')
  }

  if (!data) return <><div className="pita"><Kembali ke="/" /></div>{galat ? <Gagal pesan={galat} onUlang={muatUlang} /> : <Memuat />}</>
  if (!b) return <><div className="pita"><Kembali ke="/" /></div><Kosong judul="Booking tidak ditemukan"><p>Tautannya mungkin salah, atau booking ini bukan untuk akun Anda.</p></Kosong></>

  const langkah = langkahBooking(b, sekarang, sehari.data && jeda.data, selesaiSebelum(sehari.data ?? [], b))
  const belumMulai = perluDiingatkan(b)
  const adaNota = b.status_bayar === 'lunas' && b.status !== 'batal'
  const { layanan, total } = tagihan(b.booking_item, b.potongan, b.biaya_transport)

  return (
    <div className="rincian">
      <div className="pita">
        <Kembali ke={`/?tanggal=${b.tanggal}`} />
      </div>
      {/* Setelah aksi, data lama tetap tampil walau pemuatan ulangnya gagal. */}
      {galat && <Gagal pesan={galat} onUlang={muatUlang} />}

      <div className="kunjungan">
        <div className={`judul-status waktu ${bagianHari(b.jam_mulai).toLowerCase()}`}>
          <h1>{b.pelanggan?.nama_ortu}</h1>
          <Status booking={b} langkah={langkah} />
        </div>
        <dl className="fakta">
          <dt>Waktu</dt>
          <dd>
            <strong><span className="mulai-jam">{b.jam_mulai.slice(0, 5)}</span>–{keJam(keMenit(b.jam_mulai) + lamaMenit(b))}</strong>
            <br />
            {tulisTanggal(b.tanggal)}
            {b.booking_item.length > 1 && <><br />{tulisJumlah(b)}</>}
          </dd>
          <dt>Tempat</dt>
          <dd>
            {b.lokasi === 'homecare' ? 'Homecare' : 'Outlet'}
            {b.lokasi === 'homecare' && b.alamat_kunjungan && `\n${b.alamat_kunjungan}`}
          </dd>
          {admin && (
            <>
              <dt>Bidan</dt>
              <dd>{b.pengguna?.nama ?? '-'}</dd>
            </>
          )}
          {belumMulai && b.diingatkan_pada && (
            <>
              <dt>Pengingat</dt>
              <dd>{tulisPengingat(b.diingatkan_pada)}</dd>
            </>
          )}
          {b.catatan && (
            <>
              <dt>Catatan</dt>
              <dd>{b.catatan}</dd>
            </>
          )}
        </dl>
        <div className="tombol">
          {b.pelanggan?.no_wa && (belumMulai ? (
            <TautanIngat
              booking={b}
              className={b.diingatkan_pada ? 'tombol-kedua' : 'tombol-utama'}
              teks={b.diingatkan_pada ? 'Ingatkan lagi' : 'Ingatkan lewat WA'}
              onBerubah={muatUlang}
            />
          ) : (
            <a className="tombol-kedua" href={tautanWa(b)} target="_blank" rel="noreferrer"><Chat />Chat WA</a>
          ))}
          {b.lokasi === 'homecare' && b.alamat_kunjungan && (
            <a className="tombol-kedua" href={tautanPeta(b.alamat_kunjungan)} target="_blank" rel="noreferrer"><Pin />Peta</a>
          )}
          {admin && <Link className="tombol-kedua" to="ubah"><Pensil />Ubah booking</Link>}
        </div>
      </div>

      <div className="bayaran">
        <dl className="tagihan kartu">
          {b.booking_item.map((i) => (
            <div key={i.id}>
              <dt>
                {i.nama_layanan}
                <small>{i.anak && `${i.anak.nama}, ${tulisUmur(i.anak)} · `}{tulisLama(i.durasi_menit)}</small>
              </dt>
              <dd>{rupiah(i.harga)}</dd>
            </div>
          ))}
          {b.potongan > 0 && (
            <div>
              <dt>Potongan dari {rupiah(layanan)}</dt>
              <dd>−{rupiah(b.potongan)}</dd>
            </div>
          )}
          {b.lokasi === 'homecare' && (
            <div>
              <dt>Transport</dt>
              <dd>{rupiah(b.biaya_transport)}</dd>
            </div>
          )}
          <div className="total">
            <dt>Total</dt>
            <dd>{rupiah(total)}</dd>
          </div>
          {b.status_bayar === 'lunas' && b.tanggal_bayar && (
            <div className="dibayar">
              <dt><Jejak gerak={baruLunas ? 'tiba' : undefined} />Lunas, {NAMA_METODE[b.metode_bayar!]}</dt>
              <dd>{tulisTanggal(b.tanggal_bayar, 'pendek')}</dd>
            </div>
          )}
        </dl>

        <AksiBooking key={b.id} booking={b} admin={admin} belumMulai={belumMulai} memuat={memuat || !segar} onBerubah={muatUlang} />

        {(adaNota || (admin && b.status !== 'dipesan')) && (
          <div className="tombol">
            {adaNota && <Link className="tombol-kedua" to="nota"><Cetak />{admin ? 'Cetak atau kirim nota' : 'Cetak nota'}</Link>}
            {admin && b.status !== 'dipesan' && <Link className="tombol-kedua" to={`/booking/baru?pelanggan=${b.pelanggan_id}`}><Tambah />Booking lagi</Link>}
          </div>
        )}
      </div>
    </div>
  )
}
