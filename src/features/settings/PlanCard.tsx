import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { Badge, Button, Card, Segmented } from '../../components/ui'
import { MONETIZATION_ENABLED, PRICING } from '../../domain/plans'
import { money } from '../../lib/format'
import { openPortal, startCheckout, syncPlan, type BillingMe } from '../../lib/billing'
import type { Settings } from '../../domain/types'

/** "Seu plano": Stripe checkout (Pix/cartão), status and portal. Hidden while billing is off, except for the owner (preview). */
export default function PlanCard({ settings }: { settings: Settings }) {
  const { t, locale } = useI18n()
  const [params, setParams] = useSearchParams()
  const [me, setMe] = useState<BillingMe | null>(null)
  const [interval, setInterval_] = useState<'month' | 'year'>('year')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const paidReturn = params.get('pago') === '1'

  useEffect(() => {
    let alive = true
    let tries = 0
    const load = async () => {
      const m = await syncPlan()
      if (!alive) return
      setMe(m)
      // Coming back from checkout: Pix confirms a little later, so ask again for ~2 min.
      if (paidReturn && m?.reason !== 'paid' && tries++ < 12) setTimeout(load, 10_000)
    }
    load()
    return () => { alive = false }
  }, [paidReturn])

  if (!me || (!MONETIZATION_ENABLED && !me.preview)) return null

  const cur = settings.currency
  const price = PRICING[cur]
  const pct = Math.round((1 - price.yearly / (price.monthly * 12)) * 100)
  const date = (ms?: number) => (ms ? new Date(ms).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) : '')
  const isPro = me.plan === 'pro'
  const act = (fn: () => Promise<void>) => async () => {
    setBusy(true); setErr('')
    try { await fn() } catch { setErr(t('billing.error')); setBusy(false) }
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{t('billing.title')}</h2>
        <Badge tone={isPro ? 'sage' : 'neutral'}>{isPro ? t('billing.pro') : t('billing.free')}</Badge>
      </div>
      {!MONETIZATION_ENABLED && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">{t('billing.preview')}</p>}

      {paidReturn && (
        <div role="status" className="rounded-xl bg-sage-100 px-3 py-2 text-sm text-sage-700 dark:bg-sage-700/30 dark:text-sage-100">
          {me.reason === 'paid' ? t('billing.activated') : <>{t('billing.thanks')} {cur === 'BRL' && t('billing.thanksPix')}</>}
          {me.reason === 'paid' && <button className="ml-2 underline" onClick={() => { params.delete('pago'); setParams(params, { replace: true }) }}>OK</button>}
        </div>
      )}

      {me.reason === 'owner' && <p className="text-sm text-stone-600 dark:text-stone-400">{t('billing.owner')}</p>}
      {me.reason === 'founder' && <p className="text-sm text-stone-600 dark:text-stone-400">{me.founderFreeUntil ? t('billing.founderUntil', { date: date(me.founderFreeUntil) }) : t('billing.founder')}</p>}
      {me.reason === 'paid' && (
        <p className={me.status === 'past_due' ? 'text-sm text-amber-700 dark:text-amber-300' : 'text-sm text-stone-600 dark:text-stone-400'}>
          {me.status === 'past_due' ? t('billing.pastDue') : me.cancelAtPeriodEnd ? t('billing.ends', { date: date(me.periodEnd) }) : t('billing.renews', { date: date(me.periodEnd) })}
        </p>
      )}
      {me.status === 'revoked' && !isPro && <p className="text-sm text-stone-600 dark:text-stone-400">{t('billing.revoked')}</p>}

      {(me.reason === 'none' || me.reason === 'owner' || (me.reason === 'founder' && !!me.founderFreeUntil)) && (
        <div className="space-y-3">
          {me.reason === 'none' && <p className="text-sm text-stone-600 dark:text-stone-400">{t('billing.pitch')}</p>}
          <Segmented value={interval} onChange={setInterval_} options={[
            { value: 'month', label: t('billing.monthly') },
            { value: 'year', label: `${t('billing.yearly')} · ${t('billing.save', { pct })}` },
          ]} />
          <p className="text-center text-lg font-semibold">
            {interval === 'year' ? money(price.yearly, cur, locale) : money(price.monthly, cur, locale)}
            <span className="text-sm font-normal text-stone-500">{interval === 'year' ? t('billing.perYear') : t('billing.perMonth')}</span>
          </p>
          {me.founderDiscount && <p className="text-center text-sm text-brand-700 dark:text-brand-300">{t('billing.founderDiscount')}</p>}
          <Button className="w-full" disabled={busy || !me.canBuy} onClick={act(() => startCheckout(interval, cur))}>{busy ? t('billing.opening') : t('billing.subscribe')}</Button>
          <p className="text-xs text-stone-500">{!me.canBuy ? t('billing.off') : cur === 'BRL' ? t('billing.pixHint') : t('billing.cardHint')}</p>
        </div>
      )}

      {me.hasCustomer && <Button variant="secondary" className="w-full" disabled={busy} onClick={act(openPortal)}>{t('billing.manage')}</Button>}
      {err && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{err}</p>}
    </Card>
  )
}
