import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { saveSettings } from '../../db/hooks'
import { Card, cx } from '../../components/ui'
import { IconCheck } from '../../components/icons'
import type { Settings } from '../../domain/types'

const standalone = () =>
  typeof window !== 'undefined' && (matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)
const isIOS = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)

export type StepKey = 'ready' | 'enxoval' | 'photo' | 'gifts' | 'family' | 'install'
export interface Step { key: StepKey; done: boolean; to: string; icon: string }

/** First-run path. Starts with one step already done (the enxoval was just created): progress motivates. */
export const stepsOf = (settings: Settings, garmentsCount: number): Step[] => [
  { key: 'ready', done: true, to: '/enxoval', icon: '📋' },
  { key: 'enxoval', done: !!settings.enxovalVisited, to: '/enxoval', icon: '📋' },
  { key: 'gifts', done: settings.giftShared ?? !!settings.giftListSlug, to: '/presentes', icon: '🎁' },
  { key: 'photo', done: garmentsCount > 0, to: '/guarda-roupa?add=1', icon: '📷' },
  { key: 'family', done: !!settings.family?.sharedKey || (settings.family?.links?.length ?? 0) > 0, to: '/familia', icon: '💬' },
  { key: 'install', done: standalone(), to: '/ajustes', icon: '📲' },
]

/** True while the guide is on Home (not dismissed and not all done). */
export const firstStepsVisible = (settings: Settings, garmentsCount: number) =>
  !settings.firstStepsDismissed && stepsOf(settings, garmentsCount).some((s) => !s.done)

/** The single next thing to do (null when hidden or finished) — also drives the dot on the tab bar. */
export const nextStepOf = (settings: Settings, garmentsCount: number) =>
  firstStepsVisible(settings, garmentsCount) ? stepsOf(settings, garmentsCount).find((s) => !s.done) ?? null : null

/** "Próximo passo": one action at a time, with the full list one tap away. Hideable (with undo; restorable in Ajustes). */
export default function FirstSteps({ settings, garmentsCount }: { settings: Settings; garmentsCount: number }) {
  const { t } = useI18n()
  const [justHidden, setJustHidden] = useState(false)
  const [all, setAll] = useState(false)
  if (settings.firstStepsDismissed) {
    if (!justHidden) return null
    return (
      <div role="status" className="flex items-center justify-between gap-3 rounded-2xl bg-ink-900 px-4 py-2 text-sm text-white dark:bg-stone-800">
        <span>{t('firstSteps.hidden')}</span>
        <button className="-my-1 px-2 py-2 font-semibold text-brand-200" onClick={() => { saveSettings({ firstStepsDismissed: false }); setJustHidden(false) }}>{t('firstSteps.undo')}</button>
      </div>
    )
  }
  const steps = stepsOf(settings, garmentsCount)
  const done = steps.filter((s) => s.done).length
  const next = steps.find((s) => !s.done)
  if (!next) return null
  const label = (k: StepKey) => (k === 'ready' ? t('guide.ready') : k === 'family' ? t('guide.family') : t(`firstSteps.${k}`))

  return (
    <Card className="p-0! ring-2! ring-brand-200! dark:ring-brand-700/50!">
      <div className="flex items-center justify-between px-4 pt-3.5">
        <p className="text-xs font-bold tracking-wide text-brand-700 uppercase dark:text-brand-200">{t('guide.next')} · {t('guide.of', { n: done + 1, total: steps.length })}</p>
        <button className="-mr-2 px-2 py-2 text-sm font-medium text-stone-600 hover:text-stone-800 dark:text-stone-400" onClick={() => { saveSettings({ firstStepsDismissed: true }); setJustHidden(true); setTimeout(() => setJustHidden(false), 6000) }}>{t('firstSteps.hide')}</button>
      </div>
      <div className="mx-4 mt-1 flex gap-1" aria-hidden>
        {steps.map((s) => <span key={s.key} className={cx('h-1 flex-1 rounded-full', s.done ? 'bg-sage-500' : s === next ? 'bg-brand-400' : 'bg-sand-200 dark:bg-stone-800')} />)}
      </div>
      <div className="flex items-start gap-3 px-4 pt-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-2xl dark:bg-brand-700/25">{next.icon}</span>
        <div className="min-w-0">
          <h2 className="font-display text-lg leading-snug font-semibold">{label(next.key)}</h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">{t(`guide.why_${next.key}` as 'guide.why_photo')}</p>
          {next.key === 'install' && isIOS() && <p className="mt-1 text-xs text-stone-500">{t('firstSteps.installIos')}</p>}
        </div>
      </div>
      <div className="px-4 pt-3">
        <Link to={next.to} className="flex w-full items-center justify-center rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-600">{t(`guide.cta_${next.key}` as 'guide.cta_photo')} →</Link>
      </div>
      <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="mx-auto block px-4 py-3 text-sm font-medium text-stone-600 dark:text-stone-400">
        {all ? t('guide.hideAll') : t('guide.seeAll')} {all ? '▴' : '▾'}
      </button>
      {all && (
        <ul className="border-t border-sand-100 pb-2 dark:border-stone-800">
          {steps.map((s) => (
            <li key={s.key}>
              <Link to={s.to} className="flex items-center gap-3 px-4 py-2.5 hover:bg-sand-50 dark:hover:bg-stone-800/50">
                <span className={cx('grid h-5 w-5 shrink-0 place-items-center rounded-full ring-1', s.done ? 'bg-sage-500 text-white ring-sage-500' : 'ring-sand-200 dark:ring-stone-700')}>
                  {s.done && <IconCheck width={13} height={13} strokeWidth={3} />}
                </span>
                <span className={cx('text-sm', s.done ? 'text-stone-500 line-through' : s === next ? 'font-semibold' : '')}>{label(s.key)}</span>
                {!s.done && <span className="ml-auto text-stone-400">›</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
