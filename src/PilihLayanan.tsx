import { useState } from 'react'
import { Silang } from './Ikon'
import { Pilih } from './Pilih'
import { perKategori, rupiah, tulisLama } from './util'

export type BarisItem = { kunci: string; id?: string; anak_id: string; layanan_id: string }
type Layanan = { id: string; nama: string; kategori: string; harga: number; durasi_menit: number; aktif: boolean }
type Anak = { id: string; nama: string }

type Prop = {
  anak: Anak[]
  layanan: Layanan[]
  item: BarisItem[]
  onUbah: (item: BarisItem[]) => void
  /** Item semula saat mengubah booking, supaya harga lamanya tetap jika dicentang lagi. */
  semula: BarisItem[]
  rincian: (b: BarisItem) => { harga: number; durasi_menit: number } | undefined
}

/** Beberapa layanan sekaligus: pilih anaknya, lalu centang layanannya. */
export function PilihLayanan({ anak, layanan, item, onUbah, semula, rincian }: Prop) {
  const [anakId, setAnakId] = useState(item[0]?.anak_id ?? (anak.length === 1 ? anak[0].id : ''))
  const tampil = layanan.filter((l) => l.aktif || semula.some((i) => i.layanan_id === l.id))
  const kelompok = perKategori(tampil)
  const [kategori, setKategori] = useState(() => tampil.find((l) => l.id === item[0]?.layanan_id)?.kategori ?? kelompok[0]?.[0] ?? '')
  const isi = kelompok.find(([k]) => k === kategori)?.[1] ?? []

  // Pilihan di kategori atau anak lain tidak terlihat, jadi perlu didaftar lagi di bawahnya.
  const adaTersembunyi = kelompok.length > 1 || anak.length > 1

  const milik = (layananId: string) => item.filter((i) => i.anak_id === anakId && i.layanan_id === layananId)
  const baru = (layananId: string): BarisItem =>
    semula.find((i) => i.anak_id === anakId && i.layanan_id === layananId) ?? { kunci: crypto.randomUUID(), anak_id: anakId, layanan_id: layananId }

  function centang(layananId: string) {
    const ada = milik(layananId)
    onUbah(ada.length > 0 ? item.filter((i) => !ada.includes(i)) : [...item, baru(layananId)])
  }

  return (
    <section className="kartu" aria-label="Layanan">
      {anak.length > 1 && (
        <Pilih
          label="Untuk anak"
          opsi={anak.map((a) => {
            const n = item.filter((i) => i.anak_id === a.id).length
            return { nilai: a.id, judul: a.nama, ket: n ? `${n} layanan` : undefined }
          })}
          nilai={anakId}
          onUbah={setAnakId}
        />
      )}
      {anakId && (
        <fieldset className="pilih-layanan">
          <legend>Layanan <small>boleh lebih dari satu</small></legend>
          {kelompok.length > 1 && (
            <div className="keping" role="group" aria-label="Kategori layanan">
              {kelompok.map(([k, daftar]) => {
                const n = daftar.filter((l) => milik(l.id).length > 0).length
                return (
                  <button key={k} type="button" aria-pressed={k === kategori} onClick={() => setKategori(k)}>
                    {k || 'Lainnya'}{n > 0 && <small>{n}<span className="tersembunyi"> dipilih</span></small>}
                  </button>
                )
              })}
            </div>
          )}
          {isi.map((l) => {
            const r = rincian(milik(l.id)[0] ?? baru(l.id)) ?? l
            return (
              <label key={l.id}>
                <input type="checkbox" checked={milik(l.id).length > 0} onChange={() => centang(l.id)} />
                <span>{l.nama} <small>{tulisLama(r.durasi_menit)}</small></span>
                <b>{rupiah(r.harga)}</b>
              </label>
            )
          })}
        </fieldset>
      )}
      {item.length > (adaTersembunyi ? 0 : 1) && (
        <div className="dipilih">
          <strong>{item.length} layanan, total {tulisLama(item.reduce((n, i) => n + (rincian(i)?.durasi_menit ?? 0), 0))}</strong>
          {adaTersembunyi && <ul>
            {item.map((i) => {
              const nama = layanan.find((l) => l.id === i.layanan_id)?.nama
              const siapa = anak.find((a) => a.id === i.anak_id)?.nama
              return (
                <li key={i.kunci}>
                  <span>{nama}{anak.length > 1 && <small>, {siapa}</small>}</span>
                  <button type="button" className="tautan" aria-label={`Hapus ${nama} untuk ${siapa}`} onClick={() => onUbah(item.filter((x) => x !== i))}><Silang /></button>
                </li>
              )
            })}
          </ul>}
        </div>
      )}
    </section>
  )
}
