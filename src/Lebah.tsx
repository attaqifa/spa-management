/** Lebah dari logo beserta titik-titik jejak terbangnya. Hanya hiasan. */
export const Lebah = () => (
  <svg className="lebah" viewBox="0 0 112 44" width="112" height="44" fill="none" stroke="#17315c" strokeLinecap="round" aria-hidden="true">
    <path className="lintasan" d="M4 34C26 42 52 42 72 30" strokeWidth="2.4" strokeDasharray="0.1 6.5" />
    <g className="terbang">
      <g transform="translate(90 26) rotate(-14) scale(0.56)">
        <g className="sayap" fill="#cfe3fb" strokeWidth="3.4">
          <ellipse cx="-9" cy="-25" rx="10" ry="16" transform="rotate(-22 -9 -25)" />
          <ellipse cx="9" cy="-24" rx="9" ry="14" transform="rotate(20 9 -24)" />
        </g>
        <ellipse rx="29" ry="20" fill="#ffc72c" strokeWidth="3.4" />
        <path d="M-14 -16Q-19 0-14 16M1 -18.500Q-4 0 1 18.500" strokeWidth="7" strokeLinecap="butt" />
        <path d="M18 -16Q20 -26 27 -28M24 -11Q29 -19 36 -19M15 6Q19 10 23 5" strokeWidth="3" />
        <circle cx="16" cy="-3" r="2.7" fill="#17315c" stroke="none" />
      </g>
    </g>
  </svg>
)
