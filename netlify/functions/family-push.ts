import type { Config } from '@netlify/functions'
import { eventsOn, type FamilySnapshot } from '../../src/domain/family'
import { fetusImage } from '../../src/components/fetusArt'
import { familyStore, localNow, sendPush, vapidReady, type StoredSub } from '../lib/push'

/**
 * Runs every hour. For each relative subscribed to a family link, sends the notices
 * due today in *their* timezone (new week, countdown, month-day, special dates),
 * once each, from 9:00 local time.
 */
export default async () => {
  if (!vapidReady()) return new Response('no vapid keys')
  const s = familyStore()
  const { blobs } = await s.list({ prefix: 'subs/' })
  const snaps = new Map<string, (FamilySnapshot & { disabled?: boolean }) | null>()
  let sent = 0
  for (const b of blobs) {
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
  }
  return new Response(`sent ${sent}`)
}

export const config: Config = { schedule: '@hourly' }
