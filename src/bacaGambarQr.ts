/** Membaca isi kode QR dari foto atau tangkapan layar, di perangkat ini saja. Null jika tidak terbaca. */
export async function bacaGambarQr(berkas: Blob): Promise<string | null> {
  const { default: jsQR } = await import('jsqr')
  const gambar = await createImageBitmap(berkas)
  const kanvas = document.createElement('canvas')
  const ctx = kanvas.getContext('2d', { willReadFrequently: true })!
  // Foto besar kadang hanya terbaca setelah dikecilkan, dan sebaliknya.
  for (const batas of [1000, 1800, 600]) {
    const skala = Math.min(1, batas / Math.max(gambar.width, gambar.height))
    kanvas.width = Math.max(1, Math.round(gambar.width * skala))
    kanvas.height = Math.max(1, Math.round(gambar.height * skala))
    // PNG transparan dianggap berlatar putih.
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, kanvas.width, kanvas.height)
    ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height)
    const { data, width, height } = ctx.getImageData(0, 0, kanvas.width, kanvas.height)
    const hasil = jsQR(data, width, height)
    if (hasil?.data) return hasil.data
  }
  return null
}
