import type { Config } from '@netlify/functions'
import type Stripe from 'stripe'
import { billingStore, revokeCustomer, stripe, syncSubscription } from '../lib/billing'

/**
 * POST /api/billing/webhook/stripe — Stripe calls this; nobody else can (signature checked).
 * Events to enable in the Stripe dashboard:
 *   checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed,
 *   customer.subscription.created, customer.subscription.updated, customer.subscription.deleted,
 *   customer.subscription.paused, customer.subscription.resumed,
 *   invoice.paid, invoice.payment_failed, charge.refunded, charge.dispute.created
 */
const ok = () => new Response('ok')
const idOf = (x: string | { id: string } | null | undefined) => (typeof x === 'string' ? x : x?.id)

export default async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const s = stripe()
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!s || !secret) return new Response('billing_off', { status: 503 })
  const raw = await req.text()
  if (raw.length > 512_000) return new Response('too_large', { status: 413 })

  let event: Stripe.Event
  try {
    event = await s.webhooks.constructEventAsync(raw, req.headers.get('stripe-signature') ?? '', secret)
  } catch {
    return new Response('bad_signature', { status: 401 })
  }

  const store = billingStore()
  if (await store.get(`evt/${event.id}`, { type: 'text' })) return ok() // already handled

  const o = event.data.object as unknown as Record<string, unknown>
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
    case 'checkout.session.async_payment_failed': {
      const cs = event.data.object as Stripe.Checkout.Session
      const userId = cs.client_reference_id || cs.metadata?.userId || undefined
      const customer = idOf(cs.customer)
      if (customer && userId) await store.set(`cust/${customer}`, userId)
      const sub = idOf(cs.subscription)
      if (sub) await syncSubscription(sub, userId)
      break
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
    case 'customer.subscription.paused':
    case 'customer.subscription.resumed':
      await syncSubscription(String(o.id))
      break
    case 'invoice.paid':
    case 'invoice.payment_failed': {
      const inv = event.data.object as Stripe.Invoice
      const sub = idOf(inv.parent?.subscription_details?.subscription)
      if (sub) await syncSubscription(sub)
      break
    }
    case 'charge.refunded': {
      const ch = event.data.object as Stripe.Charge
      const customer = idOf(ch.customer)
      if (ch.refunded && customer) await revokeCustomer(customer) // only full refunds
      break
    }
    case 'charge.dispute.created': {
      const d = event.data.object as Stripe.Dispute
      const charge = idOf(d.charge)
      const customer = charge ? idOf((await s.charges.retrieve(charge)).customer) : undefined
      if (customer) await revokeCustomer(customer)
      break
    }
    default:
      break // other events: ignore, but answer 200 so Stripe doesn't retry
  }
  await store.set(`evt/${event.id}`, String(event.created))
  return ok()
}

export const config: Config = { path: '/api/billing/webhook/stripe' }
