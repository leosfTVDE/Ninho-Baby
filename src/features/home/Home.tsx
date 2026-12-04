import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { useGarments, useItems } from '../../db/hooks'
import { Badge, Card, Progress } from '../../components/ui'
import { IconAlert, IconCamera, IconList } from '../../components/icons'
import { progress, seasonAt, thermalAt } from '../../domain/enxoval'
import { babyRef, computeAlerts } from '../../domain/stock'
import { ageInMonths, currentSize, sizeLabel } from '../../domain/sizes'
import { categoryName } from '../../domain/catalog'
import { entitlementsFor } from '../../domain/plans'
import type { Baby, Settings } from '../../domain/types'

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
  const birthDate = new Date(ref + 'T12:00:00')
  const season = seasonAt(birthDate, settings.hemisphere)
  const thermal = thermalAt(birthDate, settings.climate, settings.hemisphere)

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-gradient-to-br from-brand-400 to-brand-600 p-6 text-white shadow-lg">
        <p className="text-sm opacity-90">{t('home.hello', { name: baby.name })}</p>
        <p className="mt-1 text-3xl font-bold">
          {born ? (age < 1 ? t('home.ageDays', { n: days }) : t('home.ageNow', { n: Math.floor(age) })) : t('home.weeksLeft', { n: Math.max(0, Math.ceil(-days / 7)) })}
        </p>
        <p className="mt-2 text-sm opacity-90">
          {born ? t('home.currentSize', { size: sizeLabel(currentSize(age), locale) }) : t('home.birthSeason', { season: t(`season.${season}`), thermal: t(`thermal.${thermal}`) })}
        </p>
      </section>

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
          <span className="text-2xl font-bold tabular-nums">{p.pct}%</span>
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
