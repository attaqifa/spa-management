import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import kaki from './aset/kaki.svg'
import nama from './aset/nama.svg'
import { useAturanBayar } from './bayar'
import { PILIH_BOOKING, tautanNota, tulisTanggal, type Booking } from './booking'
import { useData } from './data'
import { Gagal } from './Gagal'
import { Cetak, Chat } from './Ikon'
import { Kembali } from './Kembali'
import { Kosong } from './Kosong'
import { Memuat } from './Memuat'
import { supabase } from './supabase'
import { idSah, NAMA_METODE, nomorNota, rupiah, tagihan } from './util'

type Lebar = '58' | '80'
// Diingat per perangkat, karena printernya tersambung ke perangkat itu.
const KUNCI_LEBAR = 'lebar-nota'

/** Nota untuk printer struk. Bisa juga disimpan sebagai PDF atau dikirim lewat WA. */
export function Nota() {
  const { id = '' } = useParams()
  const { data, galat, muatUlang } = useData<Booking[]>(
    () => (idSah(id) ? supabase.from('booking').select(PILIH_BOOKING).eq('id', id) : Promise.resolve({ data: [], error: null })),
    id,
  )
  const aturan = useAturanBayar()
  const [lebar, setLebar] = useState<Lebar>(() => (localStorage.getItem(KUNCI_LEBAR) === '80' ? '80' : '58'))
  const kertas = useRef<HTMLElement>(null)
  const b = data?.[0]
  const siap = Boolean(b && aturan.data)

  // Kertas struk mengikuti panjang isinya, dan CSS tidak bisa menghitungnya sendiri.
  useEffect(() => {
    if (!siap) return
    const gaya = new CSSStyleSheet()
    let batal = false
    document.fonts.ready.then(() => {
      if (batal || !kertas.current) return
      const tinggi = Math.ceil((kertas.current.getBoundingClientRect().height / 96) * 25.4) + 2
      // Kertas yang lebih pendek dari lebarnya dianggap mendatar oleh sebagian printer.
      gaya.replaceSync(`@page { size: ${lebar}mm ${Math.max(tinggi, Number(lebar) + 1)}mm; margin: 0 }`)
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, gaya]
    })
    return () => {
      batal = true
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((g) => g !== gaya)
    }
  }, [siap, lebar, data, aturan.data])

  const kembali = <Kembali ke={`/booking/${id}`} />
  const gagal = galat || aturan.galat
  if (!data || !aturan.data) {
    return (
      <>
        <div className="pita">{kembali}</div>
        {gagal ? <Gagal pesan={gagal} onUlang={() => { muatUlang(); aturan.muatUlang() }} /> : <Memuat />}
      </>
    )
  }
  if (!b) return <><div className="pita">{kembali}</div><Kosong judul="Booking tidak ditemukan"><p>Tautannya mungkin salah, atau booking ini bukan untuk akun Anda.</p></Kosong></>
  if (b.status_bayar !== 'lunas' || b.status === 'batal') {
    return <><div className="pita">{kembali}</div><Kosong judul="Nota belum tersedia"><p>Nota hanya untuk booking yang sudah lunas dan tidak dibatalkan.</p></Kosong></>
  }

  const { layanan, total } = tagihan(b.booking_item, b.potongan, b.biaya_transport)

  function pilihLebar(l: Lebar) {
    localStorage.setItem(KUNCI_LEBAR, l)
    setLebar(l)
  }

  return (
    <>
      <div className="pita">
        {kembali}
        <div className="kepala">
          <h1>Nota</h1>
          <div className="ruas" role="group" aria-label="Lebar kertas">
            {(['58', '80'] as const).map((l) => <button key={l} aria-pressed={lebar === l} onClick={() => pilihLebar(l)}>{l} mm</button>)}
          </div>
        </div>
        <div className="tombol">
          <button onClick={() => window.print()}><Cetak />Cetak nota</button>
          {b.pelanggan?.no_wa && <a className="tombol-kedua" href={tautanNota(b)} target="_blank" rel="noreferrer"><Chat />Kirim lewat WA</a>}
        </div>
      </div>

      <article className={`nota nota-${lebar}`} ref={kertas} aria-label={`Nota ${nomorNota(b.nomor)}`}>
        <div className="nota-kepala">
          <img src={kaki} alt="" width="27" height="28" />
          <img className="nama" src={nama} alt="Bee Babyspa" width="100" height="27" />
          {aturan.data.kepala_nota && <p>{aturan.data.kepala_nota}</p>}
        </div>
        <dl>
          <div><dt>No.</dt><dd>{nomorNota(b.nomor)}</dd></div>
          <div><dt>Dibayar</dt><dd>{tulisTanggal(b.tanggal_bayar!, 'pendek')}</dd></div>
          <div><dt>Kunjungan</dt><dd>{tulisTanggal(b.tanggal, 'pendek')}</dd></div>
          <div><dt>Pelanggan</dt><dd>{b.pelanggan?.nama_ortu}</dd></div>
          {b.pengguna && <div><dt>Bidan</dt><dd>{b.pengguna.nama}</dd></div>}
        </dl>
        <dl>
          {b.booking_item.map((i) => (
            <div key={i.id}>
              <dt>{i.nama_layanan}{i.anak && <small>{i.anak.nama}</small>}</dt>
              <dd>{rupiah(i.harga)}</dd>
            </div>
          ))}
        </dl>
        <dl>
          {(b.potongan > 0 || b.biaya_transport > 0) && <div><dt>Subtotal</dt><dd>{rupiah(layanan)}</dd></div>}
          {b.potongan > 0 && <div><dt>Potongan</dt><dd>−{rupiah(b.potongan)}</dd></div>}
          {b.biaya_transport > 0 && <div><dt>Transport</dt><dd>{rupiah(b.biaya_transport)}</dd></div>}
          <div className="nota-total"><dt>Total</dt><dd>{rupiah(total)}</dd></div>
          <div><dt>Lunas</dt><dd>{NAMA_METODE[b.metode_bayar!]}</dd></div>
        </dl>
        <p className="nota-kaki">Terima kasih atas kunjungannya</p>
      </article>
    </>
  )
}
