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

/** Asks permission and returns this device's push subscription (shared by family links and the parents' reminder). */
async function pushSubscription(): Promise<PushSubscription> {
  const { key } = await json<{ key: string | null }>(await fetch('/api/family/key'))
  if (!key) throw new Error('no_vapid_key')
  const reg = (await navigator.serviceWorker.getRegistration('/')) ?? (await navigator.serviceWorker.register('/sw.js', { scope: '/' }))
  const ready = await Promise.race([navigator.serviceWorker.ready, new Promise<ServiceWorkerRegistration>((r) => setTimeout(() => r(reg), 8000))])
  const appKey = b64ToBytes(key)
  const sub = await ready.pushManager.getSubscription()
  if (sub) return sub
  try { return await ready.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey }) }
  catch { await new Promise((r) => setTimeout(r, 1500)); return ready.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey }) }
}

// ---- Parents' weekly reminder ----
export interface ParentInfo { babyName: string; dueDate: string; birthDate?: string; locale: string; mode: string }
const PARENT = 'ninho.parent.reminder'
export const parentReminderOn = () => localStorage.getItem(PARENT) === '1'

export async function subscribeParent(info: ParentInfo): Promise<'ok' | 'denied' | 'error'> {
  if ((await Notification.requestPermission()) !== 'granted') return 'denied'
  try {
    const sub = await pushSubscription()
    await json(await fetch('/api/family/parent/subscribe', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...info, subscription: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    }))
    localStorage.setItem(PARENT, '1')
    localStorage.setItem(`${PARENT}.body`, JSON.stringify(info))
    return 'ok'
  } catch (e) {
    fetch('/api/family/parent00/log', { method: 'POST', body: `parent: ${(e as Error)?.message} | standalone=${isStandalone()}` }).catch(() => {})
    return 'error'
  }
}

/** Keeps the server copy in sync when the baby's data changes (no prompt: only if already allowed). */
export async function refreshParent(info: ParentInfo) {
  if (!parentReminderOn() || Notification.permission !== 'granted') return
  if (localStorage.getItem(`${PARENT}.body`) === JSON.stringify(info)) return
  const sub = await pushSubscription()
  await json(await fetch('/api/family/parent/subscribe', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...info, subscription: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }),
  }))
  localStorage.setItem(`${PARENT}.body`, JSON.stringify(info))
}

export async function unsubscribeParent() {
  localStorage.removeItem(PARENT); localStorage.removeItem(`${PARENT}.body`)
  const reg = await navigator.serviceWorker.getRegistration('/')
  const sub = await reg?.pushManager.getSubscription()
  if (sub) await fetch('/api/family/parent/unsubscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {})
}

export async function subscribeFamily(slug: string): Promise<'ok' | 'denied' | 'error'> {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return 'denied'
  let step = 'key'
  try {
    const { key } = await json<{ key: string | null }>(await fetch('/api/family/key'))
    if (!key) throw new Error('no_vapid_key')
    step = 'sw'
    // The page may have been opened before the service worker existed (e.g. first launch from the iPhone home screen).
    const reg = (await navigator.serviceWorker.getRegistration('/')) ?? (await navigator.serviceWorker.register('/sw.js', { scope: '/' }))
    const ready = await Promise.race([navigator.serviceWorker.ready, new Promise<ServiceWorkerRegistration>((r) => setTimeout(() => r(reg), 8000))])
    step = 'subscribe'
    const appKey = b64ToBytes(key)
    let sub = await ready.pushManager.getSubscription()
    if (!sub) {
      try { sub = await ready.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey }) }
      catch { await new Promise((r) => setTimeout(r, 1500)); sub = await ready.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey }) }
    }
    step = 'save'
    await json(await fetch(`/api/family/${slug}/subscribe`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    }))
    localStorage.setItem(subKey(slug), '1')
    return 'ok'
  } catch (e) {
    const err = e as Error
    fetch(`/api/family/${slug}/log`, { method: 'POST', body: `${step}: ${err?.name ?? ''} ${err?.message ?? String(e)} | standalone=${isStandalone()} perm=${Notification.permission} sw=${!!navigator.serviceWorker.controller}` }).catch(() => {})
    return 'error'
  }
}

export async function unsubscribeFamily(slug: string) {
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription()
  if (sub) await fetch(`/api/family/${slug}/unsubscribe`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {})
  localStorage.removeItem(subKey(slug))
}
