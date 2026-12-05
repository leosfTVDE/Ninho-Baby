import type { Config, Context } from '@netlify/functions'
import { eventsOn, lt, monthsBetween as monthsSince, type FamilySnapshot } from '../../src/domain/family'
import { fetusImage } from '../../src/domain/fetusStages'
import { gestationAt } from '../../src/domain/pregnancy'
import { cleanSnapshot } from '../lib/snapshot'
import { familyStore, localNow, pushEndpointOk, sendPush, sha256, type ParentReminder, type StoredSub } from '../lib/push'

/**
 * "Acompanhe o bebê" family links.
 *  GET    /api/family/:slug                → public snapshot (404 unknown, 410 disabled)
 *  GET    /api/family/:slug?owner=1        → + subscriber count (Bearer owner token)
 *  PUT    /api/family/:slug                → owner publishes snapshot (first PUT claims the slug)
 *  DELETE /api/family/:slug                → owner disables the link
 *  POST   /api/family/:slug/subscribe      → relative opts in to weekly notices { subscription, tz }
 *  POST   /api/family/:slug/unsubscribe    → { endpoint }
 *  GET    /api/family/:slug/manifest       → per-link web manifest (home-screen icon opens this page)
 *  GET    /api/family/key                  → VAPID public key
 */
const SLUG = /^[a-z0-9]{8,32}$/
const bearer = (req: Request) => req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
const noStore = { 'cache-control': 'no-store' }
/** Caps so junk sign-ups can't flood the hourly push job. */
const MAX_SUBS_PER_LINK = 200
const MAX_PARENTS = 3000

async function subsOf(slug: string) {
  const s = familyStore()
  const { blobs } = await s.list({ prefix: `subs/${slug}/` })
  return blobs.map((b) => b.key)
}

async function isOwner(slug: string, req: Request) {
  const hash = await familyStore().get(`owner/${slug}`, { type: 'text' })
  return !!hash && hash === (await sha256(bearer(req)))
}

