/** Pengganti halaman jika tampilannya gagal, supaya tidak berakhir di layar galat bawaan. */
export const Rusak = () => (
  <main className="tengah">
    <h1>Halaman ini gagal ditampilkan</h1>
    <p>Muat ulang dulu. Kalau masih gagal, mulai lagi dari Jadwal.</p>
    <div className="tombol">
      <button onClick={() => location.reload()}>Muat ulang</button>
      {/* Bukan Link: seluruh aplikasi perlu dimulai dari awal. */}
      <a className="tombol-kedua" href="/">Buka Jadwal</a>
    </div>
  </main>
)
