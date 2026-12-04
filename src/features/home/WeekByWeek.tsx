import { useEffect, useRef } from 'react'
import { useI18n } from '../../i18n'
import { Sheet, cx } from '../../components/ui'
import { FetusArt } from '../../components/FetusArt'
import { STAGE_INFO } from '../../domain/pregnancy'

/** All phases of development, with the current one highlighted. */
export default function WeekByWeek({ open, onClose, week }: { open: boolean; onClose: () => void; week: number }) {
  const { t, locale } = useI18n()
  const current = useRef<HTMLLIElement>(null)
  useEffect(() => { if (open) setTimeout(() => current.current?.scrollIntoView({ block: 'center' }), 50) }, [open])
  return (
    <Sheet open={open} onClose={onClose} title={t('home.weekByWeek')}>
      <ol className="space-y-2">
        {STAGE_INFO.map((s) => {
          const now = week >= s.from && week <= s.to || (s.to === 40 && week > 40)
          const past = week > s.to && !now
          return (
            <li key={s.id} ref={now ? current : undefined}
              className={cx('flex gap-3 rounded-2xl p-3', now ? 'bg-brand-50 ring-2 ring-brand-400 dark:bg-stone-800' : 'bg-white ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800', past && 'opacity-75')}>
              <FetusArt week={s.from} className="h-20 w-20 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wide text-brand-600 uppercase dark:text-brand-400">
                  {t('home.weeksRange', { a: s.from, b: s.to })}{now && <> · {t('home.youAreHere')}</>}
                </p>
                <p className="font-display text-lg leading-snug font-semibold">{s.title[locale]}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{s.text[locale]}</p>
              </div>
            </li>
          )
        })}
      </ol>
      <p className="mt-4 text-center text-xs text-stone-500">{t('home.weekNote')}</p>
    </Sheet>
  )
}
