import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { db } from '../../db/db'
import { saveSettings } from '../../db/hooks'
import { Button } from '../../components/ui'
import { summarizeEnxoval } from '../../domain/enxovalSummary'
import { sizeLabel } from '../../domain/sizes'
import type { Baby, Settings } from '../../domain/types'

const ICON = { hot: '☀️', mild: '🍃', cold: '❄️' } as const

/** Right after onboarding: the family's own numbers ("aha" moment), then one first action. */
export default function EnxovalReady({ baby, settings }: { baby: Baby; settings: Settings }) {
  const { t, locale } = useI18n()
  const nav = useNavigate()
  const items = useLiveQuery(() => db.items.where('babyId').equals(baby.id).toArray(), [baby.id])
  if (!items) return null
  const s = summarizeEnxoval(items, {
    dueOrBirth: baby.birthDate ?? baby.dueDate,
    climate: settings.climate, hemisphere: settings.hemisphere,
    style: settings.enxovalStyle, laundryEveryDays: settings.laundryEveryDays,
  })
  const saved = Math.max(0, s.ignoringSeason - s.clothing)
  const go = async (to: string) => { await saveSettings({ welcomeSummary: false }); nav(to) }

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-6">
      <div className="animate-fade-up text-center">
        <h1 className="font-display text-[1.85rem] leading-tight font-semibold text-balance">{t('ready.title', { name: baby.name })} 💛</h1>
        <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">{t('ready.sub')}</p>
      </div>

      <div className="animate-fade-up mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-sage-100 p-4 dark:bg-sage-700/25">
          <p className="font-display text-4xl font-semibold text-sage-700 dark:text-sage-100">{s.clothing}</p>
          <p className="mt-1 text-[13px] leading-snug font-semibold">{t('ready.clothing', { name: baby.name })}</p>
        </div>
        <div className="rounded-2xl bg-sand-100 p-4 dark:bg-stone-800">
          <p className="font-display text-4xl font-semibold text-stone-400 line-through decoration-2">{s.ignoringSeason}</p>
          <p className="mt-1 text-[13px] leading-snug text-stone-600 dark:text-stone-400">{t('ready.generic')}</p>
        </div>
      </div>

      <div className="animate-fade-up mt-3 rounded-2xl bg-white p-4 text-center ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800">
        {saved > 0 ? (
          <>
            <p className="font-display text-2xl font-semibold text-brand-700 dark:text-brand-200">{t('ready.saved', { n: saved })}</p>
            <p className="mt-1 text-[13px] text-stone-600 dark:text-stone-400">{t('ready.savedSub')}</p>
          </>
        ) : <p className="text-sm text-stone-600 dark:text-stone-400">{t('ready.same')}</p>}
      </div>

      <p className="mt-5 mb-2 text-xs font-bold tracking-wide text-stone-500 uppercase">{t('ready.bySize')}</p>
      <div className="flex flex-wrap gap-2">
        {s.bySize.map((b) => (
          <span key={b.size} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-700">
            {ICON[b.thermal]} {sizeLabel(b.size, locale)} · {b.pieces}
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs text-stone-500">{t('ready.lines', { n: s.lines })}</p>

      {/* The gift link is what avoids repeated clothes and wrong sizes (and store returns). */}
      <div className="animate-fade-up mt-5 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100 dark:bg-brand-700/20 dark:ring-brand-700/40">
        <p className="font-semibold">{t('ready.giftTitle')}</p>
        <p className="mt-1 text-sm leading-relaxed text-stone-700 dark:text-stone-300">{t('ready.giftText')}</p>
        <button type="button" onClick={() => go('/presentes')} className="mt-2 -ml-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-brand-700 dark:text-brand-200">🔗 {t('ready.giftCta')} →</button>
      </div>

      <div className="mt-auto space-y-1 pt-5">
        <Button className="w-full py-3.5 text-base" onClick={() => go('/enxoval')}>{t('ready.cta')}</Button>
        <button type="button" className="w-full py-2.5 text-sm font-semibold text-brand-700 dark:text-brand-200" onClick={() => go('/guarda-roupa?add=1')}>📷 {t('ready.photo')}</button>
      </div>
    </div>
  )
}
