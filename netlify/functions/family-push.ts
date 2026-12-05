import type { Config } from '@netlify/functions'
import { eventsOn, monthsLabel, type FamilySnapshot } from '../../src/domain/family'
import { fetusImage } from '../../src/domain/fetusStages'
import { familyStore, localNow, sendPush, vapidReady, type ParentReminder, type StoredSub } from '../lib/push'

/**
 * Runs every hour. For each relative subscribed to a family link, sends the notices
 * due today in *their* timezone (new week, countdown, month-day, special dates),
 * once each, from 9:00 local time.
 */
/** Scheduled functions have a short time limit: stop starting new work after this. */
const BUDGET_MS = 24_000

export default async () => {
  if (!vapidReady()) return new Response('no vapid keys')
  const t0 = Date.now()
  let sent = 0
  // Each part runs on its own and each record is isolated: one bad record can't stop the rest.
  try { sent += await remindParents(t0) } catch (e) { console.error('[family-push] parents', (e as Error).message) }
  try { sent += await notifyRelatives(t0) } catch (e) { console.error('[family-push] relatives', (e as Error).message) }
  return new Response(`sent ${sent}`)
}

async function notifyRelatives(t0: number) {
  const s = familyStore()
  const { blobs } = await s.list({ prefix: 'subs/' })
  const snaps = new Map<string, (FamilySnapshot & { disabled?: boolean }) | null>()
  let sent = 0
  for (const b of blobs) {
    if (Date.now() - t0 > BUDGET_MS) { console.log('[family-push] time budget reached'); break }
    try {
    const slug = b.key.split('/')[1]
    if (!snaps.has(slug)) snaps.set(slug, (await s.get(`snap/${slug}`, { type: 'json' })) as FamilySnapshot | null)
    const snap = snaps.get(slug)
    if (!snap || snap.disabled) { await s.delete(b.key); continue }
    const sub = (await s.get(b.key, { type: 'json' })) as StoredSub | null
    if (!sub) continue
    const { date, hour } = localNow(sub.tz)
    if (hour < 9 || hour >= 21) continue
    const due = eventsOn(snap, date).filter((e) => !sub.sent.includes(e.key))
    if (!due.length) continue
    let alive = true
    for (const e of due) {
      alive = await sendPush(sub.sub, {
        title: e.title, body: e.body, url: `/f/${slug}`, tag: `${slug}-${e.key}`,
        image: snap.show.fetus && e.week ? fetusImage(e.week) : undefined,
      })
      if (!alive) break
      sent++
    }
    if (!alive) await s.delete(b.key)
    else await s.setJSON(b.key, { ...sub, sent: [...sub.sent, ...due.map((e) => e.key)].slice(-200) })
    } catch (e) { console.error('[family-push] skip', b.key, (e as Error).message) }
  }
  return sent
}

export const config: Config = { schedule: '@hourly' }

type Loc = ParentReminder['locale']
const P: Record<string, Record<Loc, string>> = {
  weekTitle: { 'pt-BR': 'Semana {n} começou! {emoji}', 'pt-PT': 'Começou a semana {n}! {emoji}', en: 'Week {n} has started! {emoji}' },
  monthTitle: { 'pt-BR': '{nome} faz {meses} hoje! 🎂', 'pt-PT': '{nome} faz {meses} hoje! 🎂', en: '{nome} is {meses} old today! 🎂' },
  bodyGroup: { 'pt-BR': 'A mensagem da semana está pronta. Quer enviar no grupo da família ou mudar o texto antes?', 'pt-PT': 'A mensagem da semana está pronta. Quer enviar no grupo da família ou mudar o texto antes?', en: 'This week’s message is ready. Send it to the family group or change it first?' },
  bodyLink: { 'pt-BR': 'A família recebe o aviso às 9h. Quer mudar a mensagem desta semana antes?', 'pt-PT': 'A família recebe o aviso às 9h. Quer mudar a mensagem desta semana antes?', en: 'Family gets the notice at 9am. Want to change this week’s message first?' },
  send: { 'pt-BR': '💬 Enviar agora', 'pt-PT': '💬 Enviar agora', en: '💬 Send now' },
  edit: { 'pt-BR': '✏️ Modificar', 'pt-PT': '✏️ Modificar', en: '✏️ Edit' },
  skip: { 'pt-BR': 'Ignorar', 'pt-PT': 'Ignorar', en: 'Ignore' },
}
const fillP = (k: string, l: Loc, v: Record<string, string | number>) => P[k][l].replace(/\{(\w+)\}/g, (_, x) => String(v[x] ?? ''))

/** Parents: on the day the week (or month) changes, from 8:00 local, one hour before family notices. */
async function remindParents(t0: number) {
  const s = familyStore()
  const { blobs } = await s.list({ prefix: 'parent/' })
  let sent = 0
  for (const b of blobs) {
    if (Date.now() - t0 > BUDGET_MS) break
    try {
    const r = (await s.get(b.key, { type: 'json' })) as ParentReminder | null
    if (!r) continue
    const { date, hour } = localNow(r.tz)
    if (hour < 8 || hour >= 21) continue
    const snap = {
      slug: 'parent', linkName: '', emoji: '', babyName: r.babyName, dueDate: r.dueDate, birthDate: r.birthDate, locale: r.locale,
      show: { fetus: true, size: true, dates: false, gifts: false }, tone: 'neutral', builtins: { birth: false, months: true, countdown: false }, dates: [],
    } as FamilySnapshot
    const e = eventsOn(snap, date).find((x) => /^[wm]\d+$/.test(x.key) && !r.sent.includes(x.key))
    if (!e) continue
    const l = r.locale
    const title = e.week
      ? fillP('weekTitle', l, { n: e.week, emoji: e.title.match(/\p{Extended_Pictographic}/u)?.[0] ?? '💚' })
      : fillP('monthTitle', l, { nome: r.babyName, meses: monthsLabel(Number(e.key.slice(1)), l) })
    const link = r.mode === 'link'
    const alive = await sendPush(r.sub, {
      title, body: P[link ? 'bodyLink' : 'bodyGroup'][l], url: '/familia#mensagem', tag: `parent-${e.key}`,
      image: e.week ? fetusImage(e.week) : undefined,
      actions: link
        ? [{ action: 'edit', title: P.edit[l], url: '/familia#mensagem' }, { action: 'dismiss', title: P.skip[l] }]
        : [{ action: 'send', title: P.send[l], url: '/?enviar=1' }, { action: 'edit', title: P.edit[l], url: '/familia#mensagem' }],
    })
    if (!alive) { await s.delete(b.key); continue }
    sent++
    await s.setJSON(b.key, { ...r, sent: [...r.sent, e.key].slice(-100) })
    } catch (err) { console.error('[family-push] skip', b.key, (err as Error).message) }
  }
  return sent
}
