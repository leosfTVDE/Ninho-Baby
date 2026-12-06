import { CATALOG } from './catalog'
import { adjustQty, seasonAt, thermalAt, type Season } from './enxoval'
import { sizeMidDate } from './sizes'
import type { ClimateZone, EnxovalItem, EnxovalStyle, Hemisphere, SizeCode, Thermal } from './types'

export interface SizeSummary { size: SizeCode; pieces: number; season: Season; thermal: Thermal }
export interface EnxovalSummary {
  /** Clothing pieces in this family's list (sized clothing only). */
  clothing: number
  /**
   * Same clothing categories and sizes, but taking the largest quantity of any season —
   * what a list that ignores the birth season would have. Honest, from the same catalog.
   */
  ignoringSeason: number
  /** Lines in the whole list (all groups). */
  lines: number
  bySize: SizeSummary[]
}

/** Numbers for the "your enxoval is ready" screen, computed from the real generated list. */
export function summarizeEnxoval(items: EnxovalItem[], input: { dueOrBirth: string; climate: ClimateZone; hemisphere: Hemisphere; style?: EnxovalStyle; laundryEveryDays?: number }): EnxovalSummary {
  const clothingIds = new Set(CATALOG.filter((c) => c.group === 'clothing' && c.sized).map((c) => c.id))
  const sized = items.filter((i) => clothingIds.has(i.categoryId) && i.size)
  const clothing = sized.reduce((n, i) => n + i.targetQty, 0)
  let ignoringSeason = 0
  const sizes = new Set<SizeCode>()
  for (const c of CATALOG) {
    if (c.group !== 'clothing' || !c.sized || !c.perSize) continue
    for (const [size, byThermal] of Object.entries(c.perSize) as [SizeCode, Record<Thermal, number>][]) {
      const max = Math.max(byThermal.hot, byThermal.mild, byThermal.cold)
      if (max > 0) { ignoringSeason += adjustQty(max, c, input.style, input.laundryEveryDays); sizes.add(size) }
    }
  }
  const bySize = [...sizes].map((size) => {
    const d = sizeMidDate(size, input.dueOrBirth)
    return {
      size,
      pieces: sized.filter((i) => i.size === size).reduce((n, i) => n + i.targetQty, 0),
      season: seasonAt(d, input.hemisphere),
      thermal: thermalAt(d, input.climate, input.hemisphere),
    }
  })
  return { clothing, ignoringSeason, lines: items.length, bySize }
}

export const THERMAL_ICON = { hot: '☀️', mild: '🍂', cold: '❄️' } as const
