import { useLiveQuery } from 'dexie-react-hooks'
import { useI18n } from '../../i18n'
import { db } from '../../db/db'
import { Button } from '../../components/ui'
import { summarizeEnxoval, THERMAL_ICON } from '../../domain/enxovalSummary'
import { sizeLabel } from '../../domain/sizes'
import type { Baby, Settings, Worry } from '../../domain/types'

const ICON: Record<Worry, string> = { waste: '💸', size: '📏', gifts: '🎁', track: '📷' }

/** Result ("aha") screen: their own numbers, and each worry they picked, answered. */
export default function EnxovalReady({ baby, settings, onNext }: { baby: Baby; settings: Settings; onNext: () => void }) {
  const { t, locale } = useI18n()
  // No name given in the quiz: the baby is saved as "Bebê", and texts switch to "o seu enxoval" instead of "o enxoval de Bebê".
  const unnamed = baby.name === t('onboarding.defaultName')
  const items = useLiveQuery(() => db.items.where('babyId').equals(baby.id).toArray(), [baby.id])
  if (!items) return null
  const s = summarizeEnxoval(items, {
    dueOrBirth: baby.birthDate ?? baby.dueDate,
    climate: settings.climate, hemisphere: settings.hemisphere,
    style: settings.enxovalStyle, laundryEveryDays: settings.laundryEveryDays,
  })
  const saved = Math.max(0, s.ignoringSeason - s.clothing)
  const picked = settings.worries?.length ? settings.worries : (['waste', 'size', 'gifts'] as Worry[])
  // Gifts last: it leads into the bonus screen.
  const order: Worry[] = ['waste', 'size', 'track', 'gifts']
  const rows = order.filter((w) => picked.includes(w))

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-6">
      <div className="animate-fade-up text-center">
        <div className="text-4xl">💛</div>
        <h1 className="font-display mt-1 text-[1.75rem] leading-tight font-semibold text-balance">{t(unnamed ? 'ready.titleN' : 'ready.title', { name: baby.name })}</h1>
        <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">{t('ready.sub')}</p>
      </div>

      <div className="animate-fade-up mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-sage-100 p-4 dark:bg-sage-700/25">
          <p className="font-display text-4xl font-semibold text-sage-700 dark:text-sage-100">{s.clothing}</p>
          <p className="mt-1 text-[13px] leading-snug font-semibold">{t(unnamed ? 'ready.clothingN' : 'ready.clothing', { name: baby.name })}</p>
        </div>
        <div className="rounded-2xl bg-sand-100 p-4 dark:bg-stone-800">
          <p className="font-display text-4xl font-semibold text-stone-400 line-through decoration-2">{s.ignoringSeason}</p>
          <p className="mt-1 text-[13px] leading-snug text-stone-600 dark:text-stone-400">{t('ready.generic')}</p>
        </div>
      </div>

      <p className="mt-5 mb-2 text-xs font-bold tracking-wide text-stone-500 uppercase">{t('ready.solved')}</p>
      <div className="space-y-2">
        {rows.map((w) => (
          <div key={w} className="animate-fade-up flex items-start gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800">
            <span className="text-2xl leading-none">{ICON[w]}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug">
                {w === 'waste' ? (saved > 0 ? t('ready.saved', { n: saved }) : t('ready.sameTitle')) : t(`ready.solved_${w}`)}
              </p>
              {w === 'size' ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {s.bySize.map((b) => (
                    <span key={b.size} className="rounded-full bg-sand-50 px-2.5 py-1 text-xs font-semibold ring-1 ring-sand-200 dark:bg-stone-800 dark:ring-stone-700">
                      {THERMAL_ICON[b.thermal]} {sizeLabel(b.size, locale)} · {b.pieces}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-0.5 text-[13px] text-stone-600 dark:text-stone-400">
                  {w === 'waste' ? (saved > 0 ? t(unnamed ? 'ready.savedSubN' : 'ready.savedSub', { name: baby.name }) : t('ready.same')) : t(`ready.solved_${w}_sub`)}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-auto pt-6">
        <Button className="w-full py-3.5 text-base" onClick={onNext}>{t('common.next')}</Button>
      </div>
    </div>
  )
}
