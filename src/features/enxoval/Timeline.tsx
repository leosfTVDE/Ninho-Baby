import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { db } from '../../db/db'
import { saveSettings, touch } from '../../db/hooks'
import { Button, Card, cx, inputCls, Sheet } from '../../components/ui'
import { CATEGORY_BY_ID, categoryName } from '../../domain/catalog'
import { sizeLabel } from '../../domain/sizes'
import { THERMAL_ICON } from '../../domain/enxovalSummary'
import { buyNow, daysUntil, type Milestone } from '../../domain/timeline'
import type { Baby, Settings } from '../../domain/types'

const ICON: Record<string, string> = { bag: '🧳', arrival: '👶', month1: '🍼' }
const iconOf = (m: Milestone) => ICON[m.key] ?? '📏'

/** Short date in the family's language, e.g. "6 fev". */
export function shortDate(d: Date, locale: Settings['locale']) {
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'short' }).replace('.', '')
}

export function useMilestoneLabel() {
  const { t, locale } = useI18n()
  return (m: Milestone) => (m.size ? t('timeline.size', { size: sizeLabel(m.size, locale) }) : t(`timeline.${m.key as 'bag' | 'arrival' | 'month1'}`))
}

function StatusTag({ m }: { m: Milestone }) {
  const { t, locale } = useI18n()
  const cls = m.status === 'done' ? 'bg-sage-100 text-sage-700 dark:bg-sage-700/30 dark:text-sage-100'
    : m.status === 'late' || m.status === 'soon' ? 'bg-brand-100 text-brand-700 dark:bg-brand-700/30 dark:text-brand-200'
      : 'bg-sand-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
  const text = m.status === 'done' ? t('timeline.ready') : m.status === 'late' ? t('timeline.now') : t('timeline.until', { date: shortDate(m.deadline, locale) })
  return <span className={cx('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold', cls)}>{text}{m.week && m.status !== 'done' ? ` · ${t('timeline.week', { n: m.week })}` : ''}</span>
}

