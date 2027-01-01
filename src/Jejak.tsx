import kaki from './aset/kaki.svg'

/**
 * Sepasang jejak kaki dari logo. `tiba` mencetaknya satu per satu saat semua pekerjaan beres,
 * `jalan` melangkah selama aplikasi dimuat. Hanya hiasan, artinya selalu tertulis di sebelahnya.
 */
export const Jejak = ({ gerak }: { gerak?: 'tiba' | 'jalan' }) => (
  <span className={gerak ? `jejak ${gerak}` : 'jejak'} aria-hidden="true">
    <img src={kaki} alt="" />
    <img src={kaki} alt="" />
  </span>
)
