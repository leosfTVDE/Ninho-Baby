import { useId } from 'react'
import { fetusSvgInner } from './fetusArt'

/**
 * Side profile of the mother with a round "window" into the womb.
 * The belly grows with the gestational week, and the window shows the baby's
 * real stage of development (cell → embryo → fetus → head-down at term).
 */
export function PregnancyIllustration({ week, className }: { week: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  const w = Math.max(1, Math.min(40, week))
  const p = Math.max(0, (w - 4) / 36) // 0..1
  const B = 4 + 38 * Math.pow(p, 1.15) // bump depth in px

  // Window into the womb: readable even in early weeks, grows with the bump.
  const r = 17 + 0.4 * B
  const cx = 92 + 0.55 * B
  const cy = 155

  const belly = `M94 50 C92 58 82 62 78 72 C72 90 74 110 72 128 C70 145 66 160 70 178 C74 196 80 210 82 240 L128 240 C126 222 120 206 116 194 C${116 + 1.25 * B} 186 ${110 + 1.25 * B} 124 110 116 C122 110 124 92 112 84 C106 78 106 66 106 52 Z`

  return (
    <svg viewBox="48 4 112 212" className={className} role="img" aria-hidden="true">
      <defs>
        <linearGradient id={`body${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".95" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity=".75" />
        </linearGradient>
      </defs>

      {/* hair bun + head */}
      <circle cx="83" cy="25" r="9" fill="#ffffff" fillOpacity=".8" />
      <circle cx="100" cy="34" r="17" fill={`url(#body${id})`} />
      {/* body */}
      <path d={belly} fill={`url(#body${id})`} />

      {/* womb window with the stage-accurate baby */}
      <circle cx={cx} cy={cy} r={r + 2.5} fill="#fde6da" opacity=".6" />
      <g className="animate-float">
        <svg x={cx - r} y={cy - r} width={r * 2} height={r * 2} viewBox="0 0 120 120" dangerouslySetInnerHTML={{ __html: fetusSvgInner(w) }} />
      </g>
    </svg>
  )
}
