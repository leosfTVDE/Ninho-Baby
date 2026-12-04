/**
 * Stage-by-stage fetal illustrations (original vector art, 120×120 box).
 * Weeks are gestational (counted from the last period, like the due date).
 * Kept as static SVG markup so it can be rendered by React or inspected in tests.
 */

const SKIN_LINE = '#d47a5c'

export const FETUS_DEFS = `
<radialGradient id="nf-sac" cx="42%" cy="38%" r="70%">
  <stop offset="0" stop-color="#fffaf5"/><stop offset=".65" stop-color="#fde6da"/><stop offset="1" stop-color="#f6c2ab"/>
</radialGradient>
<clipPath id="nf-clip"><circle cx="60" cy="60" r="57"/></clipPath>
<radialGradient id="nf-skin" cx="38%" cy="32%" r="75%">
  <stop offset="0" stop-color="#ffe4d2"/><stop offset=".55" stop-color="#f7b999"/><stop offset="1" stop-color="#df8a69"/>
</radialGradient>
<linearGradient id="nf-limb" gradientUnits="userSpaceOnUse" x1="25" y1="15" x2="95" y2="110">
  <stop offset="0" stop-color="#fcd0b8"/><stop offset="1" stop-color="#eb9f80"/>
</linearGradient>
<radialGradient id="nf-zona" cx="40%" cy="35%" r="70%">
  <stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".75" stop-color="#fde3d6" stop-opacity=".9"/><stop offset="1" stop-color="#f4b7a0" stop-opacity=".9"/>
</radialGradient>
<radialGradient id="nf-cell" cx="35%" cy="30%" r="75%">
  <stop offset="0" stop-color="#fff0e6"/><stop offset=".6" stop-color="#f9bfa2"/><stop offset="1" stop-color="#e4876a"/>
</radialGradient>
`

/** Limb drawn as a rounded stroke with an outline underneath. */
const limb = (d: string, w: number) =>
  `<path d="${d}" fill="none" stroke="${SKIN_LINE}" stroke-opacity=".55" stroke-width="${w + 1.6}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="url(#nf-limb)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`

const blob = (d: string) => `<path d="${d}" fill="url(#nf-skin)" stroke="${SKIN_LINE}" stroke-opacity=".5" stroke-width=".9"/>`
const cord = (d: string, w = 4.5) =>
  `<path d="${d}" fill="none" stroke="#d9586d" stroke-width="${w + 1.2}" stroke-linecap="round"/>` +
  `<path d="${d}" fill="none" stroke="#ee8496" stroke-width="${w}" stroke-linecap="round"/>` +
  `<path d="${d}" fill="none" stroke="#fbc3cc" stroke-width="${w * 0.3}" stroke-linecap="round" stroke-dasharray="3 4" opacity=".9"/>`
const closedEye = (x: number, y: number, s = 1, flip = false) =>
  `<path d="M${x - 3.2 * s} ${y} Q${x} ${y + (flip ? -2.6 : 2.6) * s} ${x + 3.2 * s} ${y}" fill="none" stroke="#8a3d2a" stroke-width="${1.1 * s}" stroke-linecap="round"/>`
const shine = (x: number, y: number, rx: number, ry: number) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".45"/>`

// ——— Stage 0: fertilised egg (weeks 1–2) ———
const zygote = `
<circle cx="60" cy="60" r="40" fill="url(#nf-zona)" stroke="#f0ad94" stroke-width="1.4"/>
<circle cx="60" cy="60" r="27" fill="url(#nf-cell)"/>
<circle cx="56" cy="57" r="9" fill="#e07058" opacity=".75"/>
<circle cx="56" cy="57" r="4" fill="#c4533d" opacity=".55"/>
${shine(50, 47, 6, 3.5)}
<circle cx="90" cy="38" r="4" fill="url(#nf-cell)"/>
`

// ——— Stage 1: morula / blastocyst (weeks 3–4) ———
const blastocyst = (() => {
  const cells: string[] = []
  const put = (x: number, y: number, r: number) => cells.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="url(#nf-cell)" stroke="#e48a6d" stroke-opacity=".5" stroke-width=".6"/>`)
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; put(60 + Math.cos(a) * 24, 60 + Math.sin(a) * 24, 7.6) }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5; put(60 + Math.cos(a) * 12, 60 + Math.sin(a) * 12, 7.2) }
  put(60, 60, 7)
  return `<circle cx="60" cy="60" r="40" fill="url(#nf-zona)" stroke="#f0ad94" stroke-width="1.4"/>${cells.join('')}${shine(46, 42, 9, 4.5)}`
})()