/** Vertical timeline: today, baby shower, bag, arrival, birth, then each size. */
export default function Timeline({ baby, settings, timeline }: { baby: Baby; settings: Settings; timeline: Milestone[] }) {
  const { t, locale } = useI18n()
  const label = useMilestoneLabel()
  const [open, setOpen] = useState<Milestone | null>(null)
  const [editShower, setEditShower] = useState(false)
  const now = new Date()
  const ref = new Date((baby.birthDate ?? baby.dueDate) + 'T12:00:00')
  type Row = { at: Date; kind: 'today' | 'shower' | 'birth' | 'm'; m?: Milestone }
  const rows: Row[] = [
    { at: now, kind: 'today' as const },
    ...(settings.showerDate ? [{ at: new Date(settings.showerDate + 'T12:00:00'), kind: 'shower' as const }] : []),
    ...(baby.birthDate ? [] : [{ at: ref, kind: 'birth' as const }]),
    ...timeline.map((m) => ({ at: m.deadline, kind: 'm' as const, m })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime() || (a.kind === 'today' ? -1 : 0))
  // Done milestones in the past collapse into the "today" line.
  const shown = rows.filter((r) => !(r.kind === 'm' && r.m!.status === 'done' && r.at < now))
  const weeksNow = baby.birthDate ? null : Math.max(0, 40 - Math.ceil(daysUntil(ref, now) / 7))

  return (
    <div>
      <ol className="relative ml-2 border-l-2 border-sand-200 pl-5 dark:border-stone-800">
        {shown.map((r, i) => {
          if (r.kind === 'today') return (
            <li key={i} className="relative mb-3">
              <span className="absolute top-1 -left-[29px] h-4 w-4 rounded-full bg-brand-500 ring-4 ring-brand-100 dark:ring-brand-700/40" />
              <p className="text-xs font-bold tracking-wide text-brand-700 uppercase dark:text-brand-200">{t('timeline.today')}{weeksNow ? ` · ${t('timeline.week', { n: weeksNow })}` : ''}</p>
            </li>
          )
          if (r.kind === 'birth') return (
            <li key={i} className="relative mb-3">
              <span className="absolute top-3 -left-[29px] h-4 w-4 rounded-full bg-brand-300 ring-4 ring-brand-50 dark:ring-stone-900" />
              <div className="rounded-2xl bg-brand-50 px-4 py-2.5 font-semibold dark:bg-brand-700/20">💛 {t('timeline.birth', { date: shortDate(r.at, locale) })}</div>
            </li>
          )
          if (r.kind === 'shower') return (
            <li key={i} className="relative mb-3">
              <span className="absolute top-4 -left-[27px] h-3 w-3 rounded-full border-2 border-brand-400 bg-white dark:bg-stone-900" />
              <Card className="py-3">
                <div className="flex items-center justify-between gap-2"><span className="font-semibold">🎉 {t('timeline.shower')}</span><button type="button" onClick={() => setEditShower(true)} className="rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-bold text-stone-600 dark:bg-stone-800 dark:text-stone-300">{shortDate(r.at, locale)} ✏️</button></div>
                <Link to="/presentes" className="mt-0.5 block text-xs text-stone-500">{t('timeline.showerHint')} 🔗</Link>
              </Card>
            </li>
          )
          const m = r.m!
          const pct = m.total ? Math.round((m.done / m.total) * 100) : 100
          const wait = m.status === 'later'
          return (
            <li key={i} className="relative mb-3">
              <span className={cx('absolute top-4 -left-[27px] h-3 w-3 rounded-full border-2 bg-white dark:bg-stone-900', m.status === 'done' ? 'border-sage-500 bg-sage-500!' : wait ? 'border-sand-300 dark:border-stone-600' : 'border-brand-500')} />
              <button type="button" onClick={() => setOpen(m)} className="block w-full text-left">
                <Card className="py-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold leading-snug">{iconOf(m)} {label(m)}{m.thermal && <span className="ml-1 font-normal text-stone-500">{THERMAL_ICON[m.thermal]} {t(`season.${m.season!}`)}</span>}</span>
                    <StatusTag m={m} />
                  </div>
                  <p className="mt-1 text-xs text-stone-500">{t('timeline.progress', { n: m.done, t: m.total })}{wait ? ` · ${t('timeline.canWait')}` : ''}</p>
                  {!wait && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand-200 dark:bg-stone-800"><div className={cx('h-full rounded-full', m.status === 'done' ? 'bg-sage-500' : 'bg-brand-500')} style={{ width: `${pct}%` }} /></div>}
                </Card>
              </button>
            </li>
          )
        })}
      </ol>
      {!settings.showerDate && !baby.birthDate && (
        <button type="button" onClick={() => setEditShower(true)} className="mt-1 ml-7 text-sm font-semibold text-brand-700 dark:text-brand-200">🎉 {t('timeline.addShower')}</button>
      )}
      <p className="mt-4 text-xs leading-relaxed text-stone-500">{t('timeline.note')}</p>

      <MilestoneSheet m={open} onClose={() => setOpen(null)} />
      <ShowerSheet open={editShower} value={settings.showerDate} onClose={() => setEditShower(false)} />
    </div>
  )
}

function MilestoneSheet({ m, onClose }: { m: Milestone | null; onClose: () => void }) {
  const { t, locale } = useI18n()
  const label = useMilestoneLabel()
  if (!m) return null
  const days = daysUntil(m.deadline)
  const why = m.size ? 'timeline.why_size' : `timeline.why_${m.key as 'bag' | 'arrival' | 'month1'}`
  async function have(id: string) {
    const line = m!.lines.find((l) => l.item.id === id)
    if (line) await db.items.put(touch({ ...line.item, manualOwned: line.item.manualOwned + line.missing }))
  }
  return (
    <Sheet open onClose={onClose} title={`${iconOf(m)} ${label(m)}`}>
      <div className="flex flex-wrap items-center gap-2">
        <StatusTag m={m} />
        {m.status !== 'done' && days >= 0 && <span className="text-xs text-stone-500">{t('timeline.daysLeft', { n: days >= 14 ? Math.round(days / 7) : days, unit: days >= 14 ? t('timeline.weeks') : t('timeline.days') })}</span>}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{t(why as never, { date: shortDate(m.deadline, locale), season: m.season ? t(`season.${m.season}`) : '' })}</p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand-200 dark:bg-stone-800"><div className="h-full rounded-full bg-brand-500" style={{ width: `${m.total ? (m.done / m.total) * 100 : 100}%` }} /></div>
      <p className="mt-1 text-xs text-stone-500">{t('timeline.progress', { n: m.done, t: m.total })}</p>
      {m.lines.length > 0 ? (
        <>
          <p className="mt-4 mb-1 text-xs font-bold tracking-wide text-stone-500 uppercase">{t('timeline.missing')}</p>
          <ul className="divide-y divide-sand-100 dark:divide-stone-800">
            {m.lines.map(({ item, missing }) => (
              <li key={item.id} className="flex items-center gap-2 py-2.5 text-sm">
                <span>{CATEGORY_BY_ID[item.categoryId]?.icon ?? '•'}</span>
                <span className="min-w-0 flex-1">{item.label ?? categoryName(item.categoryId, locale)}{item.size && <span className="text-stone-500"> · {sizeLabel(item.size, locale)}</span>}</span>
                <span className="text-xs text-stone-500">×{missing}</span>
                <button type="button" onClick={() => have(item.id)} className="rounded-lg px-2 py-1 text-xs font-semibold text-sage-700 ring-1 ring-sand-200 dark:text-sage-100 dark:ring-stone-700">✓ {t('timeline.have')}</button>
              </li>
            ))}
          </ul>
          <Link to="/presentes" className="mt-4 block"><Button variant="secondary" className="w-full">🎁 {t('timeline.askFamily')}</Button></Link>
        </>
      ) : <p className="mt-4 text-center text-sm text-sage-700 dark:text-sage-100">✓ {t('timeline.allSet')}</p>}
    </Sheet>
  )
}

function ShowerSheet({ open, value, onClose }: { open: boolean; value?: string; onClose: () => void }) {
  const { t } = useI18n()
  const [d, setD] = useState(value ?? '')
  return (
    <Sheet open={open} onClose={onClose} title={`🎉 ${t('timeline.shower')}`}>
      <p className="text-sm text-stone-600 dark:text-stone-400">{t('timeline.showerAsk')}</p>
      <input type="date" className={cx(inputCls, 'mt-3 py-3')} value={d} onChange={(e) => setD(e.target.value)} />
      <div className="mt-4 flex gap-2">
        {value && <Button variant="secondary" onClick={() => { saveSettings({ showerDate: undefined }); onClose() }}>{t('common.delete')}</Button>}
        <Button className="flex-1" disabled={!d} onClick={() => { saveSettings({ showerDate: d }); onClose() }}>{t('common.save')}</Button>
      </div>
    </Sheet>
  )
}

/** Home card: what to buy in the next weeks (hidden when nothing is due soon). */
export function BuyNowCard({ timeline }: { timeline: Milestone[] }) {
  const { t, locale } = useI18n()
  const label = useMilestoneLabel()
  const now = buyNow(timeline)
  if (!now.length) return null
  const last = now[now.length - 1]
  const missing = now.reduce((s, m) => s + m.lines.length, 0)
  const later = timeline.filter((m) => m.status === 'later' && m.size)
  return (
    <Card className="ring-2! ring-brand-100! dark:ring-brand-700/40!">
      <p className="text-xs font-bold tracking-wide text-brand-700 uppercase dark:text-brand-200">📅 {t('timeline.buyNow')}</p>
      <p className="font-display mt-1 text-xl leading-snug font-semibold">{t('timeline.itemsUntil', { n: missing, date: shortDate(last.deadline, locale) })}</p>
      <div className="mt-3 space-y-3">
        {now.slice(0, 3).map((m) => (
          <div key={m.key}>
            <div className="flex justify-between gap-2 text-sm"><span className="font-semibold">{iconOf(m)} {label(m)}</span><span className="text-stone-500">{m.status === 'late' ? t('timeline.now') : t('timeline.until', { date: shortDate(m.deadline, locale) })}</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand-200 dark:bg-stone-800"><div className="h-full rounded-full bg-brand-500" style={{ width: `${m.total ? (m.done / m.total) * 100 : 0}%` }} /></div>
            <p className="mt-1 text-xs text-stone-500">{t('timeline.progressMissing', { n: m.done, t: m.total, m: m.lines.length })}</p>
          </div>
        ))}
      </div>
      <Link to="/enxoval?v=tempo" className="mt-4 block"><Button className="w-full">{t('timeline.see')} →</Button></Link>
      {later.length > 0 && <p className="mt-2 text-center text-xs text-stone-500">{t('timeline.laterSizes', { sizes: later.slice(0, 3).map((m) => sizeLabel(m.size, locale)).join(', ') })} 😌</p>}
    </Card>
  )
}
