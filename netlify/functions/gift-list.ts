import { getStore } from '@netlify/blobs'
import type { Config, Context } from '@netlify/functions'

/**
 * Shareable gift list.
 *  GET  /api/lists/:slug          → public snapshot + reservation COUNTS (names hidden: surprise!)
 *  GET  /api/lists/:slug?owner=1  → with Bearer token: reservations with names/messages
 *  PUT  /api/lists/:slug          → owner publishes snapshot (Bearer token; first PUT claims the slug)
 *  POST /api/lists/:slug/checkout → guest sends a whole cart (several items) in one go.
 *  POST /api/lists/:slug/reserve  → guest reserves N units; each unit is an atomic
 *                                   `onlyIfNew` slot, so two guests can never take the same unit.
 */
const SLUG = /^[a-z0-9]{8,32}$/

async function sha256(s: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('')
}

const store = () => getStore({ name: 'gift-lists', consistency: 'strong' })
/** Guest-typed text: strings only (anything else would break the owner's screen). */
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) || undefined : undefined)
const bearer = (req: Request) => req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''

interface Slot { itemId: string; name: string; message?: string; at: number; group: string }

async function readSlots(slug: string): Promise<Slot[]> {
  const s = store()
  const { blobs } = await s.list({ prefix: `${slug}/res/` })
  const out = await Promise.all(blobs.map((b) => s.get(b.key, { type: 'json' }) as Promise<Slot | null>))
  return out.filter((x): x is Slot => !!x)
}

function group(slots: Slot[], withNames: boolean) {
  const m = new Map<string, { itemId: string; name: string; qty: number; message?: string; at: number }>()
  for (const s of slots) {
    const e = m.get(s.group)
    if (e) e.qty++
    else m.set(s.group, { itemId: s.itemId, name: withNames ? s.name : '', message: withNames ? s.message : undefined, qty: 1, at: s.at })
  }
  return [...m.values()]
}

export default async (req: Request, ctx: Context) => {
  const { slug, action } = ctx.params as { slug: string; action?: string }
  if (!SLUG.test(slug)) return Response.json({ error: 'bad_slug' }, { status: 400 })
  const s = store()

  if (req.method === 'GET' && !action) {
    const list = await s.get(`${slug}/list`, { type: 'json' })
    if (!list) return Response.json({ error: 'not_found' }, { status: 404 })
    let owner = false
    if (new URL(req.url).searchParams.get('owner')) {
      const hash = await s.get(`${slug}/owner`, { type: 'text' })
      owner = !!hash && hash === (await sha256(bearer(req)))
    }
    return Response.json({ list, reservations: group(await readSlots(slug), owner) }, { headers: { 'cache-control': 'no-store' } })
  }

  if (req.method === 'PUT' && !action) {
    const token = bearer(req)
    if (token.length < 24) return Response.json({ error: 'unauthorized' }, { status: 401 })
    const hash = await sha256(token)
    const claim = await s.set(`${slug}/owner`, hash, { onlyIfNew: true })
    if (!claim.modified && (await s.get(`${slug}/owner`, { type: 'text' })) !== hash) return Response.json({ error: 'forbidden' }, { status: 403 })
    const list = await req.json()
    if (!Array.isArray(list?.items) || list.items.length > 500) return Response.json({ error: 'invalid' }, { status: 400 })
    await s.setJSON(`${slug}/list`, { ...list, slug, updatedAt: Date.now() })
    return Response.json({ ok: true })
  }

  if (req.method === 'POST' && action === 'reserve') {
    const body = (await req.json().catch(() => null)) as { itemId?: string; name?: string; qty?: number; message?: string } | null
    const name = text(body?.name, 60)
    const qty = Math.max(1, Math.min(20, Math.floor(Number(body?.qty) || 1)))
    if (typeof body?.itemId !== 'string' || !name) return Response.json({ error: 'invalid' }, { status: 400 })
    const list = (await s.get(`${slug}/list`, { type: 'json' })) as { items: { id: string; missing: number }[] } | null
    const item = list?.items.find((i) => i.id === body.itemId)
    if (!item) return Response.json({ error: 'not_found' }, { status: 404 })
    const groupId = crypto.randomUUID()
    const slot: Slot = { itemId: item.id, name, message: text(body.message, 280), at: Date.now(), group: groupId }
    let taken = 0
    for (let i = 0; i < item.missing && taken < qty; i++) {
      const r = await s.setJSON(`${slug}/res/${item.id}/${i}`, slot, { onlyIfNew: true })
      if (r.modified) taken++
    }
    if (!taken) return Response.json({ error: 'already_reserved' }, { status: 409 })
    return Response.json({ ok: true, reservation: { itemId: item.id, name, qty: taken, message: slot.message, at: slot.at } })
  }

  // Cart checkout: one guest, several items, one message. Each unit is still an atomic slot.
  if (req.method === 'POST' && action === 'checkout') {
    const body = (await req.json().catch(() => null)) as { name?: string; message?: string; lines?: { itemId?: string; qty?: number }[] } | null
    const name = text(body?.name, 60)
    const lines = Array.isArray(body?.lines) ? body.lines.slice(0, 100) : []
    if (!name || !lines.length) return Response.json({ error: 'invalid' }, { status: 400 })
    const list = (await s.get(`${slug}/list`, { type: 'json' })) as { items: { id: string; missing: number }[] } | null
    if (!list) return Response.json({ error: 'not_found' }, { status: 404 })
    const order = crypto.randomUUID()
    const at = Date.now()
    const message = text(body?.message, 280)
    const results: { itemId: string; requested: number; taken: number }[] = []
    for (const line of lines) {
      const item = list.items.find((i) => i.id === line?.itemId)
      const qty = Math.max(1, Math.min(20, Math.floor(Number(line?.qty) || 1)))
      if (!item) { results.push({ itemId: String(line?.itemId), requested: qty, taken: 0 }); continue }
      const slot: Slot = { itemId: item.id, name, message, at, group: `${order}:${item.id}` }
      let taken = 0
      for (let i = 0; i < item.missing && taken < qty; i++) {
        const r = await s.setJSON(`${slug}/res/${item.id}/${i}`, slot, { onlyIfNew: true })
        if (r.modified) taken++
      }
      results.push({ itemId: item.id, requested: qty, taken })
    }
    if (!results.some((r) => r.taken > 0)) return Response.json({ error: 'already_reserved', results }, { status: 409 })
    return Response.json({ ok: true, results })
  }

  return new Response('Method not allowed', { status: 405 })
}

export const config: Config = { path: ['/api/lists/:slug', '/api/lists/:slug/:action'] }
