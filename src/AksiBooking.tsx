import { useEffect, useRef, useState, type ReactNode } from 'react'
import { catatBayar, pesanGalat, tandaiStatus, urungkanSelesai } from './aksi'
import { batasUrung, tulisTanggal, type Booking } from './booking'
import { CaraBayar } from './CaraBayar'
import { Centang, PanahKanan, Silang, Uang } from './Ikon'
import { Pilih } from './Pilih'
import { supabase } from './supabase'
import { hariIni, jamSekarang, NAMA_METODE, rupiah, tagihan, type Metode } from './util'

type Hasil = PromiseLike<{ error: { code?: string; message?: string } | null }>
type Aksi = 'selesai' | 'batal' | 'lunas' | 'dipesan' | 'koreksi' | 'belum'

type Prop = {
  booking: Booking
  admin: boolean
  /** Jam kunjungannya belum tiba. */
  belumMulai: boolean
  /** Data terbaru sedang diambil, jadi tombol belum boleh dipakai. */
  memuat: boolean
  onBerubah: () => void
}

/** Tombol status dan pembayaran. Bidan lewat fungsi database, koreksi hanya admin. */
export function AksiBooking({ booking: b, admin, belumMulai, memuat, onBerubah }: Prop) {
  const [pesan, setPesan] = useState<{ teks: string; gagal: boolean; urung?: boolean } | null>(null)
  const [proses, setProses] = useState<Aksi | null>(null)
  const [yakin, setYakin] = useState<'batal' | 'belum' | 'selesai' | null>(null)
  const [bayarDulu, setBayarDulu] = useState(false)
  const [metode, setMetode] = useState<Metode | ''>('')
  const wadah = useRef<HTMLElement>(null)
  const kartuBayar = useRef<HTMLDivElement>(null)

  const nama = b.pelanggan?.nama_ortu ?? 'ini'
  const jumlah = tagihan(b.booking_item, b.potongan, b.biaya_transport).total
  const total = rupiah(jumlah)
  const lunas = b.status_bayar === 'lunas'
  // Admin selalu bisa lewat Koreksi, jadi batas ini hanya untuk bidan.
  const batas = admin ? null : batasUrung(b)
  const sibuk = proses !== null || memuat

  async function jalankan(nama: Aksi, aksi: () => Hasil, berhasil: string, urung = false) {
    setProses(nama)
    setPesan(null)
    const { error } = await aksi()
    setProses(null)
    setYakin(null)
    setBayarDulu(false)
    setMetode('')
    setPesan(error ? { teks: pesanGalat(error), gagal: true } : { teks: berhasil, gagal: false, urung })
    onBerubah()
    // Tombol yang diketuk bisa hilang, jadi fokus dipindah agar tidak lepas ke awal halaman.
    wadah.current?.focus({ preventScroll: true })
  }

  function tutupKonfirmasi() {
    setYakin(null)
    wadah.current?.focus({ preventScroll: true })
  }

  /** Di HP kartu dan kode QR-nya muncul di bawah layar, jadi dibawa ke atas. */
  function tampilkanBayar() {
    const halus = !matchMedia('(prefers-reduced-motion: reduce)').matches
    kartuBayar.current?.scrollIntoView({ block: 'start', behavior: halus ? 'smooth' : 'auto' })
  }

  // Tombol yang membukanya hilang, jadi fokusnya pindah ke kartu pembayaran.
  useEffect(() => {
    if (!bayarDulu) return
    kartuBayar.current?.focus({ preventScroll: true })
    tampilkanBayar()
  }, [bayarDulu])

  function tutupBayar() {
    setBayarDulu(false)
    setMetode('')
    wadah.current?.focus({ preventScroll: true })
  }

  const selesaikan = () => jalankan('selesai', status('selesai'), 'Kunjungan ditandai selesai.', admin)

  const status = (s: 'selesai' | 'batal') => () => tandaiStatus(b.id, s)
  // `single` membuat perubahan yang tidak mengenai baris apa pun dianggap gagal.
  const ubah = (isi: object) => () => supabase.from('booking').update(isi).eq('id', b.id).select('id').single()
  const label = (aksi: Aksi, teks: string) => (proses === aksi ? 'Menyimpan…' : teks)

  const pembayaran = (
    <div className="kartu bayar" ref={kartuBayar} tabIndex={-1} role="group" aria-label="Pembayaran">
      <Pilih
        label={`Bayar ${total} lewat apa?`}
        opsi={[{ nilai: 'tunai', judul: 'Tunai' }, { nilai: 'qris', judul: 'QRIS' }, { nilai: 'transfer', judul: 'Transfer' }]}
        nilai={metode}
        onUbah={setMetode}
        disabled={sibuk}
      />
      {metode && metode !== 'tunai' && <CaraBayar key={metode} metode={metode} total={jumlah} booking={b} admin={admin} onTampil={tampilkanBayar} />}
      <button
        className="tagih"
        disabled={sibuk || !metode}
        onClick={() => metode && jalankan('lunas', () => catatBayar(b.id, metode), `Pembayaran ${total} tercatat lunas, ${NAMA_METODE[metode]}.`)}
      >
        {label('lunas', !metode ? 'Pilih cara bayar' : metode === 'tunai' ? 'Tandai lunas, tunai' : 'Uang sudah masuk, tandai lunas')}
      </button>
      {!admin && <p className="catatan">Setelah ditandai lunas, hanya admin yang bisa mengoreksi.</p>}
      {b.status === 'dipesan' && <button className="tautan" disabled={sibuk} onClick={tutupBayar}>Tutup pembayaran</button>}
    </div>
  )

  return (
    <section className="aksi" ref={wadah} tabIndex={-1} aria-label="Status dan pembayaran">
      {/* Selalu ada di halaman supaya perubahan isinya dibacakan pembaca layar. */}
      <div className="hasil">
        <div role="status">{pesan && !pesan.gagal && <p className="berhasil">{pesan.teks}</p>}</div>
        {pesan?.urung && b.status === 'selesai' && !yakin && (
          <button className="kedua" disabled={sibuk} onClick={() => jalankan('dipesan', ubah({ status: 'dipesan' }), 'Status dikembalikan ke dipesan.')}>
            {label('dipesan', 'Urungkan')}
          </button>
        )}
        <div role="alert">{pesan?.gagal && <p className="galat">{pesan.teks}</p>}</div>
      </div>

      {batas && (
        <div className="hasil">
          <p className="catatan">Salah ketuk? Selesai bisa diurungkan sampai {jamSekarang(batas)}.</p>
          <button className="kedua" disabled={sibuk} onClick={() => jalankan('dipesan', () => urungkanSelesai(b.id), 'Status dikembalikan ke dipesan.')}>
            {label('dipesan', 'Urungkan')}
          </button>
        </div>
      )}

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
          {admin ? 'Masih bisa dikembalikan lewat Koreksi.' : 'Hanya admin yang bisa mengembalikannya.'}
        </Konfirmasi>
      )}
      {yakin === 'selesai' && b.status === 'dipesan' && (
        <Konfirmasi
          judul="Kunjungan belum mulai. Tetap tandai selesai?"
          tombol={label('selesai', 'Ya, selesai')}
          biasa
          sibuk={sibuk}
          onYa={selesaikan}
          onTidak={tutupKonfirmasi}
        >
          Jadwalnya {tulisTanggal(b.tanggal, 'hari')} pukul {b.jam_mulai.slice(0, 5)}.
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
          {/* Tanpa DP, jadi bayar dan selesai baru menonjol saat jam kunjungan tiba. Sebelum itu yang utama pengingat di atas. */}
          {!lunas && (bayarDulu ? pembayaran : (
            <button className={belumMulai ? 'kedua' : 'tagih'} disabled={sibuk} onClick={() => setBayarDulu(true)}><Uang />Bayar {total}</button>
          ))}
          {!belumMulai && (
            <button className={lunas ? undefined : 'kedua'} disabled={sibuk} onClick={selesaikan}>
              <Centang />
              {label('selesai', 'Tandai selesai')}
            </button>
          )}
          <div className="tombol">
            {belumMulai && <button className="tautan" disabled={sibuk} onClick={() => setYakin('selesai')}><Centang />Tandai selesai</button>}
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

type PropKonfirmasi = { judul: string; children: ReactNode; tombol: string; biasa?: boolean; sibuk: boolean; onYa: () => void; onTidak: () => void }

function Konfirmasi({ judul, children, tombol, biasa, sibuk, onYa, onTidak }: PropKonfirmasi) {
  const tidak = useRef<HTMLButtonElement>(null)
  useEffect(() => tidak.current?.focus(), [])

  return (
    <div className={biasa ? 'konfirmasi biasa' : 'konfirmasi'} role="group" aria-labelledby="judul-konfirmasi" aria-describedby="isi-konfirmasi">
      <strong id="judul-konfirmasi">{judul}</strong>
      <p id="isi-konfirmasi">{children}</p>
      <div className="dua">
        <button className={biasa ? undefined : 'merah'} disabled={sibuk} onClick={onYa}>{tombol}</button>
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