// ——— Stage 2: C-shaped embryo with tail (weeks 5–6) ———
const embryoC = `
<g transform="translate(4 2)">
${blob('M58 20 C77 19 86 37 82 56 C79 72 71 85 60 92 C54 96 47 97 46 92 C45 88 50 87 54 85 C60 80 63 74 62 68 C61 63 55 63 51 59 C45 54 40 47 41 39 C42 28 49 20 58 20 Z')}
<ellipse cx="51" cy="61" rx="6" ry="5.5" fill="#ec8f78" opacity=".8"/>
<path d="M50 46 q-3 2 -2 5 M54 49 q-3 2 -2 5" fill="none" stroke="${SKIN_LINE}" stroke-width="1" opacity=".6"/>
<ellipse cx="68" cy="68" rx="4" ry="2.6" fill="url(#nf-limb)" stroke="${SKIN_LINE}" stroke-opacity=".5" stroke-width=".6" transform="rotate(40 68 68)"/>
<circle cx="50" cy="35" r="3" fill="#6b2d20" opacity=".75"/>
<path d="M66 26 C78 30 82 46 79 58" fill="none" stroke="#fff" stroke-width="2" opacity=".35" stroke-linecap="round"/>
${shine(56, 27, 6, 3)}
</g>`

// ——— Stage 3: embryo with paddle limbs (weeks 7–8) ———
const embryoLimbs = `
${cord('M54 80 C44 88 40 98 30 104 C24 108 18 106 14 112', 4)}
${blob('M75 50 C88 60 89 81 75 92 C66 99 54 96 51 87 C48 78 52 68 47 59 Z')}
<circle cx="61" cy="40" r="23" fill="url(#nf-skin)" stroke="${SKIN_LINE}" stroke-opacity=".5" stroke-width=".9"/>
${limb('M72 88 C66 94 60 96 55 96', 6.5)}
<ellipse cx="53" cy="96" rx="4.6" ry="3.6" fill="url(#nf-limb)" stroke="${SKIN_LINE}" stroke-opacity=".5" stroke-width=".7"/>
${limb('M63 64 C58 70 52 72 47 70', 6)}
<ellipse cx="45" cy="69" rx="4.5" ry="4" fill="url(#nf-limb)" stroke="${SKIN_LINE}" stroke-opacity=".5" stroke-width=".7"/>
<path d="M78 92 q4 3 3 7" fill="none" stroke="url(#nf-limb)" stroke-width="3.5" stroke-linecap="round"/>
<circle cx="48" cy="40" r="4.2" fill="#5a2519" opacity=".8"/><circle cx="47" cy="39" r="1.2" fill="#fff" opacity=".7"/>
<path d="M66 44 q4 -1 4 4 q0 4 -4 4" fill="none" stroke="${SKIN_LINE}" stroke-width="1.2" opacity=".7"/>
${shine(56, 27, 8, 4)}
`

/**
 * Curled fetus, facing left. `hr` = head radius (proportions change a lot:
 * the head is ~half the body at 10 weeks and ~1/4 at term). `chub` fattens limbs.
 */
