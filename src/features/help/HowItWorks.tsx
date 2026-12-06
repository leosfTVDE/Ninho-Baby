import { useState } from 'react'
import { useI18n } from '../../i18n'
import { Button, cx, useBackClose } from '../../components/ui'
import { IconCamera, IconGift, IconList, IconWash } from '../../components/icons'
import type { Locale } from '../../domain/types'

type L = Record<Locale, string>
const l = (pt: string, pp: string, en: string): L => ({ 'pt-BR': pt, 'pt-PT': pp, en })

const SLIDES = [
  {
    key: 's1', Icon: IconList, bg: 'from-brand-100 to-brand-200', fg: 'text-brand-700',
    chips: [l('☀️ Nasce no verão', '☀️ Nasce no verão', '☀️ Born in summer'), l('Body RN · 7', 'Body RN · 7', 'Bodysuit NB · 7'), l('− 6 +', '− 6 +', '− 6 +')],
  },
  {
    key: 's2', Icon: IconCamera, bg: 'from-sage-100 to-[#cfe3d6]', fg: 'text-sage-700',
    chips: [l('✨ Body · P · rosa', '✨ Body · P · rosa', '✨ Bodysuit · 0-3M · pink'), l('92% de certeza', '92% de certeza', '92% sure')],
  },
  {
    key: 's3', Icon: IconWash, bg: 'from-sand-100 to-sand-200', fg: 'text-stone-600',
    chips: [l('✓ Usou hoje', '✓ Usou hoje', '✓ Worn today'), l('🧺 3 na lavanderia', '🧺 3 na lavandaria', '🧺 3 in the wash'), l('⚠️ RN ficando pequeno', '⚠️ RN a ficar pequeno', '⚠️ NB getting small')],
  },
  {
    key: 's4', Icon: IconGift, bg: 'from-brand-50 to-sage-100', fg: 'text-brand-600',
    chips: [l('🎁 Reservado pela vovó', '🎁 Reservado pela avó', '🎁 Reserved by Grandma'), l('WhatsApp ↗', 'WhatsApp ↗', 'WhatsApp ↗')],
  },
] as const

/** Full-screen "Como funciona" walkthrough. */
export default function HowItWorks({ onClose }: { onClose: () => void }) {
  const { t, locale } = useI18n()
  const [i, setI] = useState(0)
  const s = SLIDES[i]
  const last = i === SLIDES.length - 1
  useBackClose(true, onClose)
  const chipPos = ['left-4 top-5', 'right-4 bottom-14', 'left-5 bottom-4']

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" role="dialog" aria-modal aria-label={t('home.howItWorks')}>
      <div className="safe-bottom flex h-[100dvh] w-full flex-col bg-sand-50 sm:h-auto sm:max-w-md sm:rounded-3xl dark:bg-stone-950">
        <div className="safe-top flex items-center justify-between px-6 pt-5">
          <div className="flex gap-1.5">
            {SLIDES.map((_, k) => (
              <button key={k} aria-label={`${k + 1}`} onClick={() => setI(k)} className={cx('h-1.5 rounded-full transition-all', k === i ? 'w-6 bg-brand-500' : 'w-1.5 bg-sand-200 dark:bg-stone-700')} />
            ))}
          </div>
          <button onClick={onClose} className={cx('text-sm font-medium text-stone-500', last && 'invisible')}>{t('tour.skip')}</button>
        </div>

        <div key={i} className="animate-fade-up flex flex-1 flex-col px-6 pt-6">
          <div className={cx('relative mx-auto grid aspect-square w-full max-w-[300px] place-items-center rounded-[2rem] bg-gradient-to-br dark:opacity-90', s.bg)}>
            <div className={cx('grid h-24 w-24 place-items-center rounded-3xl bg-white/80 shadow-sm', s.fg)}>
              <s.Icon width={48} height={48} strokeWidth={1.5} />
            </div>
            {s.chips.map((c, k) => (
              <span key={k} className={cx('absolute rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink-900 shadow-md', chipPos[k])}>{c[locale]}</span>
            ))}
          </div>
          <p className="mt-8 text-xs font-semibold tracking-widest text-brand-600 uppercase dark:text-brand-400">{i + 1} / {SLIDES.length}</p>
          <h2 className="font-display mt-1 text-3xl leading-tight font-semibold">{t(`tour.${s.key}t`)}</h2>
          <p className="mt-3 text-base leading-relaxed text-stone-600 dark:text-stone-400">{t(`tour.${s.key}b`)}</p>
        </div>

        <div className="flex gap-3 px-6 pt-4 pb-6">
          {i > 0 && <Button variant="secondary" className="py-3" onClick={() => setI(i - 1)}>{t('common.back')}</Button>}
          <Button className="flex-1 py-3 text-base" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? t('tour.start') : t('tour.next')}</Button>
        </div>
      </div>
    </div>
  )
}
