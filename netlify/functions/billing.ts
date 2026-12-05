import type { Config } from '@netlify/functions'
import { identityUser, isOwnerUser } from '../lib/auth'
import { founderFreeUntil, planFor, stripe } from '../lib/billing'
import { PRICING } from '../../src/domain/plans'

/**
 *  GET  /api/billing/me        → { plan, reason, status, interval, periodEnd, cancelAtPeriodEnd, canBuy, preview }
 *  POST /api/billing/checkout  { interval: 'month'|'year', currency } → { url }   (Stripe Checkout; BRL also offers Pix)
 *  POST /api/billing/portal    → { url }   (Stripe customer portal: change card, cancel, invoices)
 * All need login. Payment confirmation only comes from the webhook (billing-webhook.ts).
 */
const noStore = { 'cache-control': 'no-store' }
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: noStore })
const CURRENCIES = ['BRL', 'EUR', 'USD', 'GBP'] as const
type Cur = (typeof CURRENCIES)[number]

export default async (req: Request) => {
  const user = await identityUser(req)
  if (!user) return json({ error: 'login_required' }, 401)
  const action = new URL(req.url).pathname.split('/')[3] ?? ''
  const base = process.env.URL || 'https://ninhobaby.app'
  const s = stripe()

  if (action === 'me' && req.method === 'GET') {
    const { plan, reason, acct, founder } = await planFor(user)
    return json({
      plan, reason, founder,
      founderFreeUntil: reason === 'founder' ? founderFreeUntil() : undefined,
      founderDiscount: founder && !!process.env.STRIPE_FOUNDERS_COUPON,
      status: acct?.status ?? 'none', interval: acct?.interval, currency: acct?.currency,
      periodEnd: acct?.periodEnd, cancelAtPeriodEnd: acct?.cancelAtPeriodEnd,
      hasCustomer: !!acct?.customerId,
      canBuy: !!s,
      preview: isOwnerUser(user),
    })
  }

  if (!s) return json({ error: 'billing_off' }, 503)

  if (action === 'checkout' && req.method === 'POST') {
    const body = (await req.json().catch(() => null)) as { interval?: string; currency?: string } | null
    const interval = body?.interval === 'year' ? 'year' : 'month'
    const currency: Cur = CURRENCIES.includes(body?.currency as Cur) ? (body!.currency as Cur) : 'BRL'
    const { acct, founder } = await planFor(user)
    if (acct?.status === 'active') return json({ error: 'already_pro' }, 409)
    const cents = Math.round(PRICING[currency][interval === 'year' ? 'yearly' : 'monthly'] * 100)
    const pix = currency === 'BRL' && process.env.BILLING_PIX !== 'off'
    const session = await s.checkout.sessions.create({
      mode: 'subscription',
      client_reference_id: user.id,
      ...(acct?.customerId ? { customer: acct.customerId } : { customer_email: user.email }),
      line_items: [{
        quantity: 1,
        price_data: {
          currency: currency.toLowerCase(),
          unit_amount: cents,
          recurring: { interval },
          product_data: { name: interval === 'year' ? 'Ninho Baby Pro — anual' : 'Ninho Baby Pro — mensal' },
        },
      }],
      subscription_data: { metadata: { userId: user.id } },
      metadata: { userId: user.id },
      // Pix Automático: the bank app authorizes recurring charges up to this amount.
      ...(pix ? { payment_method_options: { pix: { mandate_options: { amount: cents, amount_type: 'maximum', payment_schedule: interval === 'year' ? 'yearly' : 'monthly', reference: 'Ninho Baby Pro' } } } } : {}),
      ...(founder && process.env.STRIPE_FOUNDERS_COUPON ? { discounts: [{ coupon: process.env.STRIPE_FOUNDERS_COUPON }] } : { allow_promotion_codes: true }),
      locale: 'auto',
      success_url: `${base}/ajustes?pago=1`,
      cancel_url: `${base}/ajustes`,
    })
    return json({ url: session.url })
  }

  if (action === 'portal' && req.method === 'POST') {
    const { acct } = await planFor(user)
    if (!acct?.customerId) return json({ error: 'no_customer' }, 404)
    const p = await s.billingPortal.sessions.create({ customer: acct.customerId, return_url: `${base}/ajustes` })
    return json({ url: p.url })
  }

  return new Response('Not found', { status: 404 })
}

export const config: Config = { path: '/api/billing/:action', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
