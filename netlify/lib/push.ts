import { getStore } from '@netlify/blobs'
import webpush from 'web-push'

export const familyStore = () => getStore({ name: 'family', consistency: 'strong' })

export interface StoredSub {
  sub: webpush.PushSubscription
  tz: string
  since: number
  /** Event keys already delivered (e.g. "w25", "m3", "d:<id>"). */
  sent: string[]
}

export async function sha256(s: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('')
}

let ready = false
export function vapidReady() {
  if (ready) return true
  const pub = process.env.VAPID_PUBLIC_KEY
  const priv = process.env.VAPID_PRIVATE_KEY
  if (!pub || !priv) return false
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://ninhobaby.app', pub, priv)
  ready = true
  return true
}

export interface PushAction { action: string; title: string; url?: string }
export interface PushPayload { title: string; body: string; url: string; image?: string; tag?: string; actions?: PushAction[] }

/** The parents' own weekly reminder ("send or edit this week's message"). */
export interface ParentReminder {
  sub: webpush.PushSubscription
  tz: string
  babyName: string
  dueDate: string
  birthDate?: string
  locale: 'pt-BR' | 'pt-PT' | 'en'
  mode: 'both' | 'whatsapp' | 'link'
  since: number
  sent: string[]
}

/** Returns false when the subscription is gone (should be deleted). */
export async function sendPush(sub: webpush.PushSubscription, p: PushPayload): Promise<boolean> {
  if (!vapidReady()) return true
  try {
    await webpush.sendNotification(sub, JSON.stringify(p), { TTL: 60 * 60 * 24, urgency: 'normal' })
    return true
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode
    if (code === 404 || code === 410) return false
    console.error('push failed', code, (e as Error).message)
    return true
  }
}

/** Local date (YYYY-MM-DD) and hour in a timezone. */
export function localNow(tz: string, now = new Date()) {
  let parts: Intl.DateTimeFormatPart[]
  try {
    parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now)
  } catch {
    return localNow('UTC', now)
  }
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  return { date: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) }
}

/** Only real browser push services (Apple, Google, Mozilla, Microsoft) may receive our POSTs. */
export function pushEndpointOk(endpoint: unknown) {
  if (typeof endpoint !== 'string') return false
  try {
    const u = new URL(endpoint)
    return u.protocol === 'https:' && /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(u.hostname)
  } catch { return false }
}
