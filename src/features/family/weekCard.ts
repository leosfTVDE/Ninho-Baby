/** Draws the weekly family card (1080×1080 PNG) used in the WhatsApp share. */
export interface CardContent {
  fetusSrc?: string
  kicker: string
  title: string
  line: string
  note?: string
  footer: string
}

const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const i = new Image()
  i.onload = () => res(i)
  i.onerror = rej
  i.src = src
})

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w } else cur = test
  }
  if (cur) lines.push(cur)
  return lines
}

export async function renderWeekCard(c: CardContent): Promise<Blob> {
  const S = 1080
  const cv = document.createElement('canvas')
  cv.width = S; cv.height = S
  const ctx = cv.getContext('2d')!
  const serif = '"Fraunces Variable", Fraunces, Georgia, serif'
  const sans = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
  await Promise.all([document.fonts?.load(`600 96px ${serif}`), document.fonts?.load(`italic 500 40px ${serif}`)]).catch(() => {})

  const g = ctx.createRadialGradient(S * 0.85, 0, 50, S * 0.6, S * 0.4, S * 1.1)
  g.addColorStop(0, '#f4b39c'); g.addColorStop(0.45, '#e07a5f'); g.addColorStop(1, '#b9553a')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, S, S)
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.beginPath(); ctx.arc(-40, S + 40, 330, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(S + 30, -30, 230, 0, Math.PI * 2); ctx.fill()

  let y = 90
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.font = `700 30px ${sans}`
  ctx.fillText(c.kicker.toUpperCase(), S / 2, y)

  if (c.fetusSrc) {
    try {
      const img = await loadImg(c.fetusSrc)
      const R = 220
      const glow = ctx.createRadialGradient(S / 2, 330, R * 0.6, S / 2, 330, R * 1.5)
      glow.addColorStop(0, 'rgba(255,255,255,0.35)'); glow.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 100, S, 480)
      ctx.drawImage(img, S / 2 - R, 330 - R, R * 2, R * 2)
      y = 640
    } catch { y = 220 }
  } else y = 220

  ctx.fillStyle = '#fff'
  ctx.font = `600 96px ${serif}`
  for (const l of wrap(ctx, c.title, S - 140)) { ctx.fillText(l, S / 2, y); y += 100 }
  y += 4
  ctx.font = `italic 500 44px ${serif}`
  for (const l of wrap(ctx, c.line, S - 160)) { ctx.fillText(l, S / 2, y); y += 56 }
  if (c.note) {
    y += 14
    ctx.font = `500 34px ${sans}`
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    for (const l of wrap(ctx, c.note, S - 200).slice(0, 3)) { ctx.fillText(l, S / 2, y); y += 46 }
  }
  ctx.font = `700 30px ${sans}`
  ctx.fillStyle = 'rgba(255,255,255,0.8)'
  ctx.fillText(c.footer, S / 2, S - 56)

  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/png'))
}

/** Shares image + text through the phone's share sheet (WhatsApp included); falls back to a wa.me link. */
export async function shareToFamily(text: string, card: CardContent | null, fileName = 'ninho-baby.png') {
  if (card && navigator.canShare) {
    try {
      const file = new File([await renderWeekCard(card)], fileName, { type: 'image/png' })
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text })
        return 'shared'
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled'
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  return 'whatsapp'
}
