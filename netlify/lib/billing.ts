import { getStore } from '@netlify/blobs'
import Stripe from 'stripe'
import type { IdentityUser } from './auth'
import { isOwnerUser } from './auth'

/**
 * Who has Ninho Baby Pro. Stripe is the source of truth; Blobs keeps a copy per account.
 *  acct/{userId}  → Account
 *  cust/{stripeCustomerId} → userId   (refunds/disputes only carry the customer)
 *  evt/{eventId}  → processed webhook (idempotency)
 */
export const billingStore = () => getStore({ name: 'billing', consistency: 'strong' })

export type SubStatus = 'active' | 'past_due' | 'revoked' | 'none'
export interface Account {
  userId: string
  email?: string
  customerId?: string
  subscriptionId?: string
  status: SubStatus
  interval?: 'month' | 'year'
  currency?: string
  periodEnd?: number // ms
  cancelAtPeriodEnd?: boolean
  /** Subscriptions cut by a refund/chargeback: never re-activated by a late event. */
  blockedSubs?: string[]
  updatedAt: string
}

let client: Stripe | null = null
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return null
  return (client ??= new Stripe(key))
}

export const getAccount = async (userId: string) =>
  (await billingStore().get(`acct/${userId}`, { type: 'json' })) as Account | null
export const saveAccount = (a: Account) => billingStore().setJSON(`acct/${a.userId}`, { ...a, updatedAt: new Date().toISOString() })

/**
 * Founders = testers who signed up before NINHO_FOUNDERS_UNTIL (ISO date, Netlify env).
 * Benefits, all set on Netlify (no deploy needed to change them):
 *  - NINHO_FOUNDERS_FREE_UNTIL: Pro free until this date (empty = free forever; "none" = no free period).
 *  - STRIPE_FOUNDERS_COUPON: Stripe coupon id applied automatically when a founder subscribes.
 */
export function isFounder(u: IdentityUser) {
  const until = Date.parse(process.env.NINHO_FOUNDERS_UNTIL ?? '')
  const created = Date.parse(u.created_at ?? '')
  return Number.isFinite(until) && Number.isFinite(created) && created < until
}
export function founderFreeNow(u: IdentityUser) {
  if (!isFounder(u)) return false
  const v = (process.env.NINHO_FOUNDERS_FREE_UNTIL ?? '').trim()
  if (!v) return true
  if (v === 'none') return false
  const end = Date.parse(v)
  return Number.isFinite(end) && Date.now() < end
}
export const founderFreeUntil = () => Date.parse(process.env.NINHO_FOUNDERS_FREE_UNTIL ?? '') || undefined

export type PlanReason = 'paid' | 'founder' | 'owner' | 'none'
export async function planFor(u: IdentityUser) {
  const acct = await getAccount(u.id)
  const paid = acct?.status === 'active' || acct?.status === 'past_due'
  const reason: PlanReason = isOwnerUser(u) ? 'owner' : paid ? 'paid' : founderFreeNow(u) ? 'founder' : 'none'
  return { plan: reason === 'none' ? ('free' as const) : ('pro' as const), reason, acct, founder: isFounder(u) }
}

const STATUS: Record<string, SubStatus> = { active: 'active', trialing: 'active', past_due: 'past_due' }

/** Re-reads the subscription from Stripe (so out-of-order webhooks can't win) and stores the result. */
export async function syncSubscription(subId: string, hintUserId?: string) {
  const s = stripe()
  if (!s) return
  const sub = await s.subscriptions.retrieve(subId)
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
  const store = billingStore()
  const userId = sub.metadata?.userId || hintUserId || ((await store.get(`cust/${customerId}`, { type: 'text' })) ?? '')
  if (!userId) return
  await store.set(`cust/${customerId}`, userId)
  const prev = (await getAccount(userId)) ?? { userId, status: 'none' as SubStatus, updatedAt: '' }
  // Another (newer) subscription already active for this account: don't let an old one overwrite it.
  if (prev.subscriptionId && prev.subscriptionId !== subId && prev.status === 'active' && !STATUS[sub.status]) return
  const blocked = prev.blockedSubs?.includes(subId)
  const item = sub.items.data[0]
  const periodEnd = Math.max(0, ...sub.items.data.map((i) => i.current_period_end ?? 0)) * 1000 || undefined
  await saveAccount({
    ...prev,
    customerId,
    subscriptionId: subId,
    status: blocked ? 'revoked' : (STATUS[sub.status] ?? 'revoked'),
    interval: item?.price?.recurring?.interval === 'year' ? 'year' : 'month',
    currency: sub.currency,
    periodEnd,
    cancelAtPeriodEnd: !!sub.cancel_at_period_end,
  })
}

/** Refund or chargeback: cut access now and stop future charges. */
export async function revokeCustomer(customerId: string) {
  const store = billingStore()
  const userId = await store.get(`cust/${customerId}`, { type: 'text' })
  if (!userId) return
  const acct = await getAccount(userId)
  if (!acct) return
  const subId = acct.subscriptionId
  if (subId) await stripe()?.subscriptions.cancel(subId).catch(() => null)
  await saveAccount({ ...acct, status: 'revoked', blockedSubs: subId ? [...new Set([...(acct.blockedSubs ?? []), subId])] : acct.blockedSubs })
}
