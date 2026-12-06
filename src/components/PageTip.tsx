import { useI18n, type TKey } from '../i18n'
import { saveSettings } from '../db/hooks'
import type { Settings } from '../domain/types'

export type TipId = 'enxoval' | 'wardrobe' | 'gifts' | 'family'

/** One-sentence tip shown the first time someone opens a tab. Closing it never brings it back. */
export function PageTip({ id, settings }: { id: TipId; settings: Settings }) {
  const { t } = useI18n()
  if (settings.tipsSeen?.includes(id)) return null
  const close = () => saveSettings({ tipsSeen: [...new Set([...(settings.tipsSeen ?? []), id])] })
  return (
    <div role="note" className="animate-fade-up mb-4 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100 dark:bg-brand-700/20 dark:ring-brand-700/40">
      <p className="font-semibold text-ink-900 dark:text-stone-100">{t(`guide.tip_${id}_t` as TKey)}</p>
      <p className="mt-1 text-sm leading-relaxed text-stone-700 dark:text-stone-300">{t(`guide.tip_${id}` as TKey)}</p>
      <button type="button" onClick={close} className="mt-2 -mb-1 rounded-lg px-2 py-1.5 -ml-2 text-sm font-semibold text-brand-700 dark:text-brand-200">{t('guide.gotIt')} ✓</button>
    </div>
  )
}
