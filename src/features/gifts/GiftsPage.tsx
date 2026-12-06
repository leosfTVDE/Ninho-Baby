import { HelpButton } from '../../components/HelpButton'
import { useEffect, useState } from 'react'
import { useI18n } from '../../i18n'
import { saveSettings, useGarments, useItems } from '../../db/hooks'
import { Badge, Button, Card, Field, inputCls, PageHeader } from '../../components/ui'
import { IconShare } from '../../components/icons'
import { fetchGiftListAsOwner, publishGiftList } from '../../lib/api'
import { slug as makeSlug } from '../../lib/id'
import { buildPublicList } from './buildList'
import type { Baby, Reservation, Settings } from '../../domain/types'
import { PageTip } from '../../components/PageTip'

const MSG_KEY = 'ninho.giftMessage'

export default function GiftsPage({ baby, settings }: { baby: Baby; settings: Settings }) {
  const { t, locale } = useI18n()
  const items = useItems(baby.id)
  const garments = useGarments(baby.id)
  const [message, setMessage] = useState(() => localStorage.getItem(MSG_KEY) ?? '')
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'error'>('idle')
  const [copied, setCopied] = useState(false)
  const [reservations, setReservations] = useState<Reservation[] | null>(null)
  const preview = buildPublicList(baby, settings, items, garments, settings.giftListSlug ?? 'preview', message || undefined)
  const url = settings.giftListSlug ? `${location.origin}/l/${settings.giftListSlug}` : ''

  useEffect(() => {
    if (!settings.giftListSlug || !settings.giftListToken) return
    fetchGiftListAsOwner(settings.giftListSlug, settings.giftListToken).then((r) => setReservations(r.reservations)).catch(() => setReservations(null))
  }, [settings.giftListSlug, settings.giftListToken, state])

  async function publish() {
    setState('busy')
    try {
      const slug = settings.giftListSlug ?? makeSlug()
      const token = settings.giftListToken ?? makeSlug(32)
      await publishGiftList(buildPublicList(baby, settings, items, garments, slug, message || undefined), token)
      localStorage.setItem(MSG_KEY, message)
      await saveSettings({ giftListSlug: slug, giftListToken: token })
      setState('ok')
    } catch {
      setState('error')
    }
  }

  async function share() {
    const text = `${t('gifts.shareText', { name: baby.name })}\n${url}`
    if (navigator.share) await navigator.share({ title: 'Ninho Baby', text, url }).catch(() => {})
    else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500) }
  }

  const reservedByItem = new Map<string, number>()
  for (const r of reservations ?? []) reservedByItem.set(r.itemId, (reservedByItem.get(r.itemId) ?? 0) + r.qty)

  return (
    <div className="space-y-4">
      <PageHeader help={<HelpButton topic="gifts" locale={locale} />} title={t('gifts.title')} subtitle={t('gifts.subtitle')} />
      <PageTip id="gifts" settings={settings} />
      <Card className="space-y-4">
        <p className="text-sm text-stone-600 dark:text-stone-400">{t('gifts.intro')}</p>
        <Field label={t('gifts.message')}>
          <textarea className={inputCls} rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('gifts.messagePh')} maxLength={280} />
        </Field>
        <p className="text-sm font-medium">{t('gifts.itemsOn', { n: preview.items.length })}</p>
        <Button className="w-full" onClick={publish} disabled={state === 'busy'}>{t('gifts.publish')}</Button>
        {state === 'ok' && <p className="text-sm text-sage-700 dark:text-sage-100">✓ {t('gifts.published')}</p>}
        {state === 'error' && <p className="text-sm text-red-600">{t('gifts.publishError')}</p>}
      </Card>

      {url && (
        <Card className="space-y-3">
          <p className="text-sm font-medium">{t('gifts.link')}</p>
          <div className="flex gap-2">
            <input readOnly value={url} className={inputCls + ' text-sm'} onFocus={(e) => e.target.select()} />
            <Button variant="secondary" onClick={share} aria-label={t('common.share')}><IconShare width={18} /></Button>
          </div>
          {copied && <p className="text-xs text-sage-700">{t('common.copied')}</p>}
          <a className="block" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${t('gifts.shareText', { name: baby.name })} ${url}`)}`}>
            <Button variant="secondary" className="w-full">💬 {t('gifts.whatsapp')}</Button>
          </a>
        </Card>
      )}

      {url && (
        <Card>
          <h2 className="mb-3 font-semibold">{t('gifts.reservations')}</h2>
          {!reservations?.length ? <p className="text-sm text-stone-500">{t('gifts.noReservations')}</p> : (
            <ul className="space-y-2 text-sm">
              {reservations.map((r, i) => (
                <li key={i} className="flex justify-between gap-2">
                  <span><b>{String(r.name ?? '')}</b> · {preview.items.find((x) => x.id === r.itemId)?.label ?? '—'} ×{Number(r.qty) || 1}{typeof r.message === 'string' && r.message && <em className="block text-stone-500">“{r.message}”</em>}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Card className="divide-y divide-sand-100 p-0 dark:divide-stone-800">
        {preview.items.map((it) => (
          <div key={it.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
            <span>{it.label}{it.size && <span className="text-stone-500"> · {it.size}</span>}</span>
            <span className="flex items-center gap-2">
              {reservedByItem.get(it.id) ? <Badge tone="sage">{t('enxoval.reserved', { n: reservedByItem.get(it.id)! })}</Badge> : null}
              <span className="tabular-nums text-stone-500">×{it.missing}</span>
            </span>
          </div>
        ))}
      </Card>
    </div>
  )
}
