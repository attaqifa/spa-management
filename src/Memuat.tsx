/** Pengganti sementara selama data diambil, supaya halaman tidak melompat. */
export const Memuat = ({ baris = 3 }: { baris?: number }) => (
  <div className="kerangka" role="status" aria-label="Memuat">{Array.from({ length: baris }, (_, i) => <i key={i} />)}</div>
)
