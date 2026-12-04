import { CATALOG, CATEGORY_BY_ID, type Category } from './catalog'
import { SIZES, sizeIndex, sizeMidDate } from './sizes'
import type { ClimateZone, EnxovalItem, EnxovalStyle, Garment, Hemisphere, Priority, SizeCode, Thermal } from './types'
import { uid } from '../lib/id'

export type Season = 'summer' | 'autumn' | 'winter' | 'spring'

export function seasonAt(date: Date, hemisphere: Hemisphere): Season {
  const m = date.getMonth() // 0..11
  // Meteorological seasons (northern): DJF winter, MAM spring, JJA summer, SON autumn
  const north: Season = m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn'
  if (hemisphere === 'north') return north
  return ({ winter: 'summer', summer: 'winter', spring: 'autumn', autumn: 'spring' } as const)[north]
}

const THERMAL: Record<ClimateZone, Record<Season, Thermal>> = {
  tropical: { summer: 'hot', autumn: 'hot', spring: 'hot', winter: 'mild' },
  temperate: { summer: 'hot', autumn: 'mild', spring: 'mild', winter: 'cold' },
  cold: { summer: 'mild', autumn: 'cold', spring: 'cold', winter: 'cold' },
}

export function thermalAt(date: Date, climate: ClimateZone, hemisphere: Hemisphere): Thermal {
  return THERMAL[climate][seasonAt(date, hemisphere)]
}

export const STYLE_MULT: Record<EnxovalStyle, number> = { lean: 0.75, standard: 1, complete: 1.35 }
/** Baseline lists assume laundry every 2 days; each extra day adds ~15% (and fewer days removes it). */
export const laundryFactor = (laundryEveryDays: number) => Math.min(1.45, Math.max(0.75, 1 + (laundryEveryDays - 2) * 0.15))
/** Style × laundry never goes beyond this, to avoid absurd lists. */
const MAX_TOTAL_MULT = 1.75

/**
 * Applies the family's style and laundry rhythm to a baseline quantity.
 * Single big items (crib, car seat…) never change; clothing follows laundry.
 */
export function adjustQty(base: number, c: Category, style: EnxovalStyle = 'standard', laundryEveryDays = 2): number {
  if (base <= 0) return 0
  if (base === 1 && c.group !== 'clothing') return 1
  let mult = STYLE_MULT[style]
  if (c.group === 'clothing') mult *= laundryFactor(laundryEveryDays)
  return Math.max(1, Math.round(base * Math.min(mult, MAX_TOTAL_MULT)))
}

export interface GenerateInput {
  babyId: string
  dueOrBirth: string
  climate: ClimateZone
  hemisphere: Hemisphere
  style?: EnxovalStyle
  laundryEveryDays?: number
}

/**
 * Builds the suggested enxoval:
 *  - sized items: one line per size, quantity adjusted by the thermal feel of
 *    the season in which that size will actually be worn;
 *  - unsized items: quantity by the season around birth;
 *  - then style (lean/standard/complete) and laundry rhythm are applied.
 */
export function generateEnxoval(input: GenerateInput): EnxovalItem[] {
  const now = Date.now()
  const birthThermal = thermalAt(new Date(input.dueOrBirth + 'T12:00:00'), input.climate, input.hemisphere)
  const adj = (base: number, c: Category) => adjustQty(base, c, input.style, input.laundryEveryDays)
  const out: EnxovalItem[] = []
  for (const c of CATALOG) {
    const base = {
      babyId: input.babyId,
      categoryId: c.id,
      phase: c.phase,
      priority: c.priority,
      manualOwned: 0,
      giftable: c.group !== 'maternity_bag',
      source: 'suggested' as const,
      createdAt: now,
      updatedAt: now,
    }
    if (c.sized && c.perSize) {
      for (const [size, byThermal] of Object.entries(c.perSize) as [SizeCode, Record<Thermal, number>][]) {
        const th = thermalAt(sizeMidDate(size, input.dueOrBirth), input.climate, input.hemisphere)
        const qty = adj(byThermal[th], c)
        if (qty <= 0) continue
        // Later sizes are less urgent: buy closer to time (and gifts usually cover them).
        const priority: Priority = size === 'nb' || size === '0-3' ? c.priority : c.priority === 'essential' ? 'recommended' : c.priority
        out.push({ ...base, id: uid(), size, targetQty: qty, suggestedQty: qty, priority, phase: size === '3-6' ? 'first_months' : c.phase })
      }
    } else if (c.qty) {
      const qty = adj(c.qty[birthThermal], c)
      if (qty <= 0) continue
      out.push({ ...base, id: uid(), targetQty: qty, suggestedQty: qty })
    }
  }
  return out
}

