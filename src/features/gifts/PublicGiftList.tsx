import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { I18nProvider, useI18n } from '../../i18n'
import { Badge, Button, Card, Chip, Field, inputCls, Sheet, Stepper, cx } from '../../components/ui'
import { IconGift, IconPlus } from '../../components/icons'
import { checkoutGifts, fetchGiftList, type CheckoutResult } from '../../lib/api'
import { date, money } from '../../lib/format'
import type { PublicGiftItem, PublicGiftList as List, Reservation } from '../../domain/types'

export default function PublicGiftList() {
  const { slug = '' } = useParams()
  const [data, setData] = useState<{ list: List; reservations: Reservation[] } | null | 'error'>(null)
  const load = () => fetchGiftList(slug).then(setData).catch(() => setData('error'))
  useEffect(() => { load() }, [slug]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)')
    document.documentElement.classList.toggle('dark', m.matches)
  }, [])

  if (data === null) return <div className="grid min-h-screen place-items-center text-stone-400">…</div>
  if (data === 'error') return <I18nProvider locale="pt-BR"><NotFound /></I18nProvider>
  return (
    <I18nProvider locale={data.list.locale}>
      <View list={data.list} reservations={data.reservations} reload={load} />
    </I18nProvider>
  )
}

function NotFound() {
  const { t } = useI18n()
  return <div className="grid min-h-screen place-items-center p-6 text-stone-500">{t('public.notFound')}</div>
}

type Cart = Record<string, number>
const cartKey = (slug: string) => `ninho.cart.${slug}`

