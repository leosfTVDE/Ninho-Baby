import { HelpButton } from '../../components/HelpButton'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useI18n, type TKey } from '../../i18n'
import { db } from '../../db/db'
import { saveSettings, touch, useGarments, useItems } from '../../db/hooks'
import { recalcEnxoval } from '../../db/enxovalOps'
import { Badge, Button, Card, Chip, Field, inputCls, PageHeader, Progress, Sheet, Stepper } from '../../components/ui'
import { IconCheck, IconPlus } from '../../components/icons'
import { CATEGORY_BY_ID, categoryName, GROUP_ORDER } from '../../domain/catalog'
import { explainItem, isActive, ownedFor, progress, type ExplainPart } from '../../domain/enxoval'
import { sizeIndex, sizeLabel } from '../../domain/sizes'
import { babyRef } from '../../domain/stock'
import { entitlementsFor } from '../../domain/plans'
import { uid } from '../../lib/id'
import type { Baby, CategoryGroup, EnxovalItem, EnxovalStyle, Settings } from '../../domain/types'
import { PageTip } from '../../components/PageTip'
import Timeline from './Timeline'
import { buildTimeline } from '../../domain/timeline'
import { Segmented } from '../../components/ui'

type Filter = 'all' | 'missing' | 'done'
type T = (k: TKey, v?: Record<string, string | number>) => string

/** Renders the "why this quantity" line. */
export function explainText(parts: ExplainPart[], t: T, locale: Settings['locale']) {
  return parts
    .map((p) => {
      switch (p.k) {
        case 'sized':
          return t('explain.sized', { size: sizeLabel(p.size, locale), seasonIn: t(`seasonIn.${p.season}`), thermal: t(`thermal.${p.thermal}`), n: p.months, months: t(p.months === 1 ? 'explain.month' : 'explain.months') })
        case 'season':
          return t('explain.season', { season: t(`season.${p.season}`), thermal: t(`thermal.${p.thermal}`) })
        case 'standard':
          return t('explain.standard')
        case 'laundry':
          return t('explain.laundry', { n: p.days })
        case 'style':
          return t('explain.style', { style: t(p.style === 'lean' ? 'enxoval.styleLean' : p.style === 'complete' ? 'enxoval.styleComplete' : 'enxoval.styleStandard').toLowerCase() })
        case 'custom':
          return t('explain.custom')
      }
    })
    .join(' · ')
}

export function StylePicker({ value, onChange }: { value: EnxovalStyle; onChange: (s: EnxovalStyle) => void }) {
  const { t } = useI18n()
  const opts: { v: EnxovalStyle; label: TKey; hint: TKey; icon: string }[] = [
    { v: 'lean', label: 'enxoval.styleLean', hint: 'enxoval.styleLeanHint', icon: '🌱' },
    { v: 'standard', label: 'enxoval.styleStandard', hint: 'enxoval.styleStandardHint', icon: '⚖️' },
    { v: 'complete', label: 'enxoval.styleComplete', hint: 'enxoval.styleCompleteHint', icon: '🧺' },
  ]
  return (
    <div className="grid grid-cols-3 gap-2">
      {opts.map((o) => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)}
          className={`rounded-xl p-2.5 text-left ring-1 transition ${value === o.v ? 'bg-brand-50 ring-2 ring-brand-400 dark:bg-stone-800' : 'ring-sand-200 dark:ring-stone-700'}`}>
          <div className="text-sm font-semibold">{o.icon} {t(o.label)}</div>
          <div className="mt-0.5 text-[11px] leading-tight text-stone-500">{t(o.hint)}</div>
        </button>
      ))}
    </div>
  )
}