function fetus({ hr, chub, headDown = false, thumb = false }: { hr: number; chub: number; headDown?: boolean; thumb?: boolean }) {
  const hx = 56, hy = 22 + hr // head centre
  const w = (n: number) => n * chub
  const E = (cx: number, cy: number, rx: number, ry: number, rot: number, far = false, fill = 'nf-limb') =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="url(#${fill})" stroke="${SKIN_LINE}" stroke-opacity=".5" stroke-width=".8"${far ? ' opacity=".8"' : ''}/>`
  const art = `
${cord('M52 84 C40 92 30 92 24 100 C19 106 22 112 18 118', 4.2)}
${E(62, 80, w(16), w(8), -28, true, 'nf-skin')}
${blob(`M${hx + hr * 0.5} ${hy + hr * 0.8} C${hx + hr + 14} ${hy + hr + 2} 92 ${70 + (1 - chub) * 4} 88 86 C85 98 74 104 64 102 C56 100 52 94 51 86 C50 ${hy + hr + 16} ${hx - hr * 0.2} ${hy + hr + 6} ${hx - hr * 0.3} ${hy + hr * 0.85} Z`)}
${E(64, 87, w(17), w(9.5), -22, false, 'nf-skin')}
${E(47, 88, w(5.5), w(11.5), -8)}
${E(53, 100, w(6.5), w(3.8), 8)}
<ellipse cx="${hx + 3}" cy="${hy + hr * 0.72}" rx="${hr * 0.85}" ry="${hr * 0.4}" fill="#b8573c" opacity=".22"/>
<circle cx="${hx}" cy="${hy}" r="${hr}" fill="url(#nf-skin)" stroke="${SKIN_LINE}" stroke-opacity=".5" stroke-width=".9"/>
<path d="M${hx - hr * 0.92} ${hy + hr * 0.1} q${-hr * 0.16} ${hr * 0.16} ${hr * 0.02} ${hr * 0.3}" fill="url(#nf-skin)" stroke="${SKIN_LINE}" stroke-opacity=".6" stroke-width=".9"/>
${closedEye(hx - hr * 0.5, hy - hr * 0.02, hr / 16, headDown)}
<path d="M${hx - hr * 0.72} ${hy + hr * 0.55} q${hr * 0.12} ${hr * 0.06} ${hr * 0.22} 0" fill="none" stroke="#b5614a" stroke-width=".9" stroke-linecap="round"/>
<ellipse cx="${hx - hr * 0.42}" cy="${hy + hr * 0.32}" rx="${hr * 0.16}" ry="${hr * 0.1}" fill="#ee8f7c" opacity=".35"/>
<path d="M${hx + hr * 0.25} ${hy + hr * 0.02} q${hr * 0.22} ${-hr * 0.06} ${hr * 0.24} ${hr * 0.22} q0 ${hr * 0.2} ${-hr * 0.2} ${hr * 0.22}" fill="none" stroke="${SKIN_LINE}" stroke-width="1" opacity=".75"/>
${limb(`M${hx + hr * 0.3} ${hy + hr + 4} C${hx + hr * 0.1} ${hy + hr + 14} ${hx - 6} ${hy + hr + 16} ${hx - hr * 0.6} ${thumb ? hy + hr * 0.5 : hy + hr + 8}`, w(7))}
<circle cx="${hx - hr * 0.62}" cy="${thumb ? hy + hr * 0.48 : hy + hr + 8}" r="${w(4.2)}" fill="url(#nf-limb)" stroke="${SKIN_LINE}" stroke-opacity=".5" stroke-width=".7"/>
${shine(hx - hr * 0.3, hy - hr * 0.55, hr * 0.35, hr * 0.18)}
`
  return headDown ? `<g transform="rotate(168 62 62)">${art}</g>` : art
}

export interface FetusStage {
  id: string
  /** First gestational week this drawing applies to. */
  from: number
  svg: string
}

export const FETUS_STAGES: FetusStage[] = [
  { id: 'zygote', from: 0, svg: zygote },
  { id: 'blastocyst', from: 3, svg: blastocyst },
  { id: 'embryo', from: 5, svg: embryoC },
  { id: 'limbs', from: 7, svg: embryoLimbs },
  { id: 'fetus', from: 9, svg: fetus({ hr: 21, chub: 0.85 }) },
  { id: 'growing', from: 14, svg: fetus({ hr: 18, chub: 0.95, thumb: true }) },
  { id: 'chubby', from: 22, svg: fetus({ hr: 17.5, chub: 1.15, thumb: true }) },
  { id: 'headdown', from: 30, svg: fetus({ hr: 17.5, chub: 1.3, headDown: true }) },
]

export function stageForWeek(week: number): FetusStage {
  let s = FETUS_STAGES[0]
  for (const st of FETUS_STAGES) if (st.from <= week) s = st
  return s
}

/** Self-contained SVG markup (defs + amniotic sac + stage art), 120×120. */
export function fetusSvgInner(week: number, sac = true) {
  return `<defs>${FETUS_DEFS}</defs>${sac ? '<circle cx="60" cy="60" r="58" fill="url(#nf-sac)" stroke="#f4c3b1" stroke-width="1.5"/>' : ''}<g clip-path="url(#nf-clip)">${stageForWeek(week).svg}</g>${sac ? '<path d="M22 44 A42 42 0 0 1 52 16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/><circle cx="60" cy="60" r="57" fill="none" stroke="#fff" stroke-width="1" opacity=".5"/>' : ''}`
}
