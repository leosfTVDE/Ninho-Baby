import { isActive, ownedFor, seasonAt, thermalAt, type Season } from './enxoval'
import { SIZES, sizeIndex, sizeMidDate } from './sizes'
import type { Baby, ClimateZone, EnxovalItem, Garment, Hemisphere, SizeCode, Thermal } from './types'

/**
 * "What to buy now × later": every enxoval line gets a deadline from data the app already has.
 * - maternity bag → week 34 (6 weeks before the due date)
 * - arrival (newborn items + size RN) → week 36 (4 weeks before)
 * - first-month items without size → 3 weeks after birth
 * - each clothing size after RN → 2 weeks before the baby starts wearing it
 * Week 34/36 are the usual references in enxoval guides; shown as a suggestion, not medical advice.
 */
export type MilestoneKey = 'bag' | 'arrival' | 'month1' | `size:${SizeCode}`
export type MilestoneStatus = 'done' | 'late' | 'soon' | 'later'

export interface MilestoneLine { item: EnxovalItem; owned: number; missing: number }
export interface Milestone {
  key: MilestoneKey
  deadline: Date
  /** Pregnancy week of the deadline (bag/arrival only). */
  week?: number
  size?: SizeCode
  season?: Season
  thermal?: Thermal
  total: number
  done: number
  lines: MilestoneLine[]
  status: MilestoneStatus
}

const DAY = 86_400_000
const SOON_DAYS = 70

const at = (iso: string) => new Date(iso + 'T12:00:00')
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY)

/** Which milestone a line belongs to, and its deadline. */
export function deadlineOf(item: Pick<EnxovalItem, 'phase' | 'size'>, ref: string): { key: MilestoneKey; date: Date; week?: number } {
  const birth = at(ref)
  if (item.phase === 'maternity') return { key: 'bag', date: addDays(birth, -42), week: 34 }
  if (item.size && item.size !== 'nb') {
    const s = SIZES[sizeIndex(item.size)]
    return { key: `size:${item.size}`, date: addDays(birth, Math.round(s.from * 30.4375) - 14) }
  }
  if (item.phase === 'newborn' || item.size === 'nb') return { key: 'arrival', date: addDays(birth, -28), week: 36 }
  return { key: 'month1', date: addDays(birth, 21) }
}

/** ISO date (yyyy-mm-dd) of a line's deadline — used on the public gift list. */
export const deadlineIso = (item: Pick<EnxovalItem, 'phase' | 'size'>, ref: string) => deadlineOf(item, ref).date.toISOString().slice(0, 10)

export function buildTimeline(baby: Baby, items: EnxovalItem[], garments: Garment[], climate: ClimateZone, hemisphere: Hemisphere, now = new Date()): Milestone[] {
  const ref = baby.birthDate ?? baby.dueDate
  const born = !!baby.birthDate
  const map = new Map<MilestoneKey, Milestone>()
  for (const item of items.filter(isActive)) {
    const d = deadlineOf(item, ref)
    // After the birth the bag is history: don't nag about it.
    if (born && d.key === 'bag') continue
    let m = map.get(d.key)
    if (!m) {
      const size = d.key.startsWith('size:') ? (d.key.slice(5) as SizeCode) : undefined
      const mid = size ? sizeMidDate(size, ref) : undefined
      m = { key: d.key, deadline: d.date, week: d.week, size, season: mid && seasonAt(mid, hemisphere), thermal: mid && thermalAt(mid, climate, hemisphere), total: 0, done: 0, lines: [], status: 'later' }
      map.set(d.key, m)
    }
    const owned = ownedFor(item, garments)
    m.total += item.targetQty
    m.done += Math.min(owned, item.targetQty)
    if (owned < item.targetQty) m.lines.push({ item, owned, missing: item.targetQty - owned })
  }
  const list = [...map.values()].sort((a, b) => a.deadline.getTime() - b.deadline.getTime())
  for (const m of list) {
    const days = (m.deadline.getTime() - now.getTime()) / DAY
    // Bag and arrival are never "can wait": they must be ready before the birth.
    const urgent = m.key === 'bag' || m.key === 'arrival'
    m.status = m.done >= m.total ? 'done' : days < 0 ? 'late' : urgent || days <= SOON_DAYS ? 'soon' : 'later'
    m.lines.sort((a, b) => (a.item.priority === 'essential' ? 0 : 1) - (b.item.priority === 'essential' ? 0 : 1) || b.missing - a.missing)
  }
  return list
}

/** Open milestones that matter now (late or due within ~10 weeks). */
export const buyNow = (timeline: Milestone[]) => timeline.filter((m) => m.status === 'late' || m.status === 'soon')

export const daysUntil = (d: Date, now = new Date()) => Math.ceil((d.getTime() - now.getTime()) / DAY)