/** Guest view: browse like a shop, add to a cart, send everything at the end. */
function View({ list, reservations, reload }: { list: List; reservations: Reservation[]; reload: () => void }) {
  const { t, locale } = useI18n()
  const [filter, setFilter] = useState<string>('all')
  const [reviewing, setReviewing] = useState(false)
  const [cart, setCart] = useState<Cart>(() => {
    try { return JSON.parse(localStorage.getItem(cartKey(list.slug)) ?? '{}') } catch { return {} }
  })

  const left = useMemo(() => {
    const reserved = new Map<string, number>()
    for (const r of reservations) reserved.set(r.itemId, (reserved.get(r.itemId) ?? 0) + r.qty)
    return new Map(list.items.map((it) => [it.id, Math.max(0, it.missing - (reserved.get(it.id) ?? 0))]))
  }, [list.items, reservations])

  // Keep the cart valid if someone else reserved in the meantime.
  useEffect(() => {
    const fixed: Cart = {}
    for (const [id, q] of Object.entries(cart)) { const max = left.get(id) ?? 0; if (max > 0 && q > 0) fixed[id] = Math.min(q, max) }
    if (JSON.stringify(fixed) !== JSON.stringify(cart)) setCart(fixed)
  }, [left]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { localStorage.setItem(cartKey(list.slug), JSON.stringify(cart)) }, [cart, list.slug])

  const setQty = (id: string, q: number) => setCart((c) => {
    const n = { ...c }
    if (q <= 0) delete n[id]; else n[id] = Math.min(q, left.get(id) ?? 0)
    return n
  })

  const sizes = [...new Set(list.items.map((i) => i.size).filter(Boolean))] as string[]
  const available = list.items.filter((it) => (left.get(it.id) ?? 0) > 0)
  const done = list.items.filter((it) => (left.get(it.id) ?? 0) <= 0)
  const shown = available.filter((it) => filter === 'all' || (filter === 'essential' ? it.priority === 'essential' : it.size === filter))
  const count = Object.values(cart).reduce((s, q) => s + q, 0)
  const lines = list.items.filter((it) => cart[it.id])

  return (
    <div className="mx-auto max-w-2xl px-4 pt-8 pb-32">
      <header className="mb-5 text-center">
        <img src="/favicon.svg" alt="" className="mx-auto mb-3 h-12 w-12" />
        <h1 className="font-display text-[1.75rem] leading-tight font-semibold">{t('public.title', { name: list.babyName })}</h1>
        <p className="mt-1 text-sm text-stone-500">{t('public.arriving', { date: date(list.dueDate, locale) })}</p>
        {list.message && <p className="mx-auto mt-4 max-w-md rounded-2xl bg-brand-50 p-4 text-sm italic dark:bg-stone-900">“{list.message}”</p>}
      </header>

      <ol className="mb-5 grid grid-cols-3 gap-2 text-center text-xs text-stone-600 dark:text-stone-400">
        {(['step1', 'step2', 'step3'] as const).map((k, i) => (
          <li key={k} className="rounded-2xl bg-white px-2 py-2.5 ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800">
            <span className="mx-auto mb-1 grid h-6 w-6 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{i + 1}</span>
            {t(`public.${k}`)}
          </li>
        ))}
      </ol>

      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={filter === 'all'} onClick={() => setFilter('all')}>{t('common.all')}</Chip>
        <Chip active={filter === 'essential'} onClick={() => setFilter('essential')}>⭐ {t('public.essentials')}</Chip>
        {sizes.map((s) => <Chip key={s} active={filter === s} onClick={() => setFilter(s)}>{s}</Chip>)}
      </div>

      {/* Lists published with deadlines: what is needed before the birth comes first. */}
      {(() => {
        const card = (it: PublicGiftItem) => <ItemCard key={it.id} it={it} left={left.get(it.id) ?? 0} qty={cart[it.id] ?? 0} onQty={(q) => setQty(it.id, q)} currency={list.currency} />
        const soon = shown.filter((it) => it.due && it.due <= list.dueDate)
        const later = shown.filter((it) => !(it.due && it.due <= list.dueDate))
        if (!soon.length || !later.length) return (
          <div className="space-y-2">
            {shown.map(card)}
            {shown.length === 0 && <p className="py-8 text-center text-sm text-stone-500">{t('public.nothingHere')}</p>}
          </div>
        )
        const until = soon.reduce((m, it) => (it.due! > m ? it.due! : m), soon[0].due!)
        return (
          <>
            <h2 className="mb-2 text-xs font-bold tracking-wide text-brand-700 uppercase dark:text-brand-200">⏰ {t('public.needBy', { date: date(until, locale) })}</h2>
            <div className="space-y-2">{soon.map(card)}</div>
            <h2 className="mt-6 mb-2 text-xs font-bold tracking-wide text-stone-500 uppercase">{t('public.afterBirth')}</h2>
            <div className="space-y-2">{later.map(card)}</div>
          </>
        )
      })()}

      {done.length > 0 && filter === 'all' && (
        <>
          <h2 className="mt-8 mb-2 text-xs font-semibold tracking-wide text-stone-500 uppercase">{t('public.reservedSection')}</h2>
          <div className="space-y-2 opacity-60">
            {done.map((it) => (
              <Card key={it.id} className="flex items-center justify-between gap-3 py-3">
                <span className="text-sm">{it.label}{it.size && <span className="text-stone-500"> · {it.size}</span>}</span>
                <Badge tone="sage">✓ {t('public.allReserved')}</Badge>
              </Card>
            ))}
          </div>
        </>
      )}

      <p className="mt-10 text-center text-xs text-stone-400"><a href="/">{t('public.madeWith')}</a></p>

      {count > 0 && !reviewing && (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-40 px-4 pt-2">
          <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-2xl bg-ink-900 p-3 pl-4 text-white shadow-2xl dark:bg-stone-800">
            <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10">
              <IconGift width={20} />
              <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[11px] font-bold">{count}</span>
            </span>
            <span className="min-w-0 flex-1 text-sm font-medium leading-tight">{t('public.cartCount', { n: count })}</span>
            <Button className="shrink-0" onClick={() => setReviewing(true)}>{t('public.review')} ›</Button>
          </div>
        </div>
      )}

      {reviewing && (
        <Checkout
          list={list}
          lines={lines}
          cart={cart}
          left={left}
          onQty={setQty}
          onClose={() => setReviewing(false)}
          onSent={() => { setCart({}); reload() }}
        />
      )}
    </div>
  )
}

function ItemCard({ it, left, qty, onQty, currency }: { it: PublicGiftItem; left: number; qty: number; onQty: (q: number) => void; currency: List['currency'] }) {
  const { t, locale } = useI18n()
  return (
    <Card className={cx('flex items-center gap-3 transition', qty > 0 && 'ring-2! ring-brand-400! bg-brand-50! dark:bg-brand-700/20!')}>
      <div className="min-w-0 flex-1">
        <div className="font-medium leading-snug">{it.label}{it.size && <span className="text-stone-500"> · {it.size}</span>}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
          <Badge tone="brand">{t('public.stillNeeded', { n: left })}</Badge>
          {it.priority === 'essential' && <Badge>⭐ {t('public.essential')}</Badge>}
          {it.priceEstimate ? <span className="text-stone-500">~{money(it.priceEstimate, currency, locale)}</span> : null}
          {it.url && <a href={it.url} target="_blank" rel="noopener sponsored" className="font-medium text-brand-600 underline">{t('public.buy')}</a>}
        </div>
      </div>
      {qty > 0 ? (
        <div className="shrink-0 text-center">
          <Stepper value={qty} min={0} onChange={(v) => onQty(Math.min(v, left))} />
          <span className="mt-1 block text-[11px] text-brand-600 dark:text-brand-400">{t('public.inCart')}</span>
        </div>
      ) : (
        <Button variant="secondary" className="shrink-0" onClick={() => onQty(1)}><IconPlus width={16} /> {t('public.add')}</Button>
      )}
    </Card>
  )
}