export default async (req: Request, ctx: Context) => {
  const { slug, action } = ctx.params as { slug: string; action?: string }
  const s = familyStore()

  if (slug === 'key' && req.method === 'GET') {
    return Response.json({ key: process.env.VAPID_PUBLIC_KEY ?? null }, { headers: noStore })
  }
  // Parents' own reminder: /api/family/parent/subscribe | /api/family/parent/unsubscribe
  if (slug === 'parent' && req.method === 'POST') {
    const body = (await req.json().catch(() => null)) as (Partial<ParentReminder> & { subscription?: ParentReminder['sub']; endpoint?: string }) | null
    const endpoint = body?.subscription?.endpoint ?? body?.endpoint
    if (!endpoint || !/^https:\/\//.test(endpoint)) return Response.json({ error: 'invalid' }, { status: 400 })
    if (action === 'subscribe' && !pushEndpointOk(endpoint)) return Response.json({ error: 'invalid' }, { status: 400 })
    const key = `parent/${(await sha256(endpoint)).slice(0, 32)}`
    if (action === 'unsubscribe') { await s.delete(key); return Response.json({ ok: true }) }
    if (action !== 'subscribe' || !body?.subscription?.keys?.p256dh || !body.subscription.keys.auth) return Response.json({ error: 'invalid' }, { status: 400 })
    const iso = /^\d{4}-\d{2}-\d{2}$/
    if (!body.dueDate || !iso.test(body.dueDate) || (body.birthDate && !iso.test(body.birthDate))) return Response.json({ error: 'invalid' }, { status: 400 })
    const prev = (await s.get(key, { type: 'json' })) as ParentReminder | null
    if (!prev && (await s.list({ prefix: 'parent/' })).blobs.length >= MAX_PARENTS) return Response.json({ error: 'full' }, { status: 429 })
    const rec: ParentReminder = {
      sub: body.subscription, tz: String(body.tz || 'UTC').slice(0, 64), babyName: String(body.babyName || '').slice(0, 60),
      dueDate: body.dueDate, birthDate: body.birthDate || undefined,
      locale: body.locale === 'en' || body.locale === 'pt-PT' ? body.locale : 'pt-BR',
      mode: body.mode === 'whatsapp' || body.mode === 'link' ? body.mode : 'both',
      since: prev?.since ?? Date.now(), sent: prev?.sent ?? [],
    }
    // Don't remind about the week that is already running when they turn it on.
    if (!prev) {
      const { date } = localNow(rec.tz)
      const g = gestationAt(rec.dueDate, new Date(date + 'T12:00:00Z'))
      rec.sent = rec.birthDate ? [`m${Math.max(0, monthsSince(rec.birthDate, date))}`] : [`w${g.weeks}`]
    }
    await s.setJSON(key, rec)
    if (!prev) {
      const W = {
        'pt-BR': ['Lembrete ativado ✓', 'No dia em que a semana de {nome} mudar, às 8h, avisamos vocês para enviar ou mudar a mensagem.'],
        'pt-PT': ['Lembrete ativado ✓', 'No dia em que a semana de {nome} mudar, às 8h, avisamos-vos para enviar ou mudar a mensagem.'],
        en: ['Reminder on ✓', 'On the day {nome}’s week changes, at 8am, we’ll remind you to send or change the message.'],
      }[rec.locale]
      await sendPush(rec.sub, { title: W[0], body: W[1].replace('{nome}', rec.babyName), url: '/familia#mensagem', tag: 'parent-welcome' })
    }
    return Response.json({ ok: true })
  }
  if (!SLUG.test(slug)) return Response.json({ error: 'bad_slug' }, { status: 400 })

  if (req.method === 'GET' && action === 'manifest') {
    const snap = (await s.get(`snap/${slug}`, { type: 'json' })) as FamilySnapshot | null
    const name = snap ? `${snap.babyName} · Ninho Baby` : 'Ninho Baby'
    return Response.json({
      id: `/f/${slug}`, name, short_name: snap?.babyName ?? 'Ninho Baby', start_url: `/f/${slug}`, scope: `/f/${slug}`,
      display: 'standalone', background_color: '#fbf8f4', theme_color: '#e07a5f', lang: snap?.locale ?? 'pt-BR',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    }, { headers: { 'content-type': 'application/manifest+json', 'cache-control': 'public, max-age=300' } })
  }

  if (req.method === 'GET' && !action) {
    const snap = (await s.get(`snap/${slug}`, { type: 'json' })) as (FamilySnapshot & { disabled?: boolean }) | null
    if (!snap) return Response.json({ error: 'not_found' }, { status: 404 })
    if (snap.disabled) return Response.json({ error: 'disabled' }, { status: 410 })
    const owner = new URL(req.url).searchParams.get('owner') && (await isOwner(slug, req))
    return Response.json(owner ? { snap, subscribers: (await subsOf(slug)).length } : { snap }, { headers: noStore })
  }

  if (req.method === 'PUT' && !action) {
    const token = bearer(req)
    if (token.length < 24) return Response.json({ error: 'unauthorized' }, { status: 401 })
    const hash = await sha256(token)
    const claim = await s.set(`owner/${slug}`, hash, { onlyIfNew: true })
    if (!claim.modified && (await s.get(`owner/${slug}`, { type: 'text' })) !== hash) return Response.json({ error: 'forbidden' }, { status: 403 })
    const snap = cleanSnapshot(await req.json().catch(() => null), slug)
    if (!snap) return Response.json({ error: 'invalid' }, { status: 400 })
    const prev = (await s.get(`snap/${slug}`, { type: 'json' })) as FamilySnapshot | null
    await s.setJSON(`snap/${slug}`, snap)

    // Birth: tell everyone right away (once).
    let notified = 0
    if (snap.birthDate && !prev?.birthDate && snap.builtins.birth) {
      const keys = await subsOf(slug)
      await Promise.allSettled(keys.map(async (k) => {
        const sub = (await s.get(k, { type: 'json' })) as StoredSub | null
        if (!sub || sub.sent.includes('birth')) return
        const ok = await sendPush(sub.sub, { title: lt('bornTitle', snap.locale, { nome: snap.babyName }), body: lt('bornBody', snap.locale), url: `/f/${slug}`, tag: `${slug}-birth` })
        if (!ok) return s.delete(k)
        notified++
        await s.setJSON(k, { ...sub, sent: [...sub.sent, 'birth'] })
      }))
    }
    return Response.json({ ok: true, notified })
  }

  if (req.method === 'DELETE' && !action) {
    if (!(await isOwner(slug, req))) return Response.json({ error: 'forbidden' }, { status: 403 })
    const snap = await s.get(`snap/${slug}`, { type: 'json' })
    await s.setJSON(`snap/${slug}`, { ...(snap as object), disabled: true })
    for (const k of await subsOf(slug)) await s.delete(k)
    return Response.json({ ok: true })
  }

  if (req.method === 'POST' && action === 'subscribe') {
    const snap = (await s.get(`snap/${slug}`, { type: 'json' })) as (FamilySnapshot & { disabled?: boolean }) | null
    if (!snap || snap.disabled) return Response.json({ error: 'not_found' }, { status: 404 })
    const body = (await req.json().catch(() => null)) as { subscription?: StoredSub['sub']; tz?: string } | null
    const sub = body?.subscription
    if (!sub?.endpoint || !pushEndpointOk(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return Response.json({ error: 'invalid' }, { status: 400 })
    const tz = (body?.tz ?? 'UTC').slice(0, 64)
    const key = `subs/${slug}/${(await sha256(sub.endpoint)).slice(0, 32)}`
    const existing = (await s.get(key, { type: 'json' })) as StoredSub | null
    if (!existing && (await subsOf(slug)).length >= MAX_SUBS_PER_LINK) return Response.json({ error: 'full' }, { status: 429 })
    // Don't re-send what the person can already see on the page today.
    const { date } = localNow(tz)
    const today = eventsOn(snap, date).map((e) => e.key)
    const sent = [...new Set([...(existing?.sent ?? []), ...today, ...(snap.birthDate ? ['birth'] : [])])]
    await s.setJSON(key, { sub, tz, since: existing?.since ?? Date.now(), sent } satisfies StoredSub)
    if (!existing) {
      const week = snap.birthDate ? 30 : gestationAt(snap.dueDate).weeks
      await sendPush(sub, { title: lt('welcomeTitle', snap.locale), body: lt('welcomeBody', snap.locale, { nome: snap.babyName }), url: `/f/${slug}`, image: fetusImage(week), tag: `${slug}-welcome` })
    }
    return Response.json({ ok: true })
  }

  if (req.method === 'POST' && action === 'unsubscribe') {
    const body = (await req.json().catch(() => null)) as { endpoint?: string } | null
    if (!body?.endpoint) return Response.json({ error: 'invalid' }, { status: 400 })
    await s.delete(`subs/${slug}/${(await sha256(body.endpoint)).slice(0, 32)}`)
    return Response.json({ ok: true })
  }

  if (req.method === 'POST' && action === 'log') {
    const body = (await req.text().catch(() => '')).slice(0, 500)
    console.log(`[family-subscribe-error] ${slug} ${req.headers.get('user-agent') ?? ''} :: ${body}`)
    return Response.json({ ok: true })
  }

  return new Response('Method not allowed', { status: 405 })
}

export const config: Config = { path: ['/api/family/:slug', '/api/family/:slug/:action'] }