const key = (i: Pick<EnxovalItem, 'categoryId' | 'size'>) => `${i.categoryId}|${i.size ?? ''}`

/**
 * Non-destructive recalculation: updates suggestions, but never overrides
 * what the family chose (userSetQty), what they own, links, notes or hidden state.
 */
export function mergeSuggestions(existing: EnxovalItem[], fresh: EnxovalItem[]): { put: EnxovalItem[]; remove: string[] } {
  const old = new Map(existing.filter((i) => i.source === 'suggested').map((i) => [key(i), i]))
  const put: EnxovalItem[] = []
  const seen = new Set<string>()
  for (const f of fresh) {
    const prev = old.get(key(f))
    seen.add(key(f))
    if (!prev) { put.push(f); continue }
    put.push({
      ...prev,
      // legacy: suggested items "deleted" before hiding existed become hidden
      hidden: prev.hidden || !!prev.deletedAt,
      deletedAt: undefined,
      priority: f.priority,
      phase: f.phase,
      suggestedQty: f.suggestedQty,
      targetQty: prev.userSetQty ? prev.targetQty : f.targetQty,
      updatedAt: Date.now(),
    })
  }
  const remove: string[] = []
  for (const [k, prev] of old) {
    if (seen.has(k)) continue
    // no longer suggested: keep if the family invested in it, otherwise drop
    if (prev.userSetQty || prev.manualOwned > 0) put.push({ ...prev, suggestedQty: 0, updatedAt: Date.now() })
    else remove.push(prev.id)
  }
  return { put, remove }
}

/** Owned count for a checklist line, combining manual count + wardrobe pieces. */
export function ownedFor(item: EnxovalItem, garments: Garment[]): number {
  const fromWardrobe = garments
    .filter((g) => !g.deletedAt && g.categoryId === item.categoryId && (item.size ? g.size === item.size : true) && g.condition !== 'donated')
    .reduce((s, g) => s + g.qty, 0)
  return item.manualOwned + fromWardrobe
}

export interface EnxovalProgress {
  total: number
  owned: number
  pct: number
  essentialsMissing: number
}

export const isActive = (i: EnxovalItem) => !i.deletedAt && !i.hidden

export function progress(items: EnxovalItem[], garments: Garment[], reserved: Record<string, number> = {}): EnxovalProgress {
  let total = 0
  let owned = 0
  let essentialsMissing = 0
  for (const it of items) {
    if (!isActive(it)) continue
    const have = Math.min(it.targetQty, ownedFor(it, garments) + (reserved[it.id] ?? 0))
    total += it.targetQty
    owned += have
    if (it.priority === 'essential' && have < it.targetQty) essentialsMissing++
  }
  return { total, owned, pct: total ? Math.round((owned / total) * 100) : 0, essentialsMissing }
}

// ——— Explanations ("why this quantity?") ———

export type ExplainPart =
  | { k: 'sized'; size: SizeCode; season: Season; thermal: Thermal; months: number }
  | { k: 'season'; season: Season; thermal: Thermal }
  | { k: 'standard' }
  | { k: 'laundry'; days: number }
  | { k: 'style'; style: EnxovalStyle }
  | { k: 'custom' }

export function explainItem(item: EnxovalItem, dueOrBirth: string, climate: ClimateZone, hemisphere: Hemisphere, style: EnxovalStyle = 'standard', laundryEveryDays = 2): ExplainPart[] {
  const c = CATEGORY_BY_ID[item.categoryId]
  if (!c || item.source === 'custom') return [{ k: 'custom' }]
  const parts: ExplainPart[] = []
  if (c.sized && item.size) {
    const d = sizeMidDate(item.size, dueOrBirth)
    const w = SIZES[sizeIndex(item.size)]
    parts.push({ k: 'sized', size: item.size, season: seasonAt(d, hemisphere), thermal: thermalAt(d, climate, hemisphere), months: w.to - w.from })
  } else if (c.qty && new Set(Object.values(c.qty)).size > 1) {
    const d = new Date(dueOrBirth + 'T12:00:00')
    parts.push({ k: 'season', season: seasonAt(d, hemisphere), thermal: thermalAt(d, climate, hemisphere) })
  } else {
    parts.push({ k: 'standard' })
  }
  const big = !c.sized && (c.qty?.mild ?? 0) <= 1 && c.group !== 'clothing'
  if (c.group === 'clothing' && laundryEveryDays !== 2) parts.push({ k: 'laundry', days: laundryEveryDays })
  if (style !== 'standard' && !big) parts.push({ k: 'style', style })
  return parts
}
