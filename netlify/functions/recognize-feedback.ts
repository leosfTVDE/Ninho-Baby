import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { identityUser, isOwnerUser } from '../lib/auth'

/**
 * What the photo reader said vs. what the parent saved, so the rules can be improved for everyone.
 *  POST /api/recognize/feedback  { ai: ["cat:size"], final: ["cat:size"], confidence }  (signed-in users)
 *  GET  /api/recognize/feedback  → summary of the most common mistakes (owners only)
 * Stores no photo, no user id and no free text: only category/size codes from fixed lists.
 */
const CATS = new Set(['body_short', 'body_long', 'romper', 'pants', 'shorts', 'socks', 'underwear', 'hat', 'mittens',
  'cardigan', 'outfit_set', 'bib', 'burp_cloth', 'blanket', 'swaddle', 'sleep_sack', 'hooded_towel', 'other'])
const SIZES = new Set(['nb', '0-3', '3-6', '6-9', '9-12', '12-18', '18-24'])
const clean = (xs: unknown) => (Array.isArray(xs) ? xs.slice(0, 4) : []).flatMap((x) => {
  if (typeof x !== 'string') return []
  const [c, s] = x.split(':')
  return CATS.has(c) ? [s && SIZES.has(s) ? `${c}:${s}` : c] : []
})
const cats = (xs: string[]) => xs.map((x) => x.split(':')[0]).sort().join('+')

export default async (req: Request) => {
  const user = await identityUser(req)
  if (!user) return Response.json({ error: 'login_required' }, { status: 401 })
  const store = getStore({ name: 'ai-feedback' })

  if (req.method === 'POST') {
    const b = (await req.json().catch(() => null)) as { ai?: unknown; final?: unknown; confidence?: unknown } | null
    const ai = clean(b?.ai), final = clean(b?.final)
    if (!ai.length || !final.length) return Response.json({ error: 'invalid' }, { status: 400 })
    const conf = typeof b?.confidence === 'number' ? Math.round(b.confidence * 100) / 100 : null
    const key = `${new Date().toISOString().slice(0, 7)}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}`
    await store.setJSON(key, { ai, final, confidence: conf, at: Date.now() })
    return Response.json({ ok: true })
  }

  if (req.method === 'GET') {
    if (!isOwnerUser(user)) return Response.json({ error: 'forbidden' }, { status: 403 })
    const { blobs } = await store.list()
    const recent = blobs.map((b) => b.key).sort().slice(-1000)
    const rows = (await Promise.all(recent.map((k) => store.get(k, { type: 'json' }).catch(() => null)))).filter(Boolean) as { ai: string[]; final: string[] }[]
    const mistakes = new Map<string, number>()
    let typeOk = 0, sizeOk = 0, countOk = 0
    for (const r of rows) {
      if (r.ai.length === r.final.length) countOk++
      if (cats(r.ai) === cats(r.final)) typeOk++
      else mistakes.set(`${cats(r.ai)} → ${cats(r.final)}`, (mistakes.get(`${cats(r.ai)} → ${cats(r.final)}`) ?? 0) + 1)
      if ([...r.ai].sort().join() === [...r.final].sort().join()) sizeOk++
    }
    return Response.json({
      photos: rows.length,
      rightCount: countOk, rightType: typeOk, allRight: sizeOk,
      topMistakes: [...mistakes].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([what, n]) => ({ what, n })),
    })
  }
  return new Response('Method not allowed', { status: 405 })
}

export const config: Config = { path: '/api/recognize/feedback', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
