import { useMemo, useState } from 'react'
import { db } from '../../db/db'
import { useI18n } from '../../i18n'
import { Button, cx, inputCls, Segmented } from '../../components/ui'
import { generateEnxoval } from '../../domain/enxoval'
import { summarizeEnxoval, THERMAL_ICON } from '../../domain/enxovalSummary'
import { sizeLabel } from '../../domain/sizes'
import { gestationAt } from '../../domain/pregnancy'
import { uid } from '../../lib/id'
import { guessRegion } from '../../domain/region'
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
  const [worries, setWorries] = useState<Worry[]>([])
  const [name, setName] = useState('')
  const [born, setBorn] = useState<'yes' | 'no'>('no')
  const [date, setDate] = useState('')
  // Nothing pre-selected: the parent chooses (a suggestion from the device's region is one tap away).
  const [climate, setClimate] = useState<ClimateZone>()
  const [hemisphere, setHemisphere] = useState<Hemisphere>()
  const guess = useMemo(() => guessRegion(settings.locale), [settings.locale])
  const [building, setBuilding] = useState(false)
  const [tick, setTick] = useState(0)

  async function setLocale(l: Locale) {
    await db.settings.put({
      ...settings,
      locale: l,
      currency: l === 'pt-BR' ? 'BRL' : l === 'pt-PT' ? 'EUR' : settings.currency === 'BRL' ? 'USD' : settings.currency,
    })
  }

  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
  const today = new Date().toISOString().slice(0, 10)
  const isoPlus = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10)
  // Due date: in the future and within a pregnancy; birth date: not in the future, at most 3 years ago.
  const dateError = !validDate ? '' : born === 'no'
    ? (date <= today ? 'onboarding.errDuePast' : date > isoPlus(300) ? 'onboarding.errDueFar' : '')
    : (date > today ? 'onboarding.errBornFuture' : date < isoPlus(-3 * 366) ? 'onboarding.errBornOld' : '')
  const dateOk = validDate && !dateError
  const nm = name.trim()
  // The real list for these answers, computed on the fly: the insight uses the same numbers as the result.
  const summary = useMemo(() => {
    if (!dateOk || !climate || !hemisphere) return null
    const items = generateEnxoval({ babyId: 'preview', dueOrBirth: date, climate, hemisphere, style: settings.enxovalStyle ?? 'standard', laundryEveryDays: settings.laundryEveryDays })
    return summarizeEnxoval(items, { dueOrBirth: date, climate, hemisphere, style: settings.enxovalStyle, laundryEveryDays: settings.laundryEveryDays })
  }, [dateOk, date, climate, hemisphere, settings.enxovalStyle, settings.laundryEveryDays])
  const firstSizes = summary?.bySize.slice(0, 3) ?? []
  const mixed = new Set(firstSizes.map((b) => b.thermal)).size > 1

  async function create() {
    if (!climate || !hemisphere) return
    setBuilding(true)
    const now = Date.now()
    const babyId = uid()
    const style = settings.enxovalStyle ?? 'standard'
    await db.transaction('rw', db.babies, db.items, async () => {
      await db.babies.put({ id: babyId, name: nm || t('onboarding.defaultName'), dueDate: date, birthDate: born === 'yes' ? date : undefined, createdAt: now, updatedAt: now })
      await db.items.bulkPut(generateEnxoval({ babyId, dueOrBirth: date, climate, hemisphere, style, laundryEveryDays: settings.laundryEveryDays }))
    })
    // A short, honest "building" moment: each line is something the list really took into account.
    for (let i = 1; i <= 4; i++) { await new Promise((r) => setTimeout(r, 420)); setTick(i) }
    const fresh = (await db.settings.get('settings')) ?? settings
    await db.settings.put({ ...fresh, climate, hemisphere, enxovalStyle: style, activeBabyId: babyId, onboarded: true, seenTour: true, worries, onbStep: 'result', welcomeSummary: false })
  }

  const canNext = step === 1 ? worries.length > 0 : step === 2 ? !!climate && !!hemisphere : dateOk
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
      nm ? t('onboarding.build1', { name: nm }) : t('onboarding.build1n'),
      t('onboarding.build2', { climate: t(`climate.${climate ?? 'temperate'}`).toLowerCase() }),
      t('onboarding.build3'),
      nm ? t('onboarding.build4', { name: nm }) : t('onboarding.build4n'),
    ]
    return (
      <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center px-8 text-center">
        <div className="h-20 w-20 animate-spin rounded-full border-[6px] border-brand-100 border-t-brand-500 dark:border-stone-800 dark:border-t-brand-400" />
        <h1 className="font-display mt-7 text-[1.6rem] leading-tight font-semibold">{nm ? t('onboarding.building', { name: nm }) : t('onboarding.buildingMine')}</h1>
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
            {settings.inviteOk && settings.inviteCode && (
              <p className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1.5 text-xs font-semibold text-sage-700 dark:bg-sage-700/25 dark:text-sage-100">✓ {t('invite.validatedShort', { code: settings.inviteCode })}</p>
            )}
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
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('onboarding.hemisphere')}>
              {(['south', 'north'] as Hemisphere[]).map((h) => (
                <button type="button" key={h} role="radio" aria-checked={hemisphere === h} onClick={() => setHemisphere(h)}
                  className={cx('rounded-2xl px-4 py-3 text-left ring-1 transition', hemisphere === h ? 'bg-brand-50 ring-2 ring-brand-400 dark:bg-stone-800' : 'bg-white ring-sand-200 dark:bg-stone-900 dark:ring-stone-700')}>
                  <span className="block font-semibold">{t(`onboarding.${h}Name`)}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-stone-500 dark:text-stone-400">{t(`onboarding.${h}Sub`)}</span>
                </button>
              ))}
            </div>
            {guess.hemisphere && (guess.hemisphere !== hemisphere || (guess.climate && guess.climate !== climate)) && (
              <div className="animate-fade-up mt-4 flex items-center gap-3 rounded-2xl bg-sage-100 px-4 py-3 text-sm text-sage-700 dark:bg-sage-700/25 dark:text-sage-100">
                <span className="flex-1">
                  📍 {guess.place ? t(`onboarding.guess${guess.place}`) : t('onboarding.guessTz')}{' '}
                  <b>{[t(`onboarding.${guess.hemisphere}Name`), guess.climate && t(`climate.${guess.climate}`)].filter(Boolean).join(' · ')}</b>
                </span>
                <button type="button" onClick={() => { setHemisphere(guess.hemisphere); if (guess.climate) setClimate(guess.climate) }} className="shrink-0 rounded-xl bg-white px-3 py-2 text-xs font-bold text-sage-700 ring-1 ring-sage-200 dark:bg-stone-900 dark:text-sage-100 dark:ring-stone-700">{t('onboarding.guessUse')}</button>
              </div>
            )}
            <Pain title={t('onboarding.climatePainTitle')} text={t('onboarding.climatePain')} />
          </>
        )}

        {step === 3 && (
          <>
            <Title title={t('onboarding.stepWhen')} hint={t('onboarding.stepWhenHint')} />
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300" htmlFor="onb-name">{t('onboarding.nameOptional')}</label>
            <input id="onb-name" className={cx(inputCls, 'mt-1.5 py-3 text-base')} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('onboarding.babyNamePh')} autoFocus />
            <div className="mt-4"><Segmented value={born} onChange={setBorn} options={[{ value: 'no', label: t('onboarding.notBorn') }, { value: 'yes', label: t('onboarding.isBorn') }]} /></div>
            <label className="mt-4 block text-sm font-medium text-stone-700 dark:text-stone-300" htmlFor="onb-date">
              {born === 'yes' ? t('onboarding.birthDate') : t('onboarding.dueDate')} <span className="font-normal text-stone-500">({t('onboarding.dateFormat')})</span>
            </label>
            {/* Native picker; iOS shows an empty box until a date is picked, so the format is drawn on top while empty. */}
            <div className="relative mt-1.5">
              <input id="onb-date" type="date" className={cx(inputCls, 'py-3 text-base', !date && 'text-transparent [&::-webkit-datetime-edit]:text-transparent', dateError && 'ring-2 ring-red-400')}
                value={date} min={born === 'no' ? isoPlus(1) : isoPlus(-3 * 366)} max={born === 'no' ? isoPlus(300) : today}
                aria-invalid={!!dateError} aria-describedby="onb-date-msg" onChange={(e) => setDate(e.target.value)} />
              {!date && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base text-stone-400">{t('onboarding.dateFormat')}</span>}
            </div>
            {dateError && <p id="onb-date-msg" role="alert" className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">{t(dateError as 'onboarding.errDuePast')}</p>}
            {summary && firstSizes.length > 0 && (
              <Pain title={t('onboarding.datePainTitle')}>
                <span className="mt-2 flex flex-wrap gap-1.5">
                  {firstSizes.map((b) => (
                    <span key={b.size} className="rounded-full bg-white px-2.5 py-1 text-[13px] font-semibold ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-700">
                      {THERMAL_ICON[b.thermal]} {sizeLabel(b.size, locale)} · {t(`season.${b.season}`)}
                    </span>
                  ))}
                </span>
                <span className="mt-2 block">{t(`${mixed ? 'onboarding.datePainMixed' : 'onboarding.datePainSame'}${nm ? '' : 'N'}` as 'onboarding.datePainMixed', { name: nm, weather: t(`weather.${firstSizes[0].thermal}`) })}</span>
              </Pain>
            )}
            {born === 'no' && dateOk && (() => {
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
          {!canNext && step < TOTAL && <p className="mb-2 text-center text-xs text-stone-500">{t(step === 1 ? 'onboarding.pickOne' : 'onboarding.pickClimate')}</p>}
          <Button className="w-full py-3.5 text-base" disabled={!canNext}>
            {step < TOTAL ? t('common.next') : nm ? t('onboarding.createFor', { name: nm }) : t('onboarding.createMine')}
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
