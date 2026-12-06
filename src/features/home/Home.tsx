import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { useGarments, useItems } from '../../db/hooks'
import { Badge, Button, Card, Progress, Sheet, inputCls } from '../../components/ui'
import { db } from '../../db/db'
import { touch } from '../../db/hooks'
import { recalcEnxoval } from '../../db/enxovalOps'
import { IconAlert, IconCamera, IconList } from '../../components/icons'
import { progress, seasonAt, thermalAt } from '../../domain/enxoval'
import { babyRef, computeAlerts } from '../../domain/stock'
import { ageInMonths, currentSize, sizeLabel } from '../../domain/sizes'
import { categoryName } from '../../domain/catalog'
import { entitlementsFor } from '../../domain/plans'
import { gestationAt, sizeAtWeek, stageInfoAt } from '../../domain/pregnancy'
import { FetusArt } from '../../components/FetusArt'
import WeekByWeek from './WeekByWeek'
import type { Baby, Settings } from '../../domain/types'
import FirstSteps, { firstStepsVisible } from './FirstSteps'
import FamilyWeekCard from '../family/FamilyWeekCard'
import { BuyNowCard } from '../enxoval/Timeline'
import { buildTimeline } from '../../domain/timeline'

export default function Home({ baby, settings }: { baby: Baby; settings: Settings }) {
  const { t, locale } = useI18n()
  const items = useItems(baby.id)
  const garments = useGarments(baby.id)
  const p = progress(items, garments)
  const ref = babyRef(baby)
  const age = ageInMonths(ref)
  const days = Math.floor(age * 30.4375)
  const born = !!baby.birthDate || age >= 0
  let alerts = computeAlerts(baby, garments, settings.laundryEveryDays)
  if (entitlementsFor(settings.plan).stockAlerts === 'basic') alerts = alerts.slice(0, 3)
  // Stock/laundry alerts only mean something once there are clothes or the baby is here.
  const showAlerts = alerts.length > 0 && (born || garments.length > 0)
  const steps = firstStepsVisible(settings, garments.length)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-lg text-stone-600 italic dark:text-stone-400">{t('home.hello', { name: baby.name })}</h1>
        <Link to="?tour=1" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 ring-1 ring-brand-100 dark:bg-stone-800 dark:text-brand-200 dark:ring-stone-700">
          <span className="grid h-4 w-4 place-items-center rounded-full bg-brand-500 text-[10px] font-bold text-white">?</span>
          {t('home.howItWorks')}
        </Link>
      </div>

      {born ? <BornHero age={age} days={days} /> : <PregnancyHero baby={baby} settings={settings} />}

      <FirstSteps settings={settings} garmentsCount={garments.length} />

      <BuyNowCard timeline={buildTimeline(baby, items, garments, settings.climate, settings.hemisphere)} />

      <FamilyWeekCard baby={baby} settings={settings} />

      {!born && <StageCard baby={baby} />}

      {!steps && (
        <div className="grid grid-cols-2 gap-3">
          <Link to="/guarda-roupa?add=1" className="flex items-center gap-3 rounded-2xl bg-white p-4 font-semibold ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800">
            <span className="rounded-xl bg-brand-100 p-2 text-brand-700 dark:bg-brand-700/30 dark:text-brand-200"><IconCamera /></span>
            <span className="text-sm">{t('home.quickAdd')}</span>
          </Link>
          <Link to="/enxoval?f=missing" className="flex items-center gap-3 rounded-2xl bg-white p-4 font-semibold ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800">
            <span className="rounded-xl bg-sage-100 p-2 text-sage-700 dark:bg-sage-700/30 dark:text-sage-100"><IconList /></span>
            <span className="text-sm">{t('home.quickList')}</span>
          </Link>
        </div>
      )}

      {p.total === 0 ? (
        <Link to="/enxoval" className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sage-100 text-sage-700 dark:bg-sage-700/30 dark:text-sage-100"><IconList /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg leading-snug font-semibold">{t('home.enxovalEmpty', { name: baby.name })}</h2>
            <p className="text-sm text-stone-600 dark:text-stone-400">{t('home.enxovalEmptyHint')}</p>
          </div>
          <span className="text-stone-400" aria-hidden>›</span>
        </Link>
      ) : (
        <Card>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="font-display text-lg font-semibold">{t('home.enxovalProgress')}</h2>
            <span className="font-display text-2xl font-semibold tabular-nums">{p.pct}%</span>
          </div>
          <Progress value={p.pct} />
          <div className="mt-2 flex items-center justify-between text-sm text-stone-600 dark:text-stone-400">
            <span>{p.owned} {t('common.of')} {p.total}</span>
            {p.essentialsMissing > 0 && <Badge tone="warn">{t('home.essentialsMissing', { n: p.essentialsMissing })}</Badge>}
          </div>
        </Card>
      )}

      {showAlerts && (
        <Card>
          <h2 className="font-display mb-3 text-lg font-semibold">{t('home.alerts')}</h2>
          <ul className="space-y-2">
            {alerts.map((a, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <IconAlert className={a.severity === 'high' ? 'mt-0.5 shrink-0 text-red-500' : a.severity === 'medium' ? 'mt-0.5 shrink-0 text-amber-500' : 'mt-0.5 shrink-0 text-stone-400'} width={18} height={18} />
                <span>{t(`alerts.${a.kind}`, { cat: a.categoryId ? categoryName(a.categoryId, locale) : '', size: sizeLabel(a.size, locale) || '—', n: a.value })}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

function PregnancyHero({ baby, settings }: { baby: Baby; settings: Settings }) {
  const { t, locale } = useI18n()
  const g = gestationAt(baby.dueDate)
  const size = sizeAtWeek(g.weeks)
  const due = new Date(baby.dueDate + 'T12:00:00')
  const season = seasonAt(due, settings.hemisphere)
  const thermal = thermalAt(due, settings.climate, settings.hemisphere)
  const nf = (n: number, d = 0) => n.toLocaleString(locale, { maximumFractionDigits: d })
  const weight = size.grams >= 1000 ? `${nf(size.grams / 1000, 1)} kg` : `${nf(Math.max(1, size.grams))} g`
  const [weeksOpen, setWeeksOpen] = useState(false)
  const [bornOpen, setBornOpen] = useState(false)

  return (
    <>
    {/* Darker terracotta so white text stays readable (WCAG AA) in daylight. */}
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#b9553a] to-brand-700 p-5 pr-3 text-white shadow-lg">
      <div className="pointer-events-none absolute -top-10 -right-10 h-48 w-48 rounded-full bg-white/10" />
      <div className="relative flex items-center gap-1">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wide uppercase">{t('home.pregSub', { m: g.month, t: g.trimester })}</p>
          <h2 className="font-display mt-1 text-[2rem] leading-[1.05] font-semibold">
            {t('home.pregBig', { w: g.weeks })}
            {g.days > 0 && <span className="ml-1.5 align-middle font-sans text-sm font-medium">{t('home.pregDays', { d: g.days })}</span>}
          </h2>
          <div className="mt-3 rounded-2xl bg-black/15 p-2.5">
            <p className="text-sm leading-snug font-semibold"><span className="mr-1 text-lg">{size.emoji}</span>{t('home.sizeOf', { fruit: size.name[locale] })}</p>
            {g.weeks >= 8 && <p className="mt-0.5 text-xs">{t('home.approx', { cm: nf(size.cm, size.cm < 10 ? 1 : 0), weight })}</p>}
          </div>
        </div>
        <button onClick={() => setWeeksOpen(true)} className="shrink-0" aria-label={t('home.weekByWeek')}>
          <FetusArt week={g.weeks} className="animate-float h-28 w-28 drop-shadow-lg sm:h-36 sm:w-36" />
        </button>
      </div>

      <div className="relative mt-3 pr-3">
        <div className="relative h-2 rounded-full bg-white/25" role="progressbar" aria-valuemin={0} aria-valuemax={40} aria-valuenow={g.weeks} aria-valuetext={t('home.progressLabel', { w: g.weeks, t: g.trimester })}>
          <div className="h-full rounded-full bg-white" style={{ width: `${g.progress * 100}%` }} />
          {[14 / 40, 28 / 40].map((x) => <span key={x} aria-hidden className="absolute top-0 h-2 w-0.5 bg-brand-700/70" style={{ left: `${x * 100}%` }} />)}
        </div>
        <div className="mt-1.5 grid grid-cols-[14fr_14fr_12fr] text-xs font-medium" aria-hidden>
          <span>{t('home.tri', { n: 1 })}</span><span>{t('home.tri', { n: 2 })}</span><span>{t('home.tri', { n: 3 })}</span>
        </div>
        <p className="mt-2 text-sm">
          {g.daysLeft <= 14 ? t('home.anyDay') : t('home.weeksLeftShort', { w: Math.round(g.daysLeft / 7), n: g.daysLeft })} · {t('home.birthSeason', { seasonIn: t(`seasonIn.${season}`), weather: t(`weather.${thermal}`) })}
        </p>
      </div>
    </section>

    {g.daysLeft <= 28 && (
      <button onClick={() => setBornOpen(true)} className="flex w-full items-center justify-between rounded-2xl bg-sage-100 px-4 py-3.5 text-left font-semibold text-sage-700 dark:bg-sage-700/25 dark:text-sage-100">
        <span>🎉 {t('home.bornAsk', { name: baby.name })}</span><span>›</span>
      </button>
    )}
    <WeekByWeek open={weeksOpen} onClose={() => setWeeksOpen(false)} week={g.weeks} />
    <BornSheet open={bornOpen} onClose={() => setBornOpen(false)} baby={baby} />
    </>
  )
}

/** This stage of the pregnancy, opening the week-by-week guide. Sits below the family card. */
function StageCard({ baby }: { baby: Baby }) {
  const { t, locale } = useI18n()
  const g = gestationAt(baby.dueDate)
  const stage = stageInfoAt(g.weeks)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex w-full items-center gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800">
        <span className="min-w-0">
          <span className="block text-xs font-semibold tracking-wide text-brand-700 uppercase dark:text-brand-200">{t('home.weeksRange', { a: stage.from, b: stage.to })}</span>
          <span role="heading" aria-level={2} className="font-display block text-lg leading-snug font-semibold">{stage.title[locale]}</span>
          <span className="mt-0.5 block text-sm leading-snug text-stone-600 dark:text-stone-400">{stage.text[locale]}</span>
          <span className="mt-1.5 block text-sm font-semibold text-brand-700 dark:text-brand-200">{t('home.seeWeeks')}</span>
        </span>
      </button>
      <WeekByWeek open={open} onClose={() => setOpen(false)} week={g.weeks} />
    </>
  )
}

function BornHero({ age, days }: { age: number; days: number }) {
  const { t, locale } = useI18n()
  return (
    <section className="rounded-3xl bg-gradient-to-br from-[#b9553a] to-brand-700 p-6 text-white shadow-lg">
      <h2 className="font-display text-[2rem] leading-tight font-semibold">{age < 1 ? t('home.ageDays', { n: days }) : t('home.ageNow', { n: Math.floor(age) })}</h2>
      <p className="mt-2 text-sm">{t('home.currentSize', { size: sizeLabel(currentSize(age), locale) })}</p>
    </section>
  )
}

/** "O bebê nasceu!" — records the birth date; the app switches to day-to-day mode. */
function BornSheet({ open, onClose, baby }: { open: boolean; onClose: () => void; baby: Baby }) {
  const { t } = useI18n()
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [busy, setBusy] = useState(false)
  return (
    <Sheet open={open} onClose={onClose} title={t('home.bornTitle', { name: baby.name })}>
      <p className="mb-4 text-sm text-stone-600 dark:text-stone-400">{t('home.bornHint')}</p>
      <label className="mb-1.5 block text-sm font-medium">{t('onboarding.birthDate')}</label>
      <input type="date" className={inputCls} value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
      <Button className="mt-5 w-full py-3" disabled={!date || busy} onClick={async () => {
        setBusy(true)
        await db.babies.put(touch({ ...baby, birthDate: date }))
        await recalcEnxoval(baby.id)
        setBusy(false); onClose()
      }}>{t('home.bornSave')}</Button>
    </Sheet>
  )
}
