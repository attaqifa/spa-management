import kaki from './aset/kaki.svg'
import nama from './aset/nama.svg'
import { tulisTanggal, type Booking } from './booking'
import { NAMA_METODE, nomorNota, rupiah, tagihan } from './util'

const LEBAR = 400
const TEPI = 28
const ISI = LEBAR - TEPI * 2
/** Kerapatan gambar, supaya tulisannya tetap tajam setelah dikecilkan WA. */
const SKALA = 2.5
const TEKS = '#17315c'
const REDUP = '#53627f'

async function muatGambar(src: string) {
  const g = new Image()
  g.src = src
  await g.decode()
  return g
}

/** Memecah teks menjadi baris yang muat. Kata yang terlalu panjang dipotong per huruf. */
function pecahBaris(c: CanvasRenderingContext2D, teks: string, lebar: number): string[] {
  const hasil: string[] = []
  for (const paragraf of teks.split('\n')) {
    let baris = ''
    for (const kata of paragraf.split(/\s+/)) {
      const coba = baris ? `${baris} ${kata}` : kata
      if (c.measureText(coba).width <= lebar) {
        baris = coba
        continue
      }
      if (baris) hasil.push(baris)
      baris = ''
      for (const huruf of kata) {
        if (baris && c.measureText(baris + huruf).width > lebar) {
          hasil.push(baris)
          baris = ''
        }
        baris += huruf
      }
    }
    hasil.push(baris)
  }
  return hasil
}

/** Nota sebagai PNG untuk dikirim lewat WA. Hanya untuk booking yang sudah lunas. */
export async function gambarNota(b: Booking, kepala: string): Promise<Blob> {
  const { layanan, total } = tagihan(b.booking_item, b.potongan, b.biaya_transport)
  const [gKaki, gNama] = await Promise.all([
    muatGambar(kaki),
    muatGambar(nama),
    ...[500, 700, 800].map((tebal) => document.fonts.load(`${tebal} 16px Nunito`)),
  ])
  const kanvas = document.createElement('canvas')
  const c = kanvas.getContext('2d')!

  // Tingginya baru diketahui setelah semua baris disusun, jadi digambar belakangan.
  const gambar: (() => void)[] = []
  let y = TEPI

  const huruf = (ukuran: number, tebal: number) => `${tebal} ${ukuran}px Nunito, system-ui, sans-serif`
  function tulis(teks: string, x: number, atas: number, font: string, warna: string, rata: CanvasTextAlign) {
    gambar.push(() => {
      c.font = font
      c.fillStyle = warna
      c.textAlign = rata
      c.fillText(teks, x, atas)
    })
  }
  function tengah(teks: string, font: string, warna: string) {
    c.font = font
    for (const t of pecahBaris(c, teks, ISI)) {
      tulis(t, LEBAR / 2, y + 16, font, warna, 'center')
      y += 21
    }
  }
  function baris(kiri: string, kanan: string, opsi: { kecil?: string; ukuran?: number; tebal?: number } = {}) {
    const { kecil, ukuran = 16, tebal = 500 } = opsi
    const tinggi = ukuran * 1.4
    const fontKiri = huruf(ukuran, tebal)
    const fontKanan = huruf(ukuran, Math.max(tebal, 700))
    c.font = fontKanan
    const bKanan = pecahBaris(c, kanan, ISI * 0.62)
    const lebarKanan = Math.max(...bKanan.map((t) => c.measureText(t).width))
    c.font = fontKiri
    const bKiri = pecahBaris(c, kiri, ISI - lebarKanan - 14)
    const awal = y
    bKanan.forEach((t, i) => tulis(t, LEBAR - TEPI, awal + ukuran + i * tinggi, fontKanan, TEKS, 'right'))
    for (const t of bKiri) {
      tulis(t, TEPI, y + ukuran, fontKiri, TEKS, 'left')
      y += tinggi
    }
    if (kecil) {
      const font = huruf(14, 500)
      c.font = font
      for (const t of pecahBaris(c, kecil, ISI - lebarKanan - 14)) {
        tulis(t, TEPI, y + 13, font, REDUP, 'left')
        y += 19
      }
    }
    y = Math.max(y, awal + bKanan.length * tinggi) + 5
  }
  function garis() {
    const di = y + 8
    gambar.push(() => {
      c.strokeStyle = '#b9c4d8'
      c.setLineDash([4, 4])
      c.beginPath()
      c.moveTo(TEPI, di)
      c.lineTo(LEBAR - TEPI, di)
      c.stroke()
    })
    y += 18
  }

  gambar.push(() => {
    c.drawImage(gKaki, LEBAR / 2 - 21, TEPI, 42, 42 * (70 / 66))
    c.drawImage(gNama, LEBAR / 2 - 74, TEPI + 50, 148, 148 * (140 / 519))
  })
  y += 98
  if (kepala) tengah(kepala, huruf(14, 500), REDUP)

  garis()
  baris('No.', nomorNota(b.nomor))
  baris('Dibayar', tulisTanggal(b.tanggal_bayar!, 'pendek'))
  baris('Kunjungan', tulisTanggal(b.tanggal, 'pendek'))
  baris('Pelanggan', b.pelanggan?.nama_ortu ?? '-')
  if (b.pengguna) baris('Bidan', b.pengguna.nama)

  garis()
  for (const i of b.booking_item) baris(i.nama_layanan, rupiah(i.harga), { kecil: i.anak?.nama })

  garis()
  if (b.potongan > 0 || b.biaya_transport > 0) baris('Subtotal', rupiah(layanan))
  if (b.potongan > 0) baris('Potongan', `−${rupiah(b.potongan)}`)
  if (b.biaya_transport > 0) baris('Transport', rupiah(b.biaya_transport))
  baris('Total', rupiah(total), { ukuran: 21, tebal: 800 })
  baris('Lunas', NAMA_METODE[b.metode_bayar!])

  y += 12
  tengah('Terima kasih atas kunjungannya', huruf(15, 500), TEKS)

  // Mengubah ukuran kanvas mengosongkan isinya dan semua pengaturannya.
  kanvas.width = LEBAR * SKALA
  kanvas.height = Math.ceil((y + TEPI - 6) * SKALA)
  c.scale(SKALA, SKALA)
  c.fillStyle = '#fff'
  c.fillRect(0, 0, LEBAR, kanvas.height)
  for (const g of gambar) g()

  return new Promise((ya, tidak) => kanvas.toBlob((isi) => (isi ? ya(isi) : tidak(new Error('Gambar nota kosong'))), 'image/png'))
}
