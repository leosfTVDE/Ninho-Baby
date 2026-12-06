import { HelpButton } from '../../components/HelpButton'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { db } from '../../db/db'
import { touch, useGarments } from '../../db/hooks'
import { Badge, Button, Card, Chip, PageHeader, Sheet, Stepper } from '../../components/ui'
import { IconCamera, IconPlus, IconWash } from '../../components/icons'
import { CATEGORY_BY_ID, categoryName } from '../../domain/catalog'
import { ageInMonths, currentSize, SIZES, sizeIndex, sizeLabel } from '../../domain/sizes'
import { available, babyRef, isBorn, rotationOrder } from '../../domain/stock'
import { Thumb } from './Thumb'
import AddGarmentSheet from './AddGarmentSheet'
import type { Baby, Garment, GarmentCondition, Settings, SizeCode } from '../../domain/types'
import { PageTip } from '../../components/PageTip'

export default function WardrobePage({ baby, settings }: { baby: Baby; settings: Settings }) {
  const { t, locale } = useI18n()
  const [params, setParams] = useSearchParams()
  const garments = useGarments(baby.id)
  const cur = currentSize(ageInMonths(babyRef(baby)))
  const born = isBorn(baby)
  // Before birth the wardrobe is just stock: show everything, no wear/laundry tracking.
  const [size, setSize] = useState<SizeCode | 'all'>(born ? cur : 'all')
  const [editing, setEditing] = useState<Garment | null>(null)
  const adding = params.get('add') === '1' || params.get('add') === 'manual'

  const groups = useMemo(() => {
    const list = rotationOrder(garments.filter((g) => size === 'all' || g.size === size))
    const m = new Map<string, Garment[]>()
    for (const g of list) m.set(g.categoryId, [...(m.get(g.categoryId) ?? []), g])
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length)
  }, [garments, size])

  const sizesWithItems = new Set(garments.map((g) => g.size))
  const inLaundry = garments.reduce((s, g) => s + g.inLaundry, 0)

  async function wore(g: Garment) {
    const now = Date.now()
    await db.transaction('rw', db.garments, db.wearLogs, async () => {
      await db.garments.put(touch({ ...g, useCount: g.useCount + 1, lastUsedAt: now, inLaundry: Math.min(g.qty, g.inLaundry + 1) }))
      await db.wearLogs.add({ garmentId: g.id, babyId: g.babyId, at: now })
    })
  }
  async function laundryDone() {
    await db.garments.bulkPut(garments.filter((g) => g.inLaundry > 0).map((g) => touch({ ...g, inLaundry: 0 })))
  }

  return (
    <div>
      <PageHeader help={<HelpButton topic="wardrobe" locale={locale} />} title={t('wardrobe.title')} subtitle={born ? t('wardrobe.subtitle') : t('wardrobe.subtitlePre')} />
      <PageTip id="wardrobe" settings={settings} />
      <div className="mb-4 grid grid-cols-2 gap-2">
        <Button onClick={() => setParams({ add: '1' })}><IconCamera width={18} /> {t('wardrobe.addPhoto')}</Button>
        <Button variant="secondary" onClick={() => setParams({ add: 'manual' })}><IconPlus width={18} /> {t('wardrobe.addManual')}</Button>
      </div>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={size === 'all'} onClick={() => setSize('all')}>{t('common.all')}</Chip>
        {SIZES.filter((s) => s.code === cur || sizesWithItems.has(s.code) || sizeIndex(s.code) === sizeIndex(cur) + 1).map((s) => (
          <Chip key={s.code} active={size === s.code} onClick={() => setSize(s.code)}>
            {sizeLabel(s.code, locale)}{born && s.code === cur ? ' •' : ''}
          </Chip>
        ))}
      </div>

      {born && inLaundry > 0 && (
        <Card className="mb-4 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm"><IconWash width={20} /> {inLaundry} {t('wardrobe.laundry').toLowerCase()}</span>
          <Button variant="ghost" onClick={laundryDone}>{t('wardrobe.returnLaundry')}</Button>
        </Card>
      )}

      {garments.length === 0 ? (
        <Card className="py-8 text-center">
          <p className="text-stone-600 dark:text-stone-400">{t('wardrobe.empty')}</p>
          <div className="mt-4 flex flex-col items-center gap-1">
            <Button onClick={() => setParams({ add: '1' })}>{t('guide.emptyPhoto')}</Button>
            <button type="button" className="px-3 py-2 text-sm font-medium text-stone-600 dark:text-stone-400" onClick={() => setParams({ add: 'manual' })}>{t('guide.emptyManual')}</button>
          </div>
        </Card>
      ) : (
        <div className="space-y-5">
          {born ? (
            <p className="text-xs text-stone-500">💡 {t('wardrobe.rotationTip')}</p>
          ) : (
            <p className="rounded-xl bg-sage-100 px-3 py-2.5 text-sm text-sage-700 dark:bg-sage-700/20 dark:text-sage-100">📦 {t('wardrobe.preBirthTip', { name: baby.name })}</p>
          )}
          {groups.map(([catId, list]) => {
            const cat = CATEGORY_BY_ID[catId]
            const total = list.reduce((s, g) => s + g.qty, 0)
            const clean = available(list, catId)
            return (
              <section key={catId}>
                <div className="mb-2 flex items-baseline justify-between">
                  <h2 className="font-semibold">{cat?.icon} {categoryName(catId, locale)}</h2>
                  <span className="text-sm text-stone-500">{born ? `${clean}/${total} ${t('wardrobe.clean')}` : t('wardrobe.pieces', { n: total })}</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {list.map((g) => (
                    <Card key={g.id} className="flex items-center gap-3 p-3">
                      <button onClick={() => setEditing(g)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <Thumb blob={g.photo} color={g.colorHex} icon={cat?.icon} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-sm font-medium">
                            {g.colorHex && <span className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: g.colorHex }} />}
                            {g.colorName ? t(`color.${g.colorName}` as 'color.white') : ''} · {sizeLabel(g.size, locale)}
                            {g.qty > 1 && <span className="text-stone-500">×{g.qty}</span>}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {born ? <Badge>{t('wardrobe.uses', { n: g.useCount })}</Badge> : <Badge tone="sage">✓ {t('wardrobe.inStock')}</Badge>}
                            {born && g.inLaundry > 0 && <Badge tone="warn">🧺 {g.inLaundry}</Badge>}
                            {g.condition === 'outgrown' && <Badge tone="brand">{t('condition.outgrown')}</Badge>}
                          </div>
                        </div>
                      </button>
                      {born ? (
                        <Button variant="secondary" className="shrink-0 px-3 py-2 text-xs" onClick={() => wore(g)} disabled={g.inLaundry >= g.qty}>
                          ✓ {t('wardrobe.wore')}
                        </Button>
                      ) : (
                        <Button variant="secondary" className="shrink-0 px-3 py-2 text-xs" onClick={() => setEditing(g)}>
                          ✏️ {t('common.edit')}
                        </Button>
                      )}
                    </Card>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      )}

      <AddGarmentSheet open={adding} onSaved={(s) => setSize((cur) => (cur === 'all' ? cur : s))} startWithCamera={params.get('add') === '1'} onClose={() => setParams({})} baby={baby} settings={settings} garmentCount={garments.length} />
      {editing && <EditGarment g={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function EditGarment({ g, onClose }: { g: Garment; onClose: () => void }) {
  const { t, locale } = useI18n()
  const [d, setD] = useState(g)
  const conditions: GarmentCondition[] = ['new', 'good', 'worn', 'outgrown', 'donated']
  return (
    <Sheet open onClose={onClose} title={`${categoryName(g.categoryId, locale)} · ${sizeLabel(g.size, locale)}`}>
      <div className="space-y-4">
        <Thumb blob={g.photo} color={g.colorHex} icon={CATEGORY_BY_ID[g.categoryId]?.icon} className="h-40 w-full" />
        <div className="flex items-center justify-between"><span className="text-sm font-medium">{t('common.qty')}</span><Stepper value={d.qty} min={1} onChange={(qty) => setD({ ...d, qty, inLaundry: Math.min(d.inLaundry, qty) })} /></div>
        <div className="flex items-center justify-between"><span className="text-sm font-medium">{t('wardrobe.laundry')}</span><Stepper value={d.inLaundry} onChange={(n) => setD({ ...d, inLaundry: Math.min(n, d.qty) })} /></div>
        <div>
          <p className="mb-2 text-sm font-medium">{t('wardrobe.condition')}</p>
          <div className="flex flex-wrap gap-2">{conditions.map((c) => <Chip key={c} active={d.condition === c} onClick={() => setD({ ...d, condition: c })}>{t(`condition.${c}`)}</Chip>)}</div>
        </div>
        <div className="flex gap-2 pt-2">
          <Button variant="secondary" className="text-red-600" onClick={async () => { await db.garments.put(touch({ ...d, deletedAt: Date.now() })); onClose() }}>{t('common.delete')}</Button>
          <Button className="flex-1" onClick={async () => { await db.garments.put(touch(d)); onClose() }}>{t('common.save')}</Button>
        </div>
      </div>
    </Sheet>
  )
}
