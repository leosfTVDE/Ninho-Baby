import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { db } from '../../db/db'
import { touch, useGarments, useItems } from '../../db/hooks'
import { Badge, Button, Card, Chip, Field, inputCls, PageHeader, Progress, Sheet, Stepper } from '../../components/ui'
import { IconCheck, IconPlus } from '../../components/icons'
import { CATEGORY_BY_ID, categoryName, GROUP_ORDER } from '../../domain/catalog'
import { generateEnxoval, ownedFor, progress } from '../../domain/enxoval'
import { sizeIndex, sizeLabel } from '../../domain/sizes'
import { babyRef } from '../../domain/stock'
import { entitlementsFor } from '../../domain/plans'
import { uid } from '../../lib/id'
import type { Baby, CategoryGroup, EnxovalItem, Settings } from '../../domain/types'

type Filter = 'all' | 'missing' | 'done'

export default function EnxovalPage({ baby, settings }: { baby: Baby; settings: Settings }) {
  const { t, locale } = useI18n()
  const [params, setParams] = useSearchParams()
  const filter = (params.get('f') as Filter) || 'all'
  const items = useItems(baby.id)
  const garments = useGarments(baby.id)
  const [editing, setEditing] = useState<EnxovalItem | null>(null)
  const [adding, setAdding] = useState(false)
  const p = progress(items, garments)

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
  }, [items, garments, filter])

  async function setOwned(it: EnxovalItem, have: number) {
    const fromWardrobe = ownedFor(it, garments) - it.manualOwned
    await db.items.put(touch({ ...it, manualOwned: Math.max(0, have - fromWardrobe) }))
  }

  async function regenerate() {
    if (!confirm(t('enxoval.regenerateConfirm'))) return
    const fresh = generateEnxoval({ babyId: baby.id, dueOrBirth: babyRef(baby), climate: settings.climate, hemisphere: settings.hemisphere })
    const key = (i: EnxovalItem) => `${i.categoryId}|${i.size ?? ''}`
    const old = new Map(items.filter((i) => i.source === 'suggested').map((i) => [key(i), i]))
    await db.transaction('rw', db.items, async () => {
      for (const o of old.values()) await db.items.delete(o.id)
      await db.items.bulkPut(fresh.map((f) => {
        const prev = old.get(key(f))
        return prev ? { ...f, id: prev.id, manualOwned: prev.manualOwned, giftable: prev.giftable, url: prev.url, priceEstimate: prev.priceEstimate, notes: prev.notes } : f
      }))
    })
  }

  return (
    <div>
      <PageHeader title={t('enxoval.title')} subtitle={t('enxoval.subtitle')} action={<Button variant="secondary" onClick={() => setAdding(true)}><IconPlus width={18} /> </Button>} />
      <Card className="mb-4">
        <div className="mb-2 flex justify-between text-sm"><span>{p.owned} {t('common.of')} {p.total}</span><span className="font-semibold">{p.pct}%</span></div>
        <Progress value={p.pct} />
      </Card>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {(['all', 'missing', 'done'] as Filter[]).map((f) => (
          <Chip key={f} active={filter === f} onClick={() => setParams(f === 'all' ? {} : { f })}>
            {t(f === 'all' ? 'enxoval.filterAll' : f === 'missing' ? 'enxoval.filterMissing' : 'enxoval.filterDone')}
          </Chip>
        ))}
      </div>

      <div className="space-y-6">
        {groups.map(([g, list]) => (
          <section key={g}>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">{t(`group.${g}`)}</h2>
            <Card className="divide-y divide-sand-100 p-0 dark:divide-stone-800">
              {list.map((it) => {
                const owned = ownedFor(it, garments)
                const done = owned >= it.targetQty
                const cat = CATEGORY_BY_ID[it.categoryId]
                return (
                  <div key={it.id} className="flex items-center gap-3 px-4 py-3">
                    <button
                      aria-label="toggle"
                      onClick={() => setOwned(it, done ? 0 : it.targetQty)}
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ring-2 ${done ? 'bg-sage-500 text-white ring-sage-500' : 'ring-sand-200 dark:ring-stone-700'}`}
                    >
                      {done && <IconCheck width={16} height={16} />}
                    </button>
                    <button className="min-w-0 flex-1 text-left" onClick={() => setEditing(it)}>
                      <div className={`truncate font-medium ${done ? 'text-stone-400 line-through' : ''}`}>
                        <span className="mr-1">{cat?.icon ?? '•'}</span>
                        {it.label ?? categoryName(it.categoryId, locale)}
                        {it.size && <span className="ml-1.5 text-stone-500">· {sizeLabel(it.size, locale)}</span>}
                      </div>
                      <div className="mt-0.5 flex flex-wrap gap-1.5">
                        <Badge tone={it.priority === 'essential' ? 'brand' : 'neutral'}>{t(`priority.${it.priority}`)}</Badge>
                        {owned - it.manualOwned > 0 && <Badge tone="sage">{t('enxoval.inWardrobe', { n: owned - it.manualOwned })}</Badge>}
                      </div>
                    </button>
                    <span className="shrink-0 text-sm tabular-nums text-stone-500">{owned}/{it.targetQty}{cat?.unit ? ` ${cat.unit[locale]}` : ''}</span>
                  </div>
                )
              })}
            </Card>
          </section>
        ))}
      </div>

      <div className="mt-8 text-center">
        <Button variant="ghost" onClick={regenerate}>{t('enxoval.regenerate')}</Button>
      </div>

      {editing && <EditItem item={editing} owned={ownedFor(editing, garments)} onClose={() => setEditing(null)} onOwned={(n) => setOwned(editing, n)} settings={settings} />}
      <AddCustom open={adding} onClose={() => setAdding(false)} baby={baby} count={items.filter((i) => i.source === 'custom').length} settings={settings} />
    </div>
  )
}

function EditItem({ item, owned, onClose, onOwned, settings }: { item: EnxovalItem; owned: number; onClose: () => void; onOwned: (n: number) => void; settings: Settings }) {
  const { t, locale } = useI18n()
  const [d, setD] = useState(item)
  const [have, setHave] = useState(owned)
  async function save() {
    await db.items.put(touch(d))
    if (have !== owned) await onOwned(have)
    onClose()
  }
  async function remove() {
    await db.items.put(touch({ ...d, deletedAt: Date.now() }))
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={`${d.label ?? categoryName(d.categoryId, locale)} ${d.size ? '· ' + sizeLabel(d.size, locale) : ''}`}>
      <div className="space-y-4">
        <div className="flex items-center justify-between"><span className="text-sm font-medium">{t('enxoval.done')}</span><Stepper value={have} onChange={setHave} /></div>
        <div className="flex items-center justify-between"><span className="text-sm font-medium">{t('common.qty')}</span><Stepper value={d.targetQty} min={1} onChange={(v) => setD({ ...d, targetQty: v })} /></div>
        <label className="flex items-center justify-between gap-3 text-sm font-medium">
          {t('enxoval.giftable')}
          <input type="checkbox" className="h-5 w-5 accent-brand-500" checked={d.giftable} onChange={(e) => setD({ ...d, giftable: e.target.checked })} />
        </label>
        <Field label={t('enxoval.link')}><input className={inputCls} type="url" inputMode="url" value={d.url ?? ''} onChange={(e) => setD({ ...d, url: e.target.value || undefined })} placeholder="https://" /></Field>
        <Field label={`${t('enxoval.price')} (${settings.currency})`}><input className={inputCls} type="number" inputMode="decimal" min={0} step="0.01" value={d.priceEstimate ?? ''} onChange={(e) => setD({ ...d, priceEstimate: e.target.value ? Number(e.target.value) : undefined })} /></Field>
        <div className="flex gap-2 pt-2">
          <Button variant="secondary" onClick={remove} className="text-red-600">{t('common.delete')}</Button>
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
    await db.items.put({ id: uid(), babyId: baby.id, categoryId: 'custom', label: label.trim(), phase: 'newborn', priority: 'recommended', targetQty: qty, manualOwned: 0, giftable: true, source: 'custom', createdAt: now, updatedAt: now })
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
