/** Downscale a camera photo on device (fast upload, small IndexedDB footprint). */
export async function resizeImage(file: Blob, max = 768, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * scale)
  const h = Math.round(bmp.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('encode'))), 'image/jpeg', quality))
}

export async function blobToBase64(b: Blob): Promise<string> {
  const buf = new Uint8Array(await b.arrayBuffer())
  let s = ''
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(s)
}

/**
 * On-device dominant color (center-weighted, ignores near-white/grey background).
 * Works offline and instantly; the AI result refines it when available.
 */
export async function dominantColor(file: Blob): Promise<string> {
  const bmp = await createImageBitmap(file)
  const S = 48
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  // crop the central 60% where the garment usually is
  const cw = bmp.width * 0.6
  const ch = bmp.height * 0.6
  ctx.drawImage(bmp, (bmp.width - cw) / 2, (bmp.height - ch) / 2, cw, ch, 0, 0, S, S)
  bmp.close()
  const { data } = ctx.getImageData(0, 0, S, S)
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>()
  let fallback = { n: 0, r: 0, g: 0, b: 0 }
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2]
    fallback = { n: fallback.n + 1, r: fallback.r + r, g: fallback.g + g, b: fallback.b + b }
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    const sat = max === 0 ? 0 : (max - min) / max
    if (max > 235 && sat < 0.08) continue // background-ish white
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)
    const e = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
    // favor saturated pixels: garments are usually more colorful than backgrounds
    const w = 1 + sat * 2
    buckets.set(key, { n: e.n + w, r: e.r + r * w, g: e.g + g * w, b: e.b + b * w })
  }
  const best = [...buckets.values()].sort((a, b) => b.n - a.n)[0] ?? fallback
  const hex = (v: number) => Math.round(v / best.n).toString(16).padStart(2, '0')
  return `#${hex(best.r)}${hex(best.g)}${hex(best.b)}`
}

/** Nearest named color among a small palette (key used for i18n). */
const PALETTE: [string, [number, number, number]][] = [
  ['white', [245, 245, 240]], ['cream', [240, 228, 205]], ['grey', [150, 150, 150]], ['black', [30, 30, 30]],
  ['pink', [240, 170, 190]], ['red', [200, 40, 50]], ['orange', [240, 140, 60]], ['yellow', [245, 215, 90]],
  ['green', [110, 170, 110]], ['mint', [170, 225, 200]], ['blue', [70, 120, 200]], ['lightblue', [160, 200, 235]],
  ['navy', [30, 45, 90]], ['purple', [140, 100, 180]], ['lilac', [200, 180, 225]], ['brown', [130, 90, 60]], ['beige', [215, 195, 165]],
]

export function nearestColorName(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  let best = PALETTE[0][0], d = Infinity
  for (const [name, p] of PALETTE) {
    const dd = (p[0] - rgb[0]) ** 2 * 0.3 + (p[1] - rgb[1]) ** 2 * 0.59 + (p[2] - rgb[2]) ** 2 * 0.11
    if (dd < d) { d = dd; best = name }
  }
  return best
}
export const COLOR_KEYS = PALETTE.map(([k]) => k)
