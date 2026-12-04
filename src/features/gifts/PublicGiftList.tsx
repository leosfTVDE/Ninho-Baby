import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { I18nProvider, useI18n } from '../../i18n'
import { Badge, Button, Card, Field, inputCls, Sheet, Stepper } from '../../components/ui'
import { fetchGiftList, reserveGift } from '../../lib/api'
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

function View({ list, reservations, reload }: { list: List; reservations: Reservation[]; reload: () => void }) {
  const { t, locale } = useI18n()
  const [picked, setPicked] = useState<PublicGiftItem | null>(null)
  const reserved = new Map<string, number>()
  for (const r of reservations) reserved.set(r.itemId, (reserved.get(r.itemId) ?? 0) + r.qty)
  const items = list.items

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <header className="mb-6 text-center">
        <img src="/favicon.svg" alt="" className="mx-auto mb-3 h-12 w-12" />
        <h1 className="text-2xl font-bold">{t('public.title', { name: list.babyName })}</h1>
        <p className="text-sm text-stone-500">{t('public.arriving', { date: date(list.dueDate, locale) })}</p>
        {list.message && <p className="mx-auto mt-4 max-w-md rounded-2xl bg-brand-50 p-4 text-sm dark:bg-stone-900">{list.message}</p>}
      </header>
      <div className="space-y-2">
        {items.map((it) => {
          const left = it.missing - (reserved.get(it.id) ?? 0)
          return (
            <Card key={it.id} className={`flex items-center gap-3 ${left <= 0 ? 'opacity-50' : ''}`}>
              <div className="min-w-0 flex-1">
                <div className="font-medium">{it.label}{it.size && <span className="text-stone-500"> · {it.size}</span>}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                  {left > 0 ? <Badge tone="brand">{t('public.stillNeeded', { n: left })}</Badge> : <Badge tone="sage">{t('public.allReserved')}</Badge>}
                  {it.priceEstimate ? <span className="text-stone-500">~{money(it.priceEstimate, list.currency, locale)}</span> : null}
                  {it.url && <a href={it.url} target="_blank" rel="noopener sponsored" className="text-brand-600 underline">{t('public.buy')}</a>}
                </div>
              </div>
              {left > 0 && <Button className="shrink-0" onClick={() => setPicked({ ...it, missing: left })}>{t('public.reserve')}</Button>}
            </Card>
          )
        })}
      </div>
      <p className="mt-10 text-center text-xs text-stone-400"><a href="/">{t('public.madeWith')}</a></p>
      {picked && <ReserveSheet slug={list.slug} item={picked} onClose={() => { setPicked(null); reload() }} />}
    </div>
  )
}

function ReserveSheet({ slug, item, onClose }: { slug: string; item: PublicGiftItem; onClose: () => void }) {
  const { t } = useI18n()
  const [name, setName] = useState(() => localStorage.getItem('ninho.guestName') ?? '')
  const [msg, setMsg] = useState('')
  const [qty, setQty] = useState(1)
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'taken'>('idle')
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setState('busy')
    try {
      await reserveGift(slug, { itemId: item.id, name, qty, message: msg || undefined })
      localStorage.setItem('ninho.guestName', name)
      setState('ok')
    } catch {
      setState('taken')
    }
  }
  return (
    <Sheet open onClose={onClose} title={item.label + (item.size ? ` · ${item.size}` : '')}>
      {state === 'ok' ? (
        <div className="space-y-4 text-center"><p className="text-lg">{t('public.thanks')}</p><Button className="w-full" onClick={onClose}>{t('common.close')}</Button></div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label={t('public.yourName')}><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} /></Field>
          {item.missing > 1 && <div className="flex items-center justify-between"><span className="text-sm font-medium">{t('common.qty')}</span><Stepper value={qty} min={1} onChange={(v) => setQty(Math.min(v, item.missing))} /></div>}
          <Field label={t('public.msg')}><textarea className={inputCls} rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={280} /></Field>
          {state === 'taken' && <p className="text-sm text-red-600">{t('public.taken')}</p>}
          <Button className="w-full" disabled={state === 'busy'}>{t('public.confirm')}</Button>
        </form>
      )}
    </Sheet>
  )
}
