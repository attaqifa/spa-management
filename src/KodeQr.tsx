import qrcode from 'qrcode-generator'
import { useMemo } from 'react'

/** Kotak putih di tepinya wajib ada agar kamera mengenali kodenya. */
const TEPI = 4

export function KodeQr({ isi, label }: { isi: string; label: string }) {
  const { sisi, jalur } = useMemo(() => {
    const qr = qrcode(0, 'M')
    qr.addData(isi)
    qr.make()
    const n = qr.getModuleCount()
    let jalur = ''
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) jalur += `M${x + TEPI} ${y + TEPI}h1v1h-1z`
    return { sisi: n + TEPI * 2, jalur }
  }, [isi])

  return (
    <svg className="kode-qr" viewBox={`0 0 ${sisi} ${sisi}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <path fill="#fff" d={`M0 0h${sisi}v${sisi}H0z`} />
      <path fill="#000" d={jalur} />
    </svg>
  )
}
