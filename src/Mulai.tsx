import { Link } from 'react-router-dom'
import { useData } from './data'
import { Centang, PanahKanan } from './Ikon'
import { Jejak } from './Jejak'
import { Kosong } from './Kosong'
import { supabase } from './supabase'

type Kesiapan = { booking: boolean; layanan: boolean; bidan: boolean }

/** Jadwal kosong untuk admin. Selama belum pernah ada booking, isinya langkah persiapan. */
export function Mulai() {
  const { data, galat } = useData<Kesiapan>(
    async () => {
      const booking = await supabase.from('booking').select('id').limit(1)
      if (booking.error) return { data: null, error: booking.error }
      if (booking.data.length > 0) return { data: { booking: true, layanan: true, bidan: true }, error: null }
      const [layanan, bidan] = await Promise.all([
        supabase.from('layanan').select('id').eq('aktif', true).limit(1),
        supabase.from('pengguna').select('id').eq('bisa_ditugaskan', true).eq('aktif', true).limit(1),
      ])
      const error = layanan.error ?? bidan.error
      if (error) return { data: null, error }
      return { data: { booking: false, layanan: layanan.data!.length > 0, bidan: bidan.data!.length > 0 }, error: null }
    },
    'mulai',
    true,
  )

  // Ditunggu dulu, supaya pesannya tidak berganti di depan mata.
  if (!data && !galat) return null
  if (!data || data.booking) {
    return (
      <Kosong hias={<Jejak />} judul="Belum ada booking">
        <p>Booking untuk tanggal ini akan tampil di sini, urut menurut jam.</p>
      </Kosong>
    )
  }

  const langkah = [
    { ke: '/layanan', judul: 'Isi layanan', isi: 'Nama, harga, dan durasi yang dipakai di setiap booking.', beres: data.layanan },
    { ke: '/bidan', judul: 'Siapkan bidan', isi: 'Buat akunnya, atau tugaskan diri Anda sendiri.', beres: data.bidan },
    { ke: '/booking/baru', judul: 'Buat booking pertama', isi: 'Data pelanggan dan anak bisa diisi sambil jalan.', beres: false },
  ]
  return (
    <section className="mulai" aria-labelledby="judul-mulai">
      <div>
        <Jejak />
        <h2 id="judul-mulai">Tiga langkah sampai booking pertama</h2>
      </div>
      <ol className="daftar">
        {langkah.map((l, i) => (
          <li key={l.ke}>
            <Link className={l.beres ? 'baris beres' : 'baris'} to={l.ke}>
              <b>{l.beres ? <Centang /> : i + 1}</b>
              <strong>{l.judul}{l.beres && <span className="tersembunyi"> (sudah)</span>}</strong>
              <span>{l.isi}</span>
              <PanahKanan />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
