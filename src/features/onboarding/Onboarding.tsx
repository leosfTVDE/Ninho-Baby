import { useMemo, useState } from 'react'
import { db } from '../../db/db'
import { useI18n } from '../../i18n'
import { Button, cx, inputCls, Segmented } from '../../components/ui'
import { generateEnxoval } from '../../domain/enxoval'
import { summarizeEnxoval, THERMAL_ICON } from '../../domain/enxovalSummary'
import { sizeLabel } from '../../domain/sizes'
import { gestationAt } from '../../domain/pregnancy'
import { uid } from '../../lib/id'
import type { ClimateZone, Hemisphere, Locale, Settings, Worry } from '../../domain/types'

const TOTAL = 3
const WORRIES: { key: Worry; icon: string }[] = [
  { key: 'waste', icon: '💸' },
  { key: 'size', icon: '📏' },
  { key: 'gifts', icon: '🎁' },
  { key: 'track', icon: '🤯' },
]

/**
 * Pain-first quiz: 1) what worries them, 2) climate, 3) name + date with the
 * "where generic lists go wrong" insight for THIS baby, then a short "building" screen.
 * Works before the account exists (data stays on the device); the account comes after the result.
 */
export default function Onboarding({ settings, onExit }: { settings: Settings; onExit?: () => void }) {
  const { t, locale } = useI18n()
  const [step, setStep] = useState(1)
  const [worries, setWorries] = useState<Worry[]>(['waste', 'size', 'gifts'])
  const [name, setName] = useState('')
  const [born, setBorn] = useState<'yes' | 'no'>('no')
  const [date, setDate] = useState('')
  const [climate, setClimate] = useState<ClimateZone>(settings.climate)
  const [hemisphere, setHemisphere] = useState<Hemisphere>(settings.hemisphere)
  const [building, setBuilding] = useState(false)
  const [tick, setTick] = useState(0)

  async function setLocale(l: Locale) {
    await db.settings.put({
      ...settings,
      locale: l,
      currency: l === 'pt-BR' ? 'BRL' : l === 'pt-PT' ? 'EUR' : settings.currency === 'BRL' ? 'USD' : settings.currency,
      hemisphere: l === 'pt-BR' ? 'south' : l === 'pt-PT' ? 'north' : settings.hemisphere,
    })
    if (l === 'pt-BR') setHemisphere('south')
    if (l === 'pt-PT') setHemisphere('north')
  }

  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
  // The real list for these answers, computed on the fly: the insight uses the same numbers as the result.
  const summary = useMemo(() => {
    if (!validDate) return null
    const items = generateEnxoval({ babyId: 'preview', dueOrBirth: date, climate, hemisphere, style: settings.enxovalStyle ?? 'standard', laundryEveryDays: settings.laundryEveryDays })
    return summarizeEnxoval(items, { dueOrBirth: date, climate, hemisphere, style: settings.enxovalStyle, laundryEveryDays: settings.laundryEveryDays })
  }, [validDate, date, climate, hemisphere, settings.enxovalStyle, settings.laundryEveryDays])
  const firstSizes = summary?.bySize.slice(0, 3) ?? []
  const mixed = new Set(firstSizes.map((b) => b.thermal)).size > 1

  async function create() {
    setBuilding(true)
    const now = Date.now()
    const babyId = uid()
    const style = settings.enxovalStyle ?? 'standard'
    await db.transaction('rw', db.babies, db.items, async () => {
      await db.babies.put({ id: babyId, name: name.trim(), dueDate: date, birthDate: born === 'yes' ? date : undefined, createdAt: now, updatedAt: now })
      await db.items.bulkPut(generateEnxoval({ babyId, dueOrBirth: date, climate, hemisphere, style, laundryEveryDays: settings.laundryEveryDays }))
    })
    // A short, honest "building" moment: each line is something the list really took into account.
    for (let i = 1; i <= 4; i++) { await new Promise((r) => setTimeout(r, 420)); setTick(i) }
    const fresh = (await db.settings.get('settings')) ?? settings
    await db.settings.put({ ...fresh, climate, hemisphere, enxovalStyle: style, activeBabyId: babyId, onboarded: true, seenTour: true, worries, onbStep: 'result', welcomeSummary: false })
  }

  const canNext = step === 1 ? worries.length > 0 : step === 3 ? !!name.trim() && validDate : true
  function next(e?: React.FormEvent) {
    e?.preventDefault()
    if (!canNext || building) return
    if (step < TOTAL) setStep(step + 1)
    else create()
  }
  function back() {
    if (step > 1) setStep(step - 1)
    else onExit?.()
  }

  if (building) {
    const lines = [
      t('onboarding.build1', { name: name.trim() }),
      t('onboarding.build2', { climate: t(`climate.${climate}`).toLowerCase() }),
      t('onboarding.build3'),
      t('onboarding.build4', { name: name.trim() }),
    ]
    return (
      <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center px-8 text-center">
        <div className="h-20 w-20 animate-spin rounded-full border-[6px] border-brand-100 border-t-brand-500 dark:border-stone-800 dark:border-t-brand-400" />
        <h1 className="font-display mt-7 text-[1.6rem] leading-tight font-semibold">{t('onboarding.building', { name: name.trim() })}</h1>
        <ul className="mt-7 w-full max-w-xs space-y-2.5 text-left text-[15px]">
          {lines.map((l, i) => (
            <li key={i} className={cx('flex gap-2.5 transition-opacity duration-300', i < tick ? 'opacity-100' : 'opacity-35')}>
              <span>{i < tick ? '✅' : '⏳'}</span><span>{l}</span>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col px-5 pt-6 pb-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={back}
          className={cx('grid h-9 w-9 place-items-center rounded-full bg-white text-lg ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800', step === 1 && !onExit && 'invisible')}
          aria-label={t('common.back')}
        >‹</button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand-200 dark:bg-stone-800" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={TOTAL}>
          <div className="h-full rounded-full bg-brand-500 transition-all duration-300" style={{ width: `${(step / (TOTAL + 1)) * 100}%` }} />
        </div>
        <span className="w-9 text-right text-xs text-stone-500 tabular-nums">{step}/{TOTAL}</span>
      </div>

      <form key={step} onSubmit={next} className="animate-fade-up flex flex-1 flex-col pt-7">
        {step === 1 && (
          <>
            <div className="mb-4 flex gap-3 text-xs">
              {(['pt-BR', 'pt-PT', 'en'] as Locale[]).map((l) => (
                <button type="button" key={l} onClick={() => setLocale(l)} className={settings.locale === l ? 'font-bold text-brand-600' : 'text-stone-500'}>
                  {l === 'pt-BR' ? '🇧🇷 PT-BR' : l === 'pt-PT' ? '🇵🇹 PT-PT' : '🌍 EN'}
                </button>
              ))}
            </div>
            <p className="mb-2 text-xs font-bold tracking-widest text-brand-600 uppercase dark:text-brand-400">{t('onboarding.worryKicker')}</p>
            <Title title={t('onboarding.worryTitle')} hint={t('onboarding.worryHint')} />
            <div className="grid gap-2.5">
              {WORRIES.map(({ key, icon }) => {
                const on = worries.includes(key)
                return (
                  <button type="button" key={key} aria-pressed={on} onClick={() => setWorries(on ? worries.filter((w) => w !== key) : [...worries, key])}
                    className={cx('flex items-center gap-3 rounded-2xl px-4 py-3 text-left ring-1 transition', on ? 'bg-brand-50 ring-2 ring-brand-400 dark:bg-stone-800' : 'bg-white ring-sand-200 dark:bg-stone-900 dark:ring-stone-700')}>
                    <span className="text-2xl">{icon}</span>
                    <span className="flex-1">
                      <span className="block font-semibold leading-snug">{t(`onboarding.worry_${key}`)}</span>
                      <span className="mt-0.5 block text-[13px] text-stone-500 dark:text-stone-400">{t(`onboarding.worry_${key}_sub`)}</span>
                    </span>
                    <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-lg text-sm text-white ring-1', on ? 'bg-brand-500 ring-brand-500' : 'ring-sand-300 dark:ring-stone-600')}>{on && '✓'}</span>
                  </button>
                )
              })}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <Title title={t('onboarding.stepClimate')} hint={t('onboarding.climateHint')} />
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
            <Pain title={t('onboarding.climatePainTitle')} text={t('onboarding.climatePain')} />
          </>
        )}

        {step === 3 && (
          <>
            <Title title={t('onboarding.stepWhen')} hint={t('onboarding.stepWhenHint')} />
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">{t('onboarding.babyName')}</label>
            <input className={cx(inputCls, 'mt-1.5 py-3 text-base')} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('onboarding.babyNamePh')} autoFocus />
            <div className="mt-4"><Segmented value={born} onChange={setBorn} options={[{ value: 'no', label: t('onboarding.notBorn') }, { value: 'yes', label: t('onboarding.isBorn') }]} /></div>
            <label className="mt-4 block text-sm font-medium text-stone-700 dark:text-stone-300">{born === 'yes' ? t('onboarding.birthDate') : t('onboarding.dueDate')}</label>
            <input type="date" className={cx(inputCls, 'mt-1.5 py-3 text-base')} value={date} onChange={(e) => setDate(e.target.value)} />
            {summary && firstSizes.length > 0 && (
              <Pain title={t('onboarding.datePainTitle')}>
                <span className="mt-2 flex flex-wrap gap-1.5">
                  {firstSizes.map((b) => (
                    <span key={b.size} className="rounded-full bg-white px-2.5 py-1 text-[13px] font-semibold ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-700">
                      {THERMAL_ICON[b.thermal]} {sizeLabel(b.size, locale)} · {t(`season.${b.season}`)}
                    </span>
                  ))}
                </span>
                <span className="mt-2 block">{t(mixed ? 'onboarding.datePainMixed' : 'onboarding.datePainSame', { name: name.trim() || t('onboarding.theBaby'), weather: t(`weather.${firstSizes[0].thermal}`) })}</span>
              </Pain>
            )}
            {born === 'no' && validDate && (() => {
              const g = gestationAt(date)
              return g.daysLeft > 0 ? (
                <p className="animate-fade-up mt-3 rounded-2xl bg-sage-100 px-4 py-3 text-sm text-sage-700 dark:bg-sage-700/25 dark:text-sage-100">
                  🗓️ <b>{t('onboarding.weeksToGo', { n: Math.max(1, Math.ceil(g.daysLeft / 7)) })}</b> {g.daysLeft > 60 ? t('onboarding.calm') : ''}
                </p>
              ) : null
            })()}
          </>
        )}

        <div className="mt-auto pt-8">
          <Button className="w-full py-3.5 text-base" disabled={!canNext}>
            {step < TOTAL ? t('common.next') : t('onboarding.createFor', { name: name.trim() || t('onboarding.theBaby') })}
          </Button>
        </div>
      </form>
    </div>
  )
}

function Pain({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div role="status" className="animate-fade-up mt-5 rounded-2xl bg-brand-50 p-4 text-sm leading-relaxed text-stone-700 ring-1 ring-brand-100 dark:bg-brand-700/20 dark:text-stone-200 dark:ring-brand-700/40">
      <p className="font-bold text-brand-700 dark:text-brand-200">⚠️ {title}</p>
      {text && <p className="mt-1">{text}</p>}
      {children}
    </div>
  )
}

function Title({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-5">
      <h1 className="font-display text-[1.75rem] leading-tight font-semibold text-balance">{title}</h1>
      {hint && <p className="mt-1.5 text-sm text-stone-500 dark:text-stone-400">{hint}</p>}
    </div>
  )
}
