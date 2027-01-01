import { useEffect, useRef, useState, type ReactNode } from 'react'
import { catatBayar, pesanGalat, tandaiStatus } from './aksi'
import { tulisTanggal, type Booking } from './booking'
import { CaraBayar } from './CaraBayar'
import { Centang, PanahKanan, Silang, Uang } from './Ikon'
import { Pilih } from './Pilih'
import { supabase } from './supabase'
import { hariIni, NAMA_METODE, rupiah, tagihan, type Metode } from './util'

type Hasil = PromiseLike<{ error: { code?: string } | null }>
type Aksi = 'selesai' | 'batal' | 'lunas' | 'dipesan' | 'koreksi' | 'belum'

type Prop = {
  booking: Booking
  admin: boolean
  /** Data terbaru sedang diambil, jadi tombol belum boleh dipakai. */
  memuat: boolean
  onBerubah: () => void
}

/** Tombol status dan pembayaran. Bidan lewat fungsi database, koreksi hanya admin. */
export function AksiBooking({ booking: b, admin, memuat, onBerubah }: Prop) {
  const [pesan, setPesan] = useState<{ teks: string; gagal: boolean } | null>(null)
  const [proses, setProses] = useState<Aksi | null>(null)
  const [yakin, setYakin] = useState<'batal' | 'belum' | null>(null)
  const [bayarDulu, setBayarDulu] = useState(false)
  const [metode, setMetode] = useState<Metode | ''>('')
  const wadah = useRef<HTMLElement>(null)

  const nama = b.pelanggan?.nama_ortu ?? 'ini'
  const jumlah = tagihan(b.booking_item, b.potongan, b.biaya_transport).total
  const total = rupiah(jumlah)
  const lunas = b.status_bayar === 'lunas'
  const sibuk = proses !== null || memuat

  async function jalankan(nama: Aksi, aksi: () => Hasil, berhasil: string) {
    setProses(nama)
    setPesan(null)
    const { error } = await aksi()
    setProses(null)
    setYakin(null)
    setBayarDulu(false)
    setMetode('')
    setPesan(error ? { teks: pesanGalat(error), gagal: true } : { teks: berhasil, gagal: false })
    onBerubah()
    // Tombol yang diketuk bisa hilang, jadi fokus dipindah agar tidak lepas ke awal halaman.
    wadah.current?.focus({ preventScroll: true })
  }

  function tutupKonfirmasi() {
    setYakin(null)
    wadah.current?.focus({ preventScroll: true })
  }

  const status = (s: 'selesai' | 'batal') => () => tandaiStatus(b.id, s)
  // `single` membuat perubahan yang tidak mengenai baris apa pun dianggap gagal.
  const ubah = (isi: object) => () => supabase.from('booking').update(isi).eq('id', b.id).select('id').single()
  const label = (aksi: Aksi, teks: string) => (proses === aksi ? 'Menyimpan…' : teks)

  const pembayaran = (
    <div className="kartu">
      <Pilih
        label={`Bayar ${total} lewat apa?`}
        opsi={[{ nilai: 'tunai', judul: 'Tunai' }, { nilai: 'qris', judul: 'QRIS' }, { nilai: 'transfer', judul: 'Transfer' }]}
        nilai={metode}
        onUbah={setMetode}
        disabled={sibuk}
      />
      {metode && metode !== 'tunai' && <CaraBayar key={metode} metode={metode} total={jumlah} booking={b} admin={admin} />}
      <button
        className="tagih"
        disabled={sibuk || !metode}
        onClick={() => metode && jalankan('lunas', () => catatBayar(b.id, metode), `Pembayaran ${total} tercatat lunas, ${NAMA_METODE[metode]}.`)}
      >
        {label('lunas', !metode ? 'Pilih cara bayar' : metode === 'tunai' ? 'Tandai lunas, tunai' : 'Uang sudah masuk, tandai lunas')}
      </button>
      {!admin && <p className="catatan">Setelah ditandai lunas, hanya admin yang bisa mengoreksi.</p>}
    </div>
  )

  return (
    <section className="aksi" ref={wadah} tabIndex={-1} aria-label="Status dan pembayaran">
      {/* Selalu ada di halaman supaya perubahan isinya dibacakan pembaca layar. */}
      <div>
        <div role="status">{pesan && !pesan.gagal && <p className="berhasil">{pesan.teks}</p>}</div>
        <div role="alert">{pesan?.gagal && <p className="galat">{pesan.teks}</p>}</div>
      </div>

      {b.status === 'batal' && lunas && yakin !== 'belum' && (
        <div className="peringatan">
          <p>
            Booking batal tetapi masih tercatat lunas.{' '}
            {admin ? 'Setelah uang dikembalikan, ubah pembayarannya jadi belum dibayar.' : 'Beri tahu admin.'}
          </p>
          {admin && <button className="kedua" disabled={sibuk} onClick={() => setYakin('belum')}>Jadikan belum dibayar</button>}
        </div>
      )}

      {yakin === 'batal' && (
        <Konfirmasi
          judul={`Batalkan booking ${nama}, ${b.jam_mulai.slice(0, 5)}?`}
          tombol={label('batal', 'Ya, batalkan')}
          sibuk={sibuk}
          onYa={() => jalankan('batal', status('batal'), 'Booking dibatalkan.')}
          onTidak={tutupKonfirmasi}
        >
          {lunas && `Booking ini sudah lunas ${total}. Uangnya perlu dikembalikan. `}
          {!admin && 'Hanya admin yang bisa mengembalikannya.'}
        </Konfirmasi>
      )}
      {yakin === 'belum' && (
        <Konfirmasi
          judul={`Jadikan ${total} belum dibayar?`}
          tombol={label('belum', 'Ya, belum dibayar')}
          sibuk={sibuk}
          onYa={() =>
            jalankan('belum', ubah({ status_bayar: 'belum', metode_bayar: null, tanggal_bayar: null }), 'Pembayaran diubah jadi belum dibayar.')
          }
          onTidak={tutupKonfirmasi}
        >
          Catatan {b.metode_bayar && NAMA_METODE[b.metode_bayar]} pada {b.tanggal_bayar && tulisTanggal(b.tanggal_bayar)} akan dihapus.
        </Konfirmasi>
      )}

      {!yakin && b.status === 'dipesan' && (
        <>
          {/* Bayar paling menonjol selama uangnya belum diterima. */}
          {!lunas && (bayarDulu ? pembayaran : (
            <button className="tagih" disabled={sibuk} onClick={() => setBayarDulu(true)}><Uang />Bayar {total}</button>
          ))}
          <button className={lunas ? undefined : 'kedua'} disabled={sibuk} onClick={() => jalankan('selesai', status('selesai'), 'Kunjungan ditandai selesai.')}>
            <Centang />
            {label('selesai', 'Tandai selesai')}
          </button>
          {!admin && <p className="catatan">Setelah ditandai selesai, hanya admin yang bisa mengembalikan.</p>}
          <div className="tombol">
            {!lunas && bayarDulu && (
              <button className="tautan" disabled={sibuk} onClick={() => setBayarDulu(false)}>Tutup pembayaran</button>
            )}
            <button className="tautan bahaya" disabled={sibuk} onClick={() => setYakin('batal')}><Silang />Batalkan booking</button>
          </div>
        </>
      )}

      {b.status === 'selesai' && !lunas && pembayaran}

      {admin && !yakin && (b.status !== 'dipesan' || lunas) && (
        // `key` menutup kembali bagian ini setelah status atau pembayaran berubah.
        <details key={`${b.status}|${b.status_bayar}|${b.metode_bayar}|${b.tanggal_bayar}`} className="koreksi">
          <summary><PanahKanan />Koreksi {[b.status !== 'dipesan' && 'status', lunas && 'pembayaran'].filter(Boolean).join(' atau ')}</summary>
          <div>
          {b.status !== 'dipesan' && (
            <button className="kedua" disabled={sibuk} onClick={() => jalankan('dipesan', ubah({ status: 'dipesan' }), 'Status dikembalikan ke dipesan.')}>
              {label('dipesan', 'Kembalikan ke dipesan')}
            </button>
          )}
          {lunas && (
            <KoreksiBayar
              booking={b}
              sibuk={sibuk}
              tombol={label('koreksi', 'Simpan pembayaran')}
              onSimpan={(isi) => jalankan('koreksi', ubah(isi), 'Pembayaran dikoreksi.')}
            />
          )}
          {lunas && b.status !== 'batal' && (
            <button className="tautan bahaya" disabled={sibuk} onClick={() => setYakin('belum')}>Jadikan belum dibayar</button>
          )}
          </div>
        </details>
      )}
    </section>
  )
}

