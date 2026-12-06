import { useState } from 'react'
import { db } from '../../db/db'
import { useI18n } from '../../i18n'
import { Button, cx, inputCls, Segmented } from '../../components/ui'
import { FetusArt } from '../../components/FetusArt'
import { generateEnxoval, seasonAt, thermalAt } from '../../domain/enxoval'
import { gestationAt } from '../../domain/pregnancy'
import { uid } from '../../lib/id'
import { StylePicker } from '../enxoval/EnxovalPage'
import type { ClimateZone, EnxovalStyle, Hemisphere, Locale, Settings } from '../../domain/types'

const TOTAL = 4

/** One question per screen, with a progress bar. */
export default function Onboarding({ settings }: { settings: Settings }) {
  const { t } = useI18n()
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [born, setBorn] = useState<'yes' | 'no'>('no')
  const [date, setDate] = useState('')
  const [climate, setClimate] = useState<ClimateZone>(settings.climate)
  const [hemisphere, setHemisphere] = useState<Hemisphere>(settings.hemisphere)
  const [style, setStyle] = useState<EnxovalStyle>(settings.enxovalStyle ?? 'standard')
  const [busy, setBusy] = useState(false)

  async function setLocale(locale: Locale) {
    await db.settings.put({
      ...settings,
      locale,
      currency: locale === 'pt-BR' ? 'BRL' : locale === 'pt-PT' ? 'EUR' : settings.currency === 'BRL' ? 'USD' : settings.currency,
    })
  }

  async function create() {
    setBusy(true)
    const now = Date.now()
    const babyId = uid()
    await db.transaction('rw', db.babies, db.items, db.settings, async () => {
      await db.babies.put({ id: babyId, name: name.trim(), dueDate: date, birthDate: born === 'yes' ? date : undefined, createdAt: now, updatedAt: now })
      await db.items.bulkPut(generateEnxoval({ babyId, dueOrBirth: date, climate, hemisphere, style, laundryEveryDays: settings.laundryEveryDays }))
      await db.settings.put({ ...settings, climate, hemisphere, enxovalStyle: style, activeBabyId: babyId, onboarded: true, seenTour: true, welcomeSummary: true })
    })
  }

  const canNext = step === 1 ? !!name.trim() : step === 3 ? !!date : true
  function next(e?: React.FormEvent) {
    e?.preventDefault()
    if (!canNext || busy) return
    if (step < TOTAL) setStep(step + 1)
    else create()
  }

  const g = born === 'no' && date ? gestationAt(date) : null
  const th = born === 'no' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? (() => {
    const d = new Date(date + 'T12:00:00')
    const thermal = thermalAt(d, climate, hemisphere)
    return { season: seasonAt(d, hemisphere), thermal, icon: thermal === 'hot' ? '☀️' : thermal === 'cold' ? '❄️' : '🍃' }
  })() : null
  const showPreview = g && g.weeks >= 4 && g.daysLeft > 0

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-5 pt-6 pb-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setStep(step - 1)}
          className={cx('grid h-9 w-9 place-items-center rounded-full bg-white text-lg ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800', step === 1 && 'invisible')}
          aria-label={t('common.back')}
        >‹</button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand-200 dark:bg-stone-800" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={TOTAL}>
          <div className="h-full rounded-full bg-brand-500 transition-all duration-300" style={{ width: `${(step / TOTAL) * 100}%` }} />
        </div>
        <span className="w-9 text-right text-xs text-stone-500 tabular-nums">{step}/{TOTAL}</span>
      </div>

      <form key={step} onSubmit={next} className="animate-fade-up flex flex-1 flex-col pt-8">
        {step === 1 && (
          <>
            <div className="mb-8 flex items-center gap-3">
              <img src="/favicon.svg" alt="" className="h-12 w-12" />
              <div>
                <p className="font-display text-xl font-semibold">{t('onboarding.welcome')}</p>
                <div className="mt-0.5 flex gap-3 text-xs">
                  {(['pt-BR', 'pt-PT', 'en'] as Locale[]).map((l) => (
                    <button type="button" key={l} onClick={() => setLocale(l)} className={settings.locale === l ? 'font-bold text-brand-600' : 'text-stone-500'}>
                      {l === 'pt-BR' ? '🇧🇷 PT-BR' : l === 'pt-PT' ? '🇵🇹 PT-PT' : '🌍 EN'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <Title title={t('onboarding.stepName')} hint={t('onboarding.stepNameHint')} />
            <input className={cx(inputCls, 'py-3.5 text-lg')} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('onboarding.babyNamePh')} autoFocus />
            <p className="mt-6 text-sm leading-relaxed text-stone-500">{t('onboarding.intro')}</p>
          </>
        )}

        {step === 3 && (
          <>
            <Title title={t(born === 'yes' ? 'onboarding.stepDateBorn' : 'onboarding.stepDateName', { name: name.trim() })} />
            <Segmented value={born} onChange={setBorn} options={[{ value: 'no', label: t('onboarding.no') }, { value: 'yes', label: t('onboarding.yes') }]} />
            <label className="mt-5 block text-sm font-medium text-stone-700 dark:text-stone-300">{born === 'yes' ? t('onboarding.birthDate') : t('onboarding.dueDate')}</label>
            <input type="date" className={cx(inputCls, 'mt-1.5 py-3.5 text-lg')} value={date} onChange={(e) => setDate(e.target.value)} />
            {th && (
              // What changes for THIS baby, right away (season + climate of the birth).
              <div role="status" className="animate-fade-up mt-6 rounded-2xl bg-brand-50 p-4 text-[15px] leading-relaxed dark:bg-brand-700/20">
                <p className="mb-1 text-sm font-bold text-brand-700 dark:text-brand-200">{t('onboarding.insightTitle', { icon: th.icon, seasonIn: t(`seasonIn.${th.season}`), weather: t(`weather.${th.thermal}`) })}</p>
                <p className="text-stone-700 dark:text-stone-200">{t(`onboarding.insight_${th.thermal}`)}</p>
              </div>
            )}
            {showPreview && (
              <div className="animate-fade-up mt-3 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 p-3 pl-4 text-white">
                <p className="font-display flex-1 text-lg leading-snug">{t('onboarding.preview', { w: g.weeks, m: g.month })} {g.daysLeft > 60 && <span className="block text-sm font-sans opacity-90">{t('onboarding.calm')}</span>}</p>
                <FetusArt week={g.weeks} className="h-20 w-20 shrink-0 drop-shadow-md" />
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <Title title={t('onboarding.stepClimate')} hint={t('onboarding.stepClimateHint')} />
            <div className="grid gap-2">
              {(['tropical', 'temperate', 'cold'] as ClimateZone[]).map((c) => (
                <button type="button" key={c} onClick={() => setClimate(c)}
                  className={cx('flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left ring-1 transition', climate === c ? 'bg-brand-50 ring-2 ring-brand-400 dark:bg-stone-800' : 'bg-white ring-sand-200 dark:bg-stone-900 dark:ring-stone-700')}>
                  <span className="text-2xl">{c === 'tropical' ? '☀️' : c === 'temperate' ? '🍂' : '❄️'}</span>
                  <span className="font-medium">{t(`climate.${c}`)}</span>
                </button>
              ))}
            </div>
            <p className="mt-6 mb-1.5 text-sm font-medium text-stone-700 dark:text-stone-300">{t('onboarding.hemisphere')}</p>
            <Segmented value={hemisphere} onChange={setHemisphere} options={[{ value: 'south', label: t('onboarding.south') }, { value: 'north', label: t('onboarding.north') }]} />
          </>
        )}

        {step === 4 && (
          <>
            <Title title={t('onboarding.style')} hint={t('onboarding.stepStyleHint')} />
            <StylePicker value={style} onChange={setStyle} />
          </>
        )}

        <div className="mt-auto pt-8">
          <Button className="w-full py-3.5 text-base" disabled={!canNext || busy}>
            {step < TOTAL ? t('common.next') : t('onboarding.create')}
          </Button>
        </div>
      </form>
    </div>
  )
}

function Title({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-5">
      <h1 className="font-display text-[1.75rem] leading-tight font-semibold">{title}</h1>
      {hint && <p className="mt-1.5 text-sm text-stone-500 dark:text-stone-400">{hint}</p>}
    </div>
  )
}
