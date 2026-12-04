import { useId } from 'react'

/**
 * Side profile of the mother with a "window" into the womb.
 * The belly bump, the womb and the baby all grow with the gestational week;
 * from ~30 weeks the baby turns head-down, as it usually does.
 */
export function PregnancyIllustration({ week, className }: { week: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  const w = Math.max(4, Math.min(40, week))
  const p = (w - 4) / 36 // 0..1
  const B = 4 + 38 * Math.pow(p, 1.15) // bump depth in px

  // Womb: grows with the bump, sits inside the belly.
  const cx = 95 + 0.55 * B
  const cy = 155
  const rx = 7 + 0.6 * B
  const ry = 8 + 0.66 * B
  // Baby: grows faster than the womb late in pregnancy (it gets cosy in there).
  const s = (Math.min(rx, ry) / 22) * (0.6 + 0.3 * p)
  const headDown = w >= 30
  const rot = headDown ? 165 : w >= 20 ? 20 : 0

  const belly = `M94 50 C92 58 82 62 78 72 C72 90 74 110 72 128 C70 145 66 160 70 178 C74 196 80 210 82 240 L128 240 C126 222 120 206 116 194 C${116 + 1.25 * B} 186 ${110 + 1.25 * B} 124 110 116 C122 110 124 92 112 84 C106 78 106 66 106 52 Z`

  return (
    <svg viewBox="48 4 112 212" className={className} role="img" aria-hidden="true">
      <defs>
        <radialGradient id={`womb${id}`} cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#fffaf6" />
          <stop offset="100%" stopColor="#fbe1d6" />
        </radialGradient>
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

      {/* womb window */}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#womb${id})`} stroke="#f4c3b1" strokeWidth="1.5" />

      {/* baby */}
      <g transform={`translate(${cx} ${cy + (headDown ? 2 : 0)}) rotate(${rot}) scale(${s})`}>
        <g className="animate-float">
          {/* body (bean) */}
          <path d="M3 -3 C15 -5 20 9 14 18 C8 26 -8 25 -13 16 C-17 8 -9 -1 3 -3 Z" fill="#f4b6a0" />
          {/* tucked leg */}
          <path d="M-11 15 C-5 25 9 25 15 15" fill="none" stroke="#efa58d" strokeWidth="2.2" strokeLinecap="round" />
          {/* head */}
          <circle cx="-1" cy="-11" r="11.5" fill="#f7c4b0" />
          {/* little hand near the face */}
          <circle cx="-9" cy="-1" r="3.2" fill="#f4b6a0" />
          {/* sleeping eye + cheek */}
          <path d={headDown ? "M-8 -10 Q-5.5 -12.5 -3 -10" : "M-8 -11 Q-5.5 -8.5 -3 -11"} fill="none" stroke="#a24a30" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="-5" cy="-6.5" r="2" fill="#e8957c" fillOpacity=".45" />
        </g>
      </g>
    </svg>
  )
}
