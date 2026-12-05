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

const stepsOf = (settings: Settings, garmentsCount: number) => [
    { key: 'enxoval', done: !!settings.enxovalVisited, to: '/enxoval' },
    { key: 'photo', done: garmentsCount > 0, to: '/guarda-roupa?add=1' },
    { key: 'gifts', done: !!settings.giftListSlug, to: '/presentes' },
    { key: 'install', done: standalone(), to: '/ajustes' },
] as const

/** True while the checklist is on Home (not dismissed and not all done). */
export const firstStepsVisible = (settings: Settings, garmentsCount: number) =>
  !settings.firstStepsDismissed && stepsOf(settings, garmentsCount).some((s) => !s.done)

/** Auto-completing onboarding checklist shown on Home until done or dismissed (with undo; can be restored in Ajustes). */
export default function FirstSteps({ settings, garmentsCount }: { settings: Settings; garmentsCount: number }) {
  const { t } = useI18n()
  const [justHidden, setJustHidden] = useState(false)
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
  if (done === steps.length) return null

  return (
    <Card className="p-0!">
      <div className="flex items-center justify-between px-4 pt-4">
        <div>
          <h2 className="font-display text-lg font-semibold">{t('firstSteps.title')}</h2>
          <p className="text-xs text-stone-600 dark:text-stone-400">{t('firstSteps.count', { n: done, total: steps.length })}</p>
        </div>
        <button className="-mr-2 px-2 py-2.5 text-sm font-medium text-stone-600 hover:text-stone-800 dark:text-stone-400" onClick={() => { saveSettings({ firstStepsDismissed: true }); setJustHidden(true); setTimeout(() => setJustHidden(false), 6000) }}>{t('firstSteps.hide')}</button>
      </div>
      <div className="mx-4 mt-3 flex gap-1">
        {steps.map((s) => <span key={s.key} className={cx('h-1 flex-1 rounded-full', s.done ? 'bg-sage-500' : 'bg-sand-200 dark:bg-stone-800')} />)}
      </div>
      <ul className="mt-2 pb-2">
        {steps.map((s) => (
          <li key={s.key}>
            <Link to={s.to} className="flex items-start gap-3 px-4 py-2.5 hover:bg-sand-50 dark:hover:bg-stone-800/50">
              <span className={cx('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ring-1', s.done ? 'bg-sage-500 text-white ring-sage-500' : 'ring-sand-200 dark:ring-stone-700')}>
                {s.done && <IconCheck width={13} height={13} strokeWidth={3} />}
              </span>
              <span className="min-w-0">
                <span className={cx('block text-sm', s.done ? 'text-stone-400 line-through' : 'font-medium')}>{t(`firstSteps.${s.key}`)}</span>
                {s.key === 'install' && !s.done && isIOS() && <span className="mt-0.5 block text-xs text-stone-500">{t('firstSteps.installIos')}</span>}
              </span>
              {!s.done && <span className="ml-auto text-stone-300">›</span>}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
