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
import FirstSteps from './FirstSteps'
import FamilyWeekCard from '../family/FamilyWeekCard'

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

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="font-display text-lg text-stone-600 italic dark:text-stone-400">{t('home.hello', { name: baby.name })}</p>
        <Link to="?tour=1" className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-stone-600 ring-1 ring-sand-200 dark:bg-stone-900 dark:text-stone-300 dark:ring-stone-800">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">?</span>
          {t('home.howItWorks')}
        </Link>
      </div>

      {born ? <BornHero age={age} days={days} /> : <PregnancyHero baby={baby} settings={settings} />}

      <FamilyWeekCard baby={baby} settings={settings} />

      <FirstSteps settings={settings} garmentsCount={garments.length} />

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

      <Card>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="font-semibold">{t('home.enxovalProgress')}</h2>
          <span className="font-display text-2xl font-semibold tabular-nums">{p.pct}%</span>
        </div>
        <Progress value={p.pct} />
        <div className="mt-2 flex items-center justify-between text-sm text-stone-500">
          <span>{p.owned} {t('common.of')} {p.total}</span>
          {p.essentialsMissing > 0 && <Badge tone="warn">{t('home.essentialsMissing', { n: p.essentialsMissing })}</Badge>}
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">{t('home.alerts')}</h2>
        {alerts.length === 0 ? (
          <p className="text-sm text-stone-500">{t('home.noAlerts')}</p>
        ) : (
          <ul className="space-y-2">
            {alerts.map((a, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <IconAlert className={a.severity === 'high' ? 'mt-0.5 shrink-0 text-red-500' : a.severity === 'medium' ? 'mt-0.5 shrink-0 text-amber-500' : 'mt-0.5 shrink-0 text-stone-400'} width={18} height={18} />
                <span>{t(`alerts.${a.kind}`, { cat: a.categoryId ? categoryName(a.categoryId, locale) : '', size: sizeLabel(a.size, locale) || '—', n: a.value })}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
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
  const stage = stageInfoAt(g.weeks)
  const [weeksOpen, setWeeksOpen] = useState(false)
  const [bornOpen, setBornOpen] = useState(false)

  return (
    <>
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-400 to-brand-600 p-5 pr-3 text-white shadow-lg">
      <div className="pointer-events-none absolute -top-10 -right-10 h-48 w-48 rounded-full bg-white/10" />
      <div className="relative flex items-stretch gap-1">
        <div className="min-w-0 flex-1 py-1">
          <p className="inline-flex rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">{t('home.trimester', { n: g.trimester })}</p>
          <p className="font-display mt-2 text-[2rem] leading-[1.05] font-semibold">{t('home.pregMonth', { n: g.month })}</p>
          <p className="mt-1 text-sm font-medium opacity-95">
            {g.days ? t('home.pregWeeks', { w: g.weeks, d: g.days }) : t('home.pregWeeksExact', { w: g.weeks })}
          </p>
          <div className="mt-4 rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
            <p className="text-sm leading-snug font-semibold"><span className="mr-1 text-lg">{size.emoji}</span>{t('home.sizeOf', { fruit: size.name[locale] })}</p>
            {g.weeks >= 8 && <p className="mt-0.5 text-xs opacity-90">{t('home.approx', { cm: nf(size.cm, size.cm < 10 ? 1 : 0), weight })}</p>}
          </div>
        </div>
        <button onClick={() => setWeeksOpen(true)} className="shrink-0 self-center" aria-label={t('home.weekByWeek')}>
          <FetusArt week={g.weeks} className="animate-float h-36 w-36 drop-shadow-lg" />
        </button>
      </div>

      <div className="relative mt-4 pr-3">
        <div className="relative h-2 rounded-full bg-white/25">
          <div className="h-full rounded-full bg-white" style={{ width: `${g.progress * 100}%` }} />
          {[14 / 40, 28 / 40].map((x) => <span key={x} className="absolute top-0 h-2 w-0.5 bg-brand-500/60" style={{ left: `${x * 100}%` }} />)}
        </div>
        <div className="mt-1.5 grid grid-cols-[14fr_14fr_12fr] text-[11px] font-medium opacity-90">
          <span>{t('home.tri', { n: 1 })}</span><span>{t('home.tri', { n: 2 })}</span><span>{t('home.tri', { n: 3 })}</span>
        </div>
        <p className="mt-2 text-sm opacity-95">
          {g.daysLeft <= 14 ? t('home.anyDay') : t('home.daysLeft', { n: g.daysLeft })} · {t('home.birthSeason', { season: t(`season.${season}`), thermal: t(`thermal.${thermal}`) })}
        </p>
      </div>
    </section>

    <button onClick={() => setWeeksOpen(true)} className="flex w-full items-center gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-sand-200 dark:bg-stone-900 dark:ring-stone-800">
      <span className="min-w-0">
        <span className="block text-xs font-semibold tracking-wide text-brand-600 uppercase dark:text-brand-400">{t('home.weeksRange', { a: stage.from, b: stage.to })}</span>
        <span className="font-display block text-lg leading-snug font-semibold">{stage.title[locale]}</span>
        <span className="mt-0.5 block text-sm leading-snug text-stone-600 dark:text-stone-400">{stage.text[locale]}</span>
        <span className="mt-1.5 block text-sm font-semibold text-brand-600 dark:text-brand-400">{t('home.seeWeeks')}</span>
      </span>
    </button>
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

function BornHero({ age, days }: { age: number; days: number }) {
  const { t, locale } = useI18n()
  return (
    <section className="rounded-3xl bg-gradient-to-br from-brand-400 to-brand-600 p-6 text-white shadow-lg">
      <p className="font-display text-[2rem] leading-tight font-semibold">{age < 1 ? t('home.ageDays', { n: days }) : t('home.ageNow', { n: Math.floor(age) })}</p>
      <p className="mt-2 text-sm opacity-90">{t('home.currentSize', { size: sizeLabel(currentSize(age), locale) })}</p>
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
