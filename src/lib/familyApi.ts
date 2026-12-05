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

// ---- Web push (relatives' phones and the parents' reminder) ----

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

function b64ToBytes(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

const withTimeout = <T,>(p: Promise<T>, ms: number, step: string) =>
  Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error(`timeout:${step}`)), ms))])

/** Fetched ahead of the tap: iPhone only allows subscribing right after the user's tap, with no network wait in between. */
let keyP: Promise<string> | null = null
export function prefetchPushKey() {
  if (!keyP) keyP = fetch('/api/family/key').then((r) => r.json()).then((j: { key?: string | null }) => { if (!j.key) throw new Error('no_vapid_key'); return j.key })
  keyP.catch(() => { keyP = null })
  return keyP
}

/** Service worker registration, ready to use (registered now if the page opened before it existed). */
let regP: Promise<ServiceWorkerRegistration> | null = null
export function prefetchPushRegistration() {
  if (!regP) regP = (async () => {
    const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register('/sw.js', { scope: '/' }))
    if (reg.active) return reg
    return withTimeout(navigator.serviceWorker.ready, 15000, 'sw_ready')
  })()
  regP.catch(() => { regP = null })
  return regP
}


async function pushSubscription(): Promise<PushSubscription> {
  let step = 'permission'
  try {
    // Start everything at once, still inside the tap.
    const keyNow = prefetchPushKey()
    const regNow = prefetchPushRegistration()
    if (Notification.permission === 'default') {
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') throw new Error('denied')
    } else if (Notification.permission === 'denied') throw new Error('denied')
    step = 'key'; const key = await withTimeout(keyNow, 10000, step)
    step = 'sw'; const reg = await withTimeout(regNow, 15000, step)
    step = 'existing'
    const existing = await withTimeout(reg.pushManager.getSubscription(), 8000, step)
    if (existing) return existing
    step = 'subscribe'
    const opts = { userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }
    try { return await withTimeout(reg.pushManager.subscribe(opts), 15000, step) }
    catch { await new Promise((r) => setTimeout(r, 1200)); return await withTimeout(reg.pushManager.subscribe(opts), 15000, step + '2') }
  } catch (e) {
    throw (e as Error).message === 'denied' ? e : new Error(`${step}: ${(e as Error)?.name ?? ''} ${(e as Error)?.message ?? String(e)}`)
  }
}

function report(where: string, e: unknown) {
  const msg = `${where} ${(e as Error)?.message ?? String(e)} | ios=${isIOS()} standalone=${isStandalone()} perm=${'Notification' in window ? Notification.permission : 'none'} sw=${!!navigator.serviceWorker?.controller}`
  fetch('/api/family/diagnose00/log', { method: 'POST', body: msg }).catch(() => {})
}

const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone
const post = (url: string, body: unknown) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

// ---- Relatives: follow a family link ----

const subKey = (slug: string) => `ninho.family.sub.${slug}`
export const isSubscribedHere = (slug: string) => localStorage.getItem(subKey(slug)) === '1'

export async function subscribeFamily(slug: string): Promise<'ok' | 'denied' | 'error'> {
  try {
    const sub = await pushSubscription()
    await json(await withTimeout(post(`/api/family/${slug}/subscribe`, { subscription: sub.toJSON(), tz: tz() }), 15000, 'save'))
    localStorage.setItem(subKey(slug), '1')
    return 'ok'
  } catch (e) {
    if ((e as Error).message === 'denied') return 'denied'
    report(`family ${slug}`, e)
    return 'error'
  }
}

export async function unsubscribeFamily(slug: string) {
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (sub) await post(`/api/family/${slug}/unsubscribe`, { endpoint: sub.endpoint }).catch(() => {})
  localStorage.removeItem(subKey(slug))
}

// ---- Parents' weekly reminder ----

export interface ParentInfo { babyName: string; dueDate: string; birthDate?: string; locale: string; mode: string }
const PARENT = 'ninho.parent.reminder'
export const parentReminderOn = () => localStorage.getItem(PARENT) === '1'

export async function subscribeParent(info: ParentInfo): Promise<'ok' | 'denied' | 'error'> {
  try {
    const sub = await pushSubscription()
    await json(await withTimeout(post('/api/family/parent/subscribe', { ...info, subscription: sub.toJSON(), tz: tz() }), 15000, 'save'))
    localStorage.setItem(PARENT, '1')
    localStorage.setItem(`${PARENT}.body`, JSON.stringify(info))
    return 'ok'
  } catch (e) {
    if ((e as Error).message === 'denied') return 'denied'
    report('parent', e)
    return 'error'
  }
}

/** Keeps the server copy in sync when the baby's data changes (never prompts). */
export async function refreshParent(info: ParentInfo) {
  if (!parentReminderOn() || !pushSupported() || Notification.permission !== 'granted') return
  if (localStorage.getItem(`${PARENT}.body`) === JSON.stringify(info)) return
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return
  await json(await post('/api/family/parent/subscribe', { ...info, subscription: sub.toJSON(), tz: tz() }))
  localStorage.setItem(`${PARENT}.body`, JSON.stringify(info))
}

export async function unsubscribeParent() {
  localStorage.removeItem(PARENT); localStorage.removeItem(`${PARENT}.body`)
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (sub) await post('/api/family/parent/unsubscribe', { endpoint: sub.endpoint }).catch(() => {})
}
