import { CATALOG, CATEGORY_BY_ID } from './catalog'
import { ageInMonths, currentSize, nextSize, SIZES, sizeIndex } from './sizes'
import type { Baby, Garment, SizeCode } from './types'

export type AlertKind = 'low_stock' | 'outgrowing' | 'next_size_empty' | 'outgrown_pieces'

export interface StockAlert {
  kind: AlertKind
  categoryId?: string
  size?: SizeCode
  /** Days of coverage for low_stock, pieces for others. */
  value: number
  severity: 'high' | 'medium' | 'low'
}

export const babyRef = (b: Baby) => b.birthDate ?? b.dueDate
/** Born = birth date informed, or due date already passed. */
export const isBorn = (b: Baby) => !!b.birthDate || ageInMonths(babyRef(b)) >= 0

/** Clean, wearable pieces of a category in a size. */
export function available(garments: Garment[], categoryId: string, size?: SizeCode) {
  return garments
    .filter((g) => !g.deletedAt && g.categoryId === categoryId && (!size || g.size === size) && (g.condition === 'new' || g.condition === 'good' || g.condition === 'worn'))
    .reduce((s, g) => s + Math.max(0, g.qty - g.inLaundry), 0)
}

/**
 * Stock + growth alerts:
 *  - low_stock: clean pieces in current size cover fewer days than the laundry cycle;
 *  - outgrowing: baby is in the last ~3 weeks of the current size window;
 *  - next_size_empty: outgrowing and nothing registered in the next size;
 *  - outgrown_pieces: pieces in sizes already passed (suggest donate/sell/store).
 */
export function computeAlerts(baby: Baby, garments: Garment[], laundryEveryDays: number, now = new Date()): StockAlert[] {
  const alerts: StockAlert[] = []
  const age = ageInMonths(babyRef(baby), now)
  const size = currentSize(age)
  const born = !!baby.birthDate || age >= 0

  if (born) {
    for (const c of CATALOG) {
      if (!c.dailyUse) continue
      const have = available(garments, c.id, c.sized ? size : undefined)
      const days = have / c.dailyUse
      const need = laundryEveryDays + 1
      if (days < need) {
        alerts.push({ kind: 'low_stock', categoryId: c.id, size: c.sized ? size : undefined, value: Math.floor(days), severity: days < need / 2 ? 'high' : 'medium' })
      }
    }
  }

  const win = SIZES[sizeIndex(size)]
  const monthsLeft = win.to - Math.max(age, 0)
  const nxt = nextSize(size)
  if (born && monthsLeft <= 0.75 && nxt) {
    alerts.push({ kind: 'outgrowing', size, value: Math.max(0, Math.round(monthsLeft * 30)), severity: 'medium' })
    const nextCount = garments.filter((g) => !g.deletedAt && g.size === nxt && CATEGORY_BY_ID[g.categoryId]?.sized).reduce((s, g) => s + g.qty, 0)
    if (nextCount < 6) alerts.push({ kind: 'next_size_empty', size: nxt, value: nextCount, severity: 'high' })
  }

  const passed = garments.filter((g) => !g.deletedAt && g.condition !== 'outgrown' && g.condition !== 'donated' && CATEGORY_BY_ID[g.categoryId]?.sized && sizeIndex(g.size) < sizeIndex(size))
  if (passed.length) alerts.push({ kind: 'outgrown_pieces', value: passed.reduce((s, g) => s + g.qty, 0), severity: 'low' })

  const rank = { high: 0, medium: 1, low: 2 }
  return alerts.sort((a, b) => rank[a.severity] - rank[b.severity])
}

/** Rotation hint: least-used clean pieces first so wear is spread evenly. */
export function rotationOrder(garments: Garment[]) {
  return [...garments].sort((a, b) => a.useCount - b.useCount || (a.lastUsedAt ?? 0) - (b.lastUsedAt ?? 0))
}
