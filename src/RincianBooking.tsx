import { Link, useParams } from 'react-router-dom'
import { AksiBooking } from './AksiBooking'
import { useAuth } from './auth'
import { lamaMenit, perluDiingatkan, PILIH_BOOKING, rentang, tautanPeta, tautanWa, tulisJumlah, tulisTanggal, type Booking } from './booking'
import { useData } from './data'
import { Gagal } from './Gagal'
import { Kosong } from './Kosong'
import { Memuat } from './Memuat'
import { Cetak, Chat, Jam, Lembar, Lencana, Pensil, Pin, Rumah, Tambah, Toko } from './Ikon'
import { Kembali } from './Kembali'
import { Status } from './Status'
import { supabase } from './supabase'
import { idSah, NAMA_METODE, rupiah, tagihan, tulisLama, tulisUmur } from './util'

export function RincianBooking() {
  const { id = '' } = useParams()
  const auth = useAuth()
  const admin = auth.status === 'masuk' && auth.pengguna.peran === 'admin'
  const { data, galat, memuat, muatUlang } = useData<Booking[]>(
    () => (idSah(id) ? supabase.from('booking').select(PILIH_BOOKING).eq('id', id) : Promise.resolve({ data: [], error: null })),
    id,
  )
  const b = data?.[0]

  if (!data) return <><div className="pita"><Kembali ke="/" /></div>{galat ? <Gagal pesan={galat} onUlang={muatUlang} /> : <Memuat />}</>
  if (!b) return <><div className="pita"><Kembali ke="/" /></div><Kosong judul="Booking tidak ditemukan"><p>Tautannya mungkin salah, atau booking ini bukan untuk akun Anda.</p></Kosong></>

  const { layanan, total } = tagihan(b.booking_item, b.potongan, b.biaya_transport)

  return (
    <>
      <div className="pita">
        <Kembali ke={`/?tanggal=${b.tanggal}`} />
        <div className="judul-status">
          <h1>{b.pelanggan?.nama_ortu}</h1>
          <Status booking={b} />
        </div>
        <div className="tombol">
          {b.pelanggan && (
            <a className="tombol-kedua" href={tautanWa(b)} target="_blank" rel="noreferrer">
              <Chat />
              {perluDiingatkan(b) ? 'Ingatkan lewat WA' : 'Chat WA'}
            </a>
          )}
          {b.lokasi === 'homecare' && b.alamat_kunjungan && (
            <a className="tombol-kedua" href={tautanPeta(b.alamat_kunjungan)} target="_blank" rel="noreferrer"><Pin />Peta</a>
          )}
        </div>
      </div>
      {/* Setelah aksi, data lama tetap tampil walau pemuatan ulangnya gagal. */}
      {galat && <Gagal pesan={galat} onUlang={muatUlang} />}

      <dl className="fakta">
        <dt><Jam />Waktu</dt>
        <dd>
          <strong>{rentang(b.jam_mulai, lamaMenit(b))}</strong>
          <br />
          {tulisTanggal(b.tanggal)}
          <br />
          {tulisJumlah(b)}
        </dd>
        <dt>{b.lokasi === 'homecare' ? <Rumah /> : <Toko />}Tempat</dt>
        <dd>
          {b.lokasi === 'homecare' ? 'Homecare' : 'Outlet'}
          {b.lokasi === 'homecare' && b.alamat_kunjungan && `\n${b.alamat_kunjungan}`}
        </dd>
        {admin && (
          <>
            <dt><Lencana />Bidan</dt>
            <dd>{b.pengguna?.nama ?? '-'}</dd>
          </>
        )}
        {b.catatan && (
          <>
            <dt><Lembar />Catatan</dt>
            <dd>{b.catatan}</dd>
          </>
        )}
      </dl>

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
            <dt>Lunas, {NAMA_METODE[b.metode_bayar!]}</dt>
            <dd>{tulisTanggal(b.tanggal_bayar, 'pendek')}</dd>
          </div>
        )}
      </dl>

      <AksiBooking key={b.id} booking={b} admin={admin} memuat={memuat} onBerubah={muatUlang} />

      {b.status_bayar === 'lunas' && b.status !== 'batal' && (
        <div className="tombol"><Link className="tombol-kedua" to="nota"><Cetak />Cetak atau kirim nota</Link></div>
      )}
      {admin && (
        <div className="tombol bawah-nota">
          <Link className="tombol-kedua" to="ubah"><Pensil />Ubah booking</Link>
          {b.status !== 'dipesan' && <Link className="tombol-kedua" to={`/booking/baru?pelanggan=${b.pelanggan_id}`}><Tambah />Booking lagi</Link>}
        </div>
      )}
    </>
  )
}