export default function EnxovalPage({ baby, settings }: { baby: Baby; settings: Settings }) {
  const { t, locale } = useI18n()
  const [params, setParams] = useSearchParams()
  const filter = (params.get('f') as Filter) || 'all'
  const allItems = useItems(baby.id)
  const items = allItems.filter(isActive)
  const hiddenItems = allItems.filter((i) => i.hidden && !i.deletedAt)
  useEffect(() => { if (!settings.enxovalVisited) saveSettings({ enxovalVisited: true }) }, [settings.enxovalVisited])
  const garments = useGarments(baby.id)
  const [editing, setEditing] = useState<EnxovalItem | null>(null)
  const [adding, setAdding] = useState(false)
  const [showHidden, setShowHidden] = useState(false)
  const [toast, setToast] = useState('')
  const style = settings.enxovalStyle ?? 'standard'
  const p = progress(items, garments)
  const why = (it: EnxovalItem) => explainText(explainItem(it, babyRef(baby), settings.climate, settings.hemisphere, style, settings.laundryEveryDays), t, locale)

  const groups = useMemo(() => {
    const m = new Map<CategoryGroup, EnxovalItem[]>()
    for (const it of items) {
      const owned = ownedFor(it, garments)
      if (filter === 'missing' && owned >= it.targetQty) continue
      if (filter === 'done' && owned < it.targetQty) continue
      const g = CATEGORY_BY_ID[it.categoryId]?.group ?? 'room'
      m.set(g, [...(m.get(g) ?? []), it])
    }
    for (const list of m.values()) list.sort((a, b) => a.categoryId.localeCompare(b.categoryId) || (a.size && b.size ? sizeIndex(a.size) - sizeIndex(b.size) : 0))
    return GROUP_ORDER.filter((g) => m.has(g)).map((g) => [g, m.get(g)!] as const)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allItems, garments, filter])

  async function setOwned(it: EnxovalItem, have: number) {
    const fromWardrobe = ownedFor(it, garments) - it.manualOwned
    await db.items.put(touch({ ...it, manualOwned: Math.max(0, have - fromWardrobe) }))
  }
  async function setTarget(it: EnxovalItem, n: number) {
    await db.items.put(touch({ ...it, targetQty: Math.max(1, n), userSetQty: it.suggestedQty === undefined ? true : n !== it.suggestedQty }))
  }
  async function resetToSuggested(it: EnxovalItem) {
    if (it.suggestedQty) await db.items.put(touch({ ...it, targetQty: it.suggestedQty, userSetQty: false }))
  }
  async function changeStyle(s: EnxovalStyle) {
    await saveSettings({ enxovalStyle: s })
    await recalcEnxoval(baby.id)
    flash(t('enxoval.recalculated'))
  }
  async function regenerate() {
    await recalcEnxoval(baby.id)
    flash(t('enxoval.recalculated'))
  }
  function flash(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  return (
    <div>
      <PageHeader help={<HelpButton topic="enxoval" locale={locale} />} title={t('enxoval.title')} subtitle={t('enxoval.subtitle')} action={<Button variant="secondary" onClick={() => setAdding(true)} aria-label={t('enxoval.addCustom')}><IconPlus width={18} /></Button>} />
      <PageTip id="enxoval" settings={settings} />
      <div className="mb-4">
        <Segmented value={params.get('v') === 'tempo' ? 'tempo' : 'lista'} onChange={(v) => setParams(v === 'tempo' ? { v } : {})}
          options={[{ value: 'lista', label: t('timeline.tabList') }, { value: 'tempo', label: `📅 ${t('timeline.tab')}` }]} />
      </div>
      {params.get('v') === 'tempo' ? <Timeline baby={baby} settings={settings} timeline={buildTimeline(baby, allItems, garments, settings.climate, settings.hemisphere)} /> : <>

      <Card className="mb-4 space-y-3">
        <div>
          <div className="mb-2 flex justify-between text-sm"><span>{p.owned} {t('common.of')} {p.total}</span><span className="font-semibold">{p.pct}%</span></div>
          <Progress value={p.pct} />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">{t('enxoval.style')}</p>
          <StylePicker value={style} onChange={changeStyle} />
        </div>
      </Card>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {(['all', 'missing', 'done'] as Filter[]).map((f) => (
          <Chip key={f} active={filter === f} onClick={() => setParams(f === 'all' ? {} : { f })}>
            {t(f === 'all' ? 'enxoval.filterAll' : f === 'missing' ? 'enxoval.filterMissing' : 'enxoval.filterDone')}
          </Chip>
        ))}
      </div>

      <EnxovalHint />
      <div className="space-y-6">
        {groups.map(([g, list]) => (
          <section key={g}>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">{t(`group.${g}`)}</h2>
            <Card className="divide-y divide-sand-100 p-0 dark:divide-stone-800">
              {list.map((it) => {
                const owned = ownedFor(it, garments)
                const done = owned >= it.targetQty
                const cat = CATEGORY_BY_ID[it.categoryId]
                const fromWardrobe = owned - it.manualOwned
                const changed = it.suggestedQty !== undefined && it.suggestedQty > 0 && it.targetQty !== it.suggestedQty
                return (
                  <div key={it.id} className="flex gap-3 px-3 py-3 sm:px-4">
                    <button
                      aria-label={t('enxoval.haveAll')}
                      onClick={() => setOwned(it, done ? 0 : it.targetQty)}
                      className="flex w-12 shrink-0 flex-col items-center gap-1 pt-0.5"
                    >
                      <span className={`grid h-7 w-7 place-items-center rounded-full ring-2 ${done ? 'bg-sage-500 text-white ring-sage-500' : 'ring-sand-200 dark:ring-stone-700'}`}>
                        {done && <IconCheck width={16} height={16} />}
                      </span>
                      <span className={`text-center text-[10px] leading-tight font-medium ${done ? 'text-sage-700 dark:text-sage-100' : 'text-stone-400'}`}>{done ? t('enxoval.complete') : t('enxoval.haveAll')}</span>
                    </button>
                    <button className="min-w-0 flex-1 text-left" onClick={() => setEditing(it)}>
                      <div className={`font-medium leading-snug ${done ? 'text-stone-400 line-through' : ''}`}>
                        <span className="mr-1">{cat?.icon ?? '•'}</span>
                        {it.label ?? categoryName(it.categoryId, locale)}
                        {it.size && <span className="ml-1.5 text-stone-500">· {sizeLabel(it.size, locale)}</span>}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-stone-500">{why(it)}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone={it.priority === 'essential' ? 'brand' : 'neutral'}>{t(`priority.${it.priority}`)}</Badge>
                        <span className={`text-xs ${done ? 'text-sage-700 dark:text-sage-100' : 'text-stone-500'}`}>
                          {done ? t('enxoval.haveN', { n: owned, t: it.targetQty }) : owned > 0 ? t('enxoval.haveMissing', { n: owned, m: it.targetQty - owned }) : t('enxoval.missingN', { m: it.targetQty })}
                          {cat?.unit ? ` ${cat.unit[locale]}` : ''}
                        </span>
                        {fromWardrobe > 0 && <Badge tone="sage">{t('enxoval.inWardrobe', { n: fromWardrobe })}</Badge>}
                      </div>
                    </button>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-[10px] font-medium text-stone-400">{t('enxoval.wantShort')}</span>
                      <div className="inline-flex items-center rounded-lg ring-1 ring-sand-200 dark:ring-stone-700">
                        <button type="button" aria-label="-" className="px-2.5 py-1 text-lg leading-none" onClick={() => setTarget(it, it.targetQty - 1)}>−</button>
                        <span className="min-w-6 text-center text-sm font-semibold tabular-nums">{it.targetQty}</span>
                        <button type="button" aria-label="+" className="px-2.5 py-1 text-lg leading-none" onClick={() => setTarget(it, it.targetQty + 1)}>+</button>
                      </div>
                      {changed && (
                        <button type="button" onClick={() => resetToSuggested(it)} className="text-[11px] text-brand-600 underline-offset-2 hover:underline dark:text-brand-400" title={t('enxoval.resetSuggested')}>
                          ↺ {t('enxoval.suggested', { n: it.suggestedQty! })}
                        </button>
                      )}
                      <button type="button" onClick={() => setEditing(it)} className="mt-0.5 rounded-md px-1.5 py-0.5 text-xs font-medium text-stone-500 hover:bg-sand-100 dark:hover:bg-stone-800">✏️ {t('common.edit')}</button>
                    </div>
                  </div>
                )
              })}
            </Card>
          </section>
        ))}
      </div>

      {hiddenItems.length > 0 && (
        <div className="mt-6">
          <button className="text-sm text-stone-500 underline-offset-2 hover:underline" onClick={() => setShowHidden(!showHidden)}>
            {t('enxoval.hidden', { n: hiddenItems.length })} · {showHidden ? t('enxoval.hideHidden') : t('enxoval.showHidden')}
          </button>
          {showHidden && (
            <Card className="mt-2 divide-y divide-sand-100 p-0 dark:divide-stone-800">
              {hiddenItems.map((it) => (
                <div key={it.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <span className="text-stone-500">{CATEGORY_BY_ID[it.categoryId]?.icon} {it.label ?? categoryName(it.categoryId, locale)}{it.size && ` · ${sizeLabel(it.size, locale)}`}</span>
                  <Button variant="ghost" className="px-2 py-1" onClick={() => db.items.put(touch({ ...it, hidden: false }))}>{t('enxoval.restore')}</Button>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      <div className="mt-8 text-center">
        <Button variant="ghost" onClick={regenerate}>{t('enxoval.regenerate')}</Button>
      </div>

      {toast && <div className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-xl bg-ink-900 px-4 py-3 text-center text-sm text-white shadow-lg md:bottom-8">{toast}</div>}

      {editing && <EditItem item={editing} owned={ownedFor(editing, garments)} why={why(editing)} onClose={() => setEditing(null)} onOwned={(n) => setOwned(editing, n)} settings={settings} />}
      <AddCustom open={adding} onClose={() => setAdding(false)} baby={baby} count={allItems.filter((i) => i.source === 'custom' && !i.deletedAt).length} settings={settings} />
      </>}
    </div>
  )
}

function EditItem({ item, owned, why, onClose, onOwned, settings }: { item: EnxovalItem; owned: number; why: string; onClose: () => void; onOwned: (n: number) => void; settings: Settings }) {
  const { t, locale } = useI18n()
  const [d, setD] = useState(item)
  const [have, setHave] = useState(owned)
  async function save() {
    const userSetQty = d.targetQty !== item.targetQty ? (d.suggestedQty === undefined ? true : d.targetQty !== d.suggestedQty) : d.userSetQty
    await db.items.put(touch({ ...d, userSetQty }))
    if (have !== owned) await onOwned(have)
    onClose()
  }
  async function hideOrDelete() {
    await db.items.put(touch(item.source === 'custom' ? { ...d, deletedAt: Date.now() } : { ...d, hidden: true }))
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={`${d.label ?? categoryName(d.categoryId, locale)} ${d.size ? '· ' + sizeLabel(d.size, locale) : ''}`}>
      <div className="space-y-4">
        <div className="rounded-xl bg-sand-100 p-3 text-sm dark:bg-stone-800">
          <p className="font-medium">{t('enxoval.why')}</p>
          <p className="mt-0.5 text-stone-600 dark:text-stone-400">{why}</p>
          {!!d.suggestedQty && d.targetQty !== d.suggestedQty && (
            <button className="mt-2 text-sm font-medium text-brand-600 dark:text-brand-400" onClick={() => setD({ ...d, targetQty: d.suggestedQty!, userSetQty: false })}>
              ↺ {t('enxoval.resetSuggested')} ({d.suggestedQty})
            </button>
          )}
        </div>
        <div className="flex items-center justify-between"><span className="text-sm font-medium">{t('enxoval.want')}</span><Stepper value={d.targetQty} min={1} onChange={(v) => setD({ ...d, targetQty: v })} /></div>
        <div className="flex items-center justify-between"><span className="text-sm font-medium">{t('enxoval.alreadyHave')}</span><Stepper value={have} onChange={setHave} /></div>
        <label className="flex items-center justify-between gap-3 text-sm font-medium">
          {t('enxoval.giftable')}
          <input type="checkbox" className="h-5 w-5 accent-brand-500" checked={d.giftable} onChange={(e) => setD({ ...d, giftable: e.target.checked })} />
        </label>
        <Field label={t('enxoval.link')} hint={t('enxoval.linkHint')}><input className={inputCls} type="url" inputMode="url" value={d.url ?? ''} onChange={(e) => setD({ ...d, url: e.target.value || undefined })} placeholder="https://" /></Field>
        <Field label={`${t('enxoval.price')} (${settings.currency})`}><input className={inputCls} type="number" inputMode="decimal" min={0} step="0.01" value={d.priceEstimate ?? ''} onChange={(e) => setD({ ...d, priceEstimate: e.target.value ? Number(e.target.value) : undefined })} /></Field>
        <div className="flex gap-2 pt-2">
          <Button variant="secondary" onClick={hideOrDelete} className="text-red-600">{item.source === 'custom' ? t('common.delete') : t('enxoval.hide')}</Button>
          <Button className="flex-1" onClick={save}>{t('common.save')}</Button>
        </div>
      </div>
    </Sheet>
  )
}

function AddCustom({ open, onClose, baby, count, settings }: { open: boolean; onClose: () => void; baby: Baby; count: number; settings: Settings }) {
  const { t } = useI18n()
  const [label, setLabel] = useState('')
  const [qty, setQty] = useState(1)
  const limit = entitlementsFor(settings.plan).maxCustomItems
  async function add() {
    if (!label.trim() || count >= limit) return
    const now = Date.now()
    await db.items.put({ id: uid(), babyId: baby.id, categoryId: 'custom', label: label.trim(), phase: 'newborn', priority: 'recommended', targetQty: qty, userSetQty: true, manualOwned: 0, giftable: true, source: 'custom', createdAt: now, updatedAt: now })
    setLabel(''); setQty(1); onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('enxoval.addCustom')}>
      <div className="space-y-4">
        <Field label={t('enxoval.customName')}><input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} autoFocus /></Field>
        <div className="flex items-center justify-between"><span className="text-sm font-medium">{t('common.qty')}</span><Stepper value={qty} min={1} onChange={setQty} /></div>
        {count >= limit && <p className="text-sm text-amber-700">{t('wardrobe.limitReached')}</p>}
        <Button className="w-full" onClick={add} disabled={count >= limit}>{t('common.add')}</Button>
      </div>
    </Sheet>
  )
}

/** Shown until dismissed: explains the three controls of each row. */
function EnxovalHint() {
  const { t } = useI18n()
  const [open, setOpen] = useState(() => localStorage.getItem('ninho.hint.enxoval') !== '0')
  if (!open) return null
  return (
    <div className="mb-5 rounded-2xl bg-sage-100 p-4 text-sm text-sage-700 dark:bg-sage-700/20 dark:text-sage-100">
      <div className="mb-2 flex items-center justify-between">
        <p className="font-semibold">{t('enxoval.hintTitle')}</p>
        <button className="text-xs underline" onClick={() => { localStorage.setItem('ninho.hint.enxoval', '0'); setOpen(false) }}>{t('enxoval.hintOk')}</button>
      </div>
      <ul className="space-y-1.5">
        <li>✅ {t('enxoval.hint1')}</li>
        <li>➖➕ {t('enxoval.hint2')}</li>
        <li>✏️ {t('enxoval.hint3')}</li>
      </ul>
    </div>
  )
}
