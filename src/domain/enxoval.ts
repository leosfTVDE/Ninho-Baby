import { CATALOG } from './catalog'
import { sizeMidDate } from './sizes'
import type { ClimateZone, EnxovalItem, Garment, Hemisphere, Priority, SizeCode, Thermal } from './types'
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

export interface GenerateInput {
  babyId: string
  dueOrBirth: string
  climate: ClimateZone
  hemisphere: Hemisphere
}

/**
 * Builds the suggested enxoval:
 *  - sized items: one line per size, quantity adjusted by the thermal feel of
 *    the season in which that size will actually be worn;
 *  - unsized items: quantity by the season around birth.
 */
export function generateEnxoval(input: GenerateInput): EnxovalItem[] {
  const now = Date.now()
  const birthThermal = thermalAt(new Date(input.dueOrBirth + 'T12:00:00'), input.climate, input.hemisphere)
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
        const qty = byThermal[th]
        if (qty <= 0) continue
        // Later sizes are less urgent: buy closer to time (and gifts usually cover them).
        const priority: Priority = size === 'nb' || size === '0-3' ? c.priority : c.priority === 'essential' ? 'recommended' : c.priority
        out.push({ ...base, id: uid(), size, targetQty: qty, priority, phase: size === '3-6' ? 'first_months' : c.phase })
      }
    } else if (c.qty) {
      const qty = c.qty[birthThermal]
      if (qty <= 0) continue
      out.push({ ...base, id: uid(), targetQty: qty })
    }
  }
  return out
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

export function progress(items: EnxovalItem[], garments: Garment[], reserved: Record<string, number> = {}): EnxovalProgress {
  let total = 0
  let owned = 0
  let essentialsMissing = 0
  for (const it of items) {
    if (it.deletedAt) continue
    const have = Math.min(it.targetQty, ownedFor(it, garments) + (reserved[it.id] ?? 0))
    total += it.targetQty
    owned += have
    if (it.priority === 'essential' && have < it.targetQty) essentialsMissing++
  }
  return { total, owned, pct: total ? Math.round((owned / total) * 100) : 0, essentialsMissing }
}
