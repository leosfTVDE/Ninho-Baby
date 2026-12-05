import type { FamilySnapshot } from '../domain/family'

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw Object.assign(new Error(`family_${res.status}`), { status: res.status })
  return res.json() as Promise<T>
}

export async function publishFamily(snap: FamilySnapshot, token: string) {
  return json<{ ok: true; notified: number }>(await fetch(`/api/family/${snap.slug}`, {
    method: 'PUT', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify(snap),
  }))
}

export async function fetchFamily(slug: string) {
  return json<{ snap: FamilySnapshot }>(await fetch(`/api/family/${slug}`, { cache: 'no-store' }))
}

export async function fetchFamilyOwner(slug: string, token: string) {
  return json<{ snap: FamilySnapshot; subscribers: number }>(await fetch(`/api/family/${slug}?owner=1`, { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' }))
}

export async function disableFamily(slug: string, token: string) {
  return json<{ ok: true }>(await fetch(`/api/family/${slug}`, { method: 'DELETE', headers: { authorization: `Bearer ${token}` } }))
}

// ---- Web push (relatives' phones) ----

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

function b64ToBytes(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

const subKey = (slug: string) => `ninho.family.sub.${slug}`
export const isSubscribedHere = (slug: string) => localStorage.getItem(subKey(slug)) === '1'

export async function subscribeFamily(slug: string): Promise<'ok' | 'denied' | 'error'> {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return 'denied'
  try {
    const { key } = await json<{ key: string | null }>(await fetch('/api/family/key'))
    if (!key) return 'error'
    const reg = await navigator.serviceWorker.ready
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }))
    await json(await fetch(`/api/family/${slug}/subscribe`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    }))
    localStorage.setItem(subKey(slug), '1')
    return 'ok'
  } catch {
    return 'error'
  }
}

export async function unsubscribeFamily(slug: string) {
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription()
  if (sub) await fetch(`/api/family/${slug}/unsubscribe`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {})
  localStorage.removeItem(subKey(slug))
}
