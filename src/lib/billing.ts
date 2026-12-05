import { authHeaders } from './session'
import { saveSettings } from '../db/hooks'
import { db } from '../db/db'

export interface BillingMe {
  plan: 'free' | 'pro'
  reason: 'paid' | 'founder' | 'owner' | 'none'
  founder?: boolean
  founderFreeUntil?: number
  founderDiscount?: boolean
  status: 'active' | 'past_due' | 'revoked' | 'none'
  interval?: 'month' | 'year'
  periodEnd?: number
  cancelAtPeriodEnd?: boolean
  hasCustomer?: boolean
  canBuy: boolean
  preview: boolean
}

/** Offline: keep the last known Pro for 7 days past the paid period. */
const GRACE = 7 * 86_400_000

/** Asks the server which plan this account has and stores it on the device. */
export async function syncPlan(): Promise<BillingMe | null> {
  try {
    const r = await fetch('/api/billing/me', { headers: await authHeaders(), cache: 'no-store' })
    if (!r.ok) throw new Error(String(r.status))
    const me = (await r.json()) as BillingMe
    const until = me.reason === 'paid' && me.periodEnd ? me.periodEnd + GRACE : me.reason === 'founder' ? me.founderFreeUntil : undefined
    await saveSettings({ plan: me.plan, planUntil: me.plan === 'pro' ? until : undefined })
    return me
  } catch {
    const s = await db.settings.get('settings')
    if (s?.plan === 'pro' && s.planUntil && Date.now() > s.planUntil) await saveSettings({ plan: 'free', planUntil: undefined })
    return null
  }
}

async function post(path: string, body?: unknown) {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json', ...(await authHeaders()) }, body: JSON.stringify(body ?? {}) })
  const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string }
  if (!r.ok || !j.url) throw new Error(j.error ?? String(r.status))
  return j.url
}

export const startCheckout = async (interval: 'month' | 'year', currency: string) => { location.href = await post('/api/billing/checkout', { interval, currency }) }
export const openPortal = async () => { location.href = await post('/api/billing/portal') }
