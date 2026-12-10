import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n'
import { saveSettings, useGarments, useItems } from '../../db/hooks'
import { Button } from '../../components/ui'
import { publishGiftList } from '../../lib/api'
import { slug as makeSlug } from '../../lib/id'
import { buildPublicList } from '../gifts/buildList'
import type { Baby, Settings } from '../../domain/types'

/**
 * Last onboarding screen, offered as a bonus: the "what's still missing" gift link,
 * already published, with a preview of how the family sees it on WhatsApp.
 */
export default function GiftBonus({ baby, settings, onDone }: { baby: Baby; settings: Settings; onDone: () => void }) {
  const { t } = useI18n()
  const unnamed = baby.name === t('onboarding.defaultName')
  const items = useItems(baby.id)
  const garments = useGarments(baby.id)
  const [url, setUrl] = useState(settings.giftListSlug ? `${location.origin}/l/${settings.giftListSlug}` : '')
  const [failed, setFailed] = useState(false)
  const started = useRef(false)
  const list = buildPublicList(baby, settings, items, garments, settings.giftListSlug ?? 'preview')

  // Publish as soon as the list is known, so the WhatsApp button is a plain link (no popup blocking).
  useEffect(() => {
    if (started.current || !items.length) return
    started.current = true
    const slug = settings.giftListSlug ?? makeSlug()
    const token = settings.giftListToken ?? makeSlug(32)
    publishGiftList(buildPublicList(baby, settings, items, garments, slug), token)
      .then(async () => {
        await saveSettings({ giftListSlug: slug, giftListToken: token, giftShared: settings.giftShared ?? false })
        setUrl(`${location.origin}/l/${slug}`)
      })
      .catch(() => setFailed(true))
  }, [items, garments, baby, settings])

  const text = t(unnamed ? 'bonus.waTextN' : 'bonus.waText', { name: baby.name })
  const wa = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`
  const sent = () => { saveSettings({ giftShared: true, onbStep: undefined }); onDone() }
  const later = () => { saveSettings({ onbStep: undefined }); onDone() }
  const sample = [...list.items].sort((a, b) => Number(!a.size) - Number(!b.size)).slice(0, 3).map((i) => `${i.label}${i.size ? ` ${i.size}` : ''} · ${t('bonus.missing', { n: i.missing })}`).join(' · ')

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-6">
      <p className="animate-fade-up text-xs font-bold tracking-widest text-brand-600 uppercase dark:text-brand-400">🎁 {t('bonus.kicker')}</p>
      <h1 className="font-display animate-fade-up mt-2 text-[1.75rem] leading-tight font-semibold text-balance">{t('bonus.title')}</h1>
      <p className="animate-fade-up mt-2 text-[15px] leading-relaxed text-stone-600 dark:text-stone-400">{t('bonus.text')}</p>

      {/* How the family receives it. */}
      <div className="animate-fade-up mt-5 rounded-3xl bg-[#e9ddd1] p-3.5 dark:bg-stone-800">
        <div className="w-[90%] rounded-2xl rounded-bl-md bg-white p-3 text-sm leading-snug shadow-sm dark:bg-stone-900">
          {text}
          <div className="mt-2 overflow-hidden rounded-xl ring-1 ring-sand-200 dark:ring-stone-700">
            <div className="bg-brand-50 px-3 py-2.5 dark:bg-brand-700/20">
              <p className="font-display text-[15px] font-semibold">{t(unnamed ? 'bonus.listOfN' : 'bonus.listOf', { name: baby.name })}</p>
              {sample && <p className="mt-0.5 line-clamp-2 text-xs text-stone-600 dark:text-stone-400">{sample}</p>}
            </div>
            <p className="px-3 py-1.5 text-[11px] text-stone-400">ninhobaby.app</p>
          </div>
        </div>
        <div className="mt-2.5 ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-[#dcf8c6] px-3 py-2 text-sm text-stone-800">{t('bonus.reply')}</div>
      </div>

      <ul className="mt-4 space-y-1.5 text-sm text-stone-700 dark:text-stone-300">
        <li>✓ {t('bonus.p1')}</li>
        <li>✓ {t('bonus.p2')}</li>
        <li>✓ {t('bonus.p3')}</li>
      </ul>

      <div className="mt-auto space-y-1 pt-6">
        {url ? (
          <a href={wa} target="_blank" rel="noreferrer" onClick={sent} className="block">
            <Button className="w-full bg-[#25a35a]! py-3.5 text-base hover:bg-[#1f8f4e]!">📲 {t('bonus.send')}</Button>
          </a>
        ) : (
          <Button className="w-full py-3.5 text-base" disabled>{failed ? t('bonus.offline') : '…'}</Button>
        )}
        <button type="button" onClick={later} className="w-full py-2.5 text-sm font-semibold text-stone-500">{t('bonus.later')}</button>
      </div>
    </div>
  )
}
