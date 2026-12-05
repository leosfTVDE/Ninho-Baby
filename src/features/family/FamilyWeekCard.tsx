import { HelpButton } from '../../components/HelpButton'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { Button, cx } from '../../components/ui'
import { fetusImage } from '../../components/fetusArt'
import { monthsBetween, monthsLabel, monthText, weeklyText, weekVars } from '../../domain/family'
import { gestationAt, sizeAtWeek } from '../../domain/pregnancy'
import { ft } from './strings'
import { familyUrl, prefsOf, saveFamily } from './sync'
import { shareToFamily } from './weekCard'
import type { Baby, Locale, Settings } from '../../domain/types'

/** This week's (or month's) message, ready to share. Shared by the Home card and the message screen. */
export function weekShare(baby: Baby, settings: Settings, locale: Locale) {
  const p = prefsOf(settings)
  const today = new Date().toISOString().slice(0, 10)
  const born = !!baby.birthDate
  let key: string, title: string, text: string, fetus: string | undefined, line: string
  if (!born) {
    const v = weekVars(baby.name, baby.dueDate, locale)
    const g = gestationAt(baby.dueDate)
    key = `w${v.semana}`
    title = ft(locale, 'cardWeek', { n: v.semana, emoji: v.emoji })
    text = weeklyText(p, v, locale)
    fetus = fetusImage(g.weeks)
    line = `${sizeAtWeek(g.weeks).emoji} ${ft(locale, 'pubSize', { fruta: v.fruta })}`
  } else {
    const n = Math.max(0, monthsBetween(baby.birthDate!, today))
    key = `m${n}`
    title = n >= 1 ? ft(locale, 'cardMonth', { nome: baby.name, meses: monthsLabel(n, locale) }) : ft(locale, 'pubBorn', { nome: baby.name })
    text = n >= 1 ? monthText(p.tone, locale, baby.name, n) : ft(locale, 'pubBorn', { nome: baby.name })
    line = '💚'
  }
  const link = p.mode !== 'whatsapp' ? p.links[0] : undefined
  const fullText = link ? `${text}\n\n${ft(locale, 'linkShareText', { nome: baby.name })} ${familyUrl(link.slug)}` : text
  const send = async () => {
    const r = await shareToFamily(fullText, { fetusSrc: fetus, kicker: baby.name, title, line, note: born ? undefined : weekVars(baby.name, baby.dueDate, locale).novidade, footer: 'ninhobaby.app' })
    if (r !== 'cancelled') await saveFamily({ sharedKey: key }, settings)
  }
  return { key, title, text, fetus, fullText, send, sent: p.sharedKey === key }
}

/** Home card: this week's news, ready to send to the family WhatsApp group. */
export default function FamilyWeekCard({ baby, settings }: { baby: Baby; settings: Settings }) {
  const { locale } = useI18n()
  const p = prefsOf(settings)
  const [copied, setCopied] = useState(false)
  const [params, setParams] = useSearchParams()
  const ref = useRef<HTMLElement>(null)
  const [flash, setFlash] = useState(false)
  const { title, text, fetus, fullText, send, sent } = weekShare(baby, settings, locale)

  // Opened from the parents' reminder ("Enviar agora"): bring the card into view.
  useEffect(() => {
    if (!params.has('enviar')) return
    setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)
    setFlash(true); setTimeout(() => setFlash(false), 2500)
    params.delete('enviar'); setParams(params, { replace: true })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (p.mode === 'link') return null

  return (
    <section ref={ref} className={cx('rounded-2xl bg-white p-4 ring-1 ring-sand-200 transition-shadow dark:bg-stone-900 dark:ring-stone-800', flash && 'ring-4! ring-[#25d366]!')}>
      <div className="flex items-center gap-3">
        {fetus ? <img src={fetus} alt="" className="h-16 w-16 shrink-0" /> : <span className="grid h-16 w-16 shrink-0 place-items-center text-4xl">👶</span>}
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-brand-600 uppercase dark:text-brand-400">{ft(locale, 'cardTitle')}</p>
          <p className="font-display text-lg leading-snug font-semibold">{title}</p>
        </div>
        <HelpButton topic="familyCard" locale={locale} compact className="ml-auto self-start" />
      </div>
      <p className="mt-3 rounded-xl bg-[#dcf8c6] p-3 text-sm leading-snug text-stone-800 dark:bg-sage-700/30 dark:text-stone-100">{text}</p>
      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <Button className="w-full bg-[#25d366]! hover:bg-[#1ebe5b]! active:bg-[#1aa851]!" onClick={send}>{ft(locale, 'sendFamily')}</Button>
        <Button variant="secondary" onClick={async () => { await navigator.clipboard.writeText(fullText); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>{copied ? ft(locale, 'copied') : ft(locale, 'copyText')}</Button>
      </div>
      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="font-medium text-sage-700 dark:text-sage-100">{sent ? ft(locale, 'sent') : ''}</span>
        <Link to="/familia#mensagem" className="font-semibold text-brand-600 dark:text-brand-400">{ft(locale, 'configure')} ›</Link>
      </div>
    </section>
  )
}
