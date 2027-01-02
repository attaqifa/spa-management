import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAturanBayar } from './bayar'
import type { Booking } from './booking'
import { Gagal } from './Gagal'
import { Chat } from './Ikon'
import { KodeQr } from './KodeQr'
import { bacaQris, qrisNominal, rupiah } from './util'

type Prop = { metode: 'qris' | 'transfer'; total: number; booking: Booking; admin: boolean; onTampil: () => void }

/** Yang ditunjukkan ke pelanggan sebelum pembayaran ditandai lunas: kode QRIS atau nomor rekening. */
export function CaraBayar({ metode, total, booking: b, admin, onTampil }: Prop) {
  const { data, galat, muatUlang } = useAturanBayar()
  // Untuk aplikasi bank yang menolak kode dengan nominal.
  const [polos, setPolos] = useState(false)

  // Setelah isinya ada, karena sebelum itu halamannya belum cukup panjang untuk digulir.
  const siap = data !== null
  useEffect(() => {
    if (siap) onTampil()
    // `onTampil` sengaja tidak dipantau: fungsinya baru di setiap render.
  }, [siap])

  if (!data) return <div className="cara-bayar">{galat ? <Gagal pesan={galat} onUlang={muatUlang} /> : <p>Memuat…</p>}</div>

  const kosong = metode === 'qris' ? !data.qris : !data.no_rekening
  if (kosong) {
    return (
      <div className="cara-bayar">
        <p className="catatan">
          {metode === 'qris' ? 'Kode QRIS' : 'Nomor rekening'} belum diatur, jadi belum bisa ditampilkan di sini.{' '}
          {admin ? <Link to="/layanan">Atur di halaman Layanan</Link> : 'Minta admin mengisinya.'}
        </p>
      </div>
    )
  }

  if (metode === 'qris') {
    const toko = bacaQris(data.qris)
    return (
      <div className="cara-bayar">
        <KodeQr isi={polos ? data.qris : qrisNominal(data.qris, total)} label={`Kode QRIS ${rupiah(total)}`} />
        <strong>{rupiah(total)}</strong>
        {'nama' in toko && <span>QRIS {toko.nama}</span>}
        <p className="catatan">
          {polos ? `Minta pelanggan mengetik ${rupiah(total)}.` : 'Nominal terisi otomatis.'} Tunggu uangnya masuk di aplikasi BNI Merchant, jangan hanya dari layar pelanggan.
        </p>
        <button type="button" className="tautan" onClick={() => setPolos(!polos)}>
          {polos ? 'Pakai kode dengan nominal' : 'Kode ditolak? Tampilkan tanpa nominal'}
        </button>
      </div>
    )
  }

  const pesan = `Halo ${b.pelanggan?.nama_ortu}, total tagihan Bee Babyspa ${rupiah(total)}. Silakan transfer ke ${data.bank} ${data.no_rekening} atas nama ${data.nama_rekening}. Terima kasih.`
  return (
    <div className="cara-bayar">
      <span>{data.bank}</span>
      <strong>{data.no_rekening}</strong>
      <span>a.n. {data.nama_rekening}</span>
      <p className="catatan">Transfer {rupiah(total)}. Cek mutasi rekening sebelum menandai lunas.</p>
      {b.pelanggan?.no_wa && (
        <a className="tombol-kedua" href={`https://wa.me/${b.pelanggan.no_wa}?text=${encodeURIComponent(pesan)}`} target="_blank" rel="noreferrer">
          <Chat />Kirim rekening lewat WA
        </a>
      )}
    </div>
  )
}