type PropKonfirmasi = { judul: string; children: ReactNode; tombol: string; sibuk: boolean; onYa: () => void; onTidak: () => void }

function Konfirmasi({ judul, children, tombol, sibuk, onYa, onTidak }: PropKonfirmasi) {
  const tidak = useRef<HTMLButtonElement>(null)
  useEffect(() => tidak.current?.focus(), [])

  return (
    <div className="konfirmasi" role="group" aria-labelledby="judul-konfirmasi" aria-describedby="isi-konfirmasi">
      <strong id="judul-konfirmasi">{judul}</strong>
      <p id="isi-konfirmasi">{children}</p>
      <div className="dua">
        <button className="merah" disabled={sibuk} onClick={onYa}>{tombol}</button>
        <button className="kedua" ref={tidak} disabled={sibuk} onClick={onTidak}>Tidak jadi</button>
      </div>
    </div>
  )
}

type PropKoreksi = { booking: Booking; sibuk: boolean; tombol: string; onSimpan: (isi: { metode_bayar: Metode; tanggal_bayar: string }) => void }

function KoreksiBayar({ booking: b, sibuk, tombol, onSimpan }: PropKoreksi) {
  const [metode, setMetode] = useState<Metode>(b.metode_bayar!)
  const [tanggal, setTanggal] = useState(b.tanggal_bayar!)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSimpan({ metode_bayar: metode, tanggal_bayar: tanggal })
      }}
    >
      <div className="dua">
        <label>
          Metode
          <select value={metode} onChange={(e) => setMetode(e.target.value as Metode)}>
            <option value="tunai">Tunai</option>
            <option value="qris">QRIS</option>
            <option value="transfer">Transfer</option>
          </select>
        </label>
        <label>
          Uang diterima
          <input type="date" required max={hariIni()} value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </label>
      </div>
      <button type="submit" className="kedua" disabled={sibuk}>{tombol}</button>
    </form>
  )
}