function Checkout({ list, lines, cart, left, onQty, onClose, onSent }: {
  list: List; lines: PublicGiftItem[]; cart: Cart; left: Map<string, number>
  onQty: (id: string, q: number) => void; onClose: () => void; onSent: () => void
}) {
  const { t, locale } = useI18n()
  const [name, setName] = useState(() => localStorage.getItem('ninho.guestName') ?? '')
  const [msg, setMsg] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle')
  const [sent, setSent] = useState<{ results: CheckoutResult[]; items: PublicGiftItem[] } | null>(null)
  const total = lines.reduce((s, it) => s + (it.priceEstimate ?? 0) * (cart[it.id] ?? 0), 0)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !lines.length) return
    setState('busy')
    try {
      const results = await checkoutGifts(list.slug, { name: name.trim(), message: msg.trim() || undefined, lines: lines.map((it) => ({ itemId: it.id, qty: cart[it.id] })) })
      localStorage.setItem('ninho.guestName', name.trim())
      setSent({ results, items: lines })
      setState('idle')
      onSent()
    } catch {
      setState('error')
    }
  }

  if (sent) {
    const byId = new Map(sent.items.map((i) => [i.id, i]))
    const ok = sent.results.filter((r) => r.taken > 0)
    const short = sent.results.filter((r) => r.taken < r.requested)
    return (
      <Sheet open onClose={onClose} title={t('public.sentTitle', { name: name.trim() })}>
        <p className="mb-3 text-sm text-stone-600 dark:text-stone-400">{t('public.sentText', { baby: list.babyName })}</p>
        <ul className="mb-4 divide-y divide-sand-200 rounded-2xl bg-white ring-1 ring-sand-200 dark:divide-stone-800 dark:bg-stone-900 dark:ring-stone-800">
          {ok.map((r) => {
            const it = byId.get(r.itemId)
            return (
              <li key={r.itemId} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>✓ {r.taken}× {it?.label}{it?.size ? ` · ${it.size}` : ''}</span>
                {it?.url && <a href={it.url} target="_blank" rel="noopener sponsored" className="shrink-0 font-medium text-brand-600 underline">{t('public.buy')}</a>}
              </li>
            )
          })}
        </ul>
        {short.length > 0 && (
          <div className="mb-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-100">
            <p className="mb-1 font-medium">{t('public.partial')}</p>
            {short.map((r) => <p key={r.itemId}>• {byId.get(r.itemId)?.label}: {t('public.gotN', { got: r.taken, req: r.requested })}</p>)}
          </div>
        )}
        <Button className="w-full py-3" onClick={onClose}>{t('public.backToList')}</Button>
      </Sheet>
    )
  }

  return (
    <Sheet open onClose={onClose} title={t('public.cartTitle')}>
      {lines.length === 0 ? (
        <div className="space-y-4 py-4 text-center text-sm text-stone-500"><p>{t('public.emptyCart')}</p><Button variant="secondary" onClick={onClose}>{t('public.backToList')}</Button></div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <ul className="divide-y divide-sand-200 rounded-2xl bg-white ring-1 ring-sand-200 dark:divide-stone-800 dark:bg-stone-900 dark:ring-stone-800">
            {lines.map((it) => (
              <li key={it.id} className="flex items-center gap-3 px-3 py-2.5">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-medium leading-snug">{it.label}{it.size && <span className="text-stone-500"> · {it.size}</span>}</p>
                  <button type="button" onClick={() => onQty(it.id, 0)} className="text-xs text-stone-500 underline">{t('public.remove')}</button>
                </div>
                <Stepper value={cart[it.id]} min={1} onChange={(v) => onQty(it.id, Math.min(v, left.get(it.id) ?? 0))} />
              </li>
            ))}
          </ul>
          {total > 0 && <p className="flex justify-between px-1 text-sm"><span className="text-stone-500">{t('public.total')}</span><span className="font-semibold">~{money(total, list.currency, locale)}</span></p>}
          <Field label={t('public.yourName')} hint={t('public.nameHint')}>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="name" />
          </Field>
          <Field label={t('public.msg')}>
            <textarea className={inputCls} rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={280} placeholder={t('public.msgPh')} />
          </Field>
          {state === 'error' && <p className="text-sm text-red-600">{t('public.error')}</p>}
          <Button className="w-full py-3.5 text-base" disabled={state === 'busy' || !name.trim()}>🎁 {t('public.send')}</Button>
          <button type="button" onClick={onClose} className="block w-full text-center text-sm text-stone-500">{t('public.keepChoosing')}</button>
        </form>
      )}
    </Sheet>
  )
}
