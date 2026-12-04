import { db, defaultSettings } from './db'
import { generateEnxoval, mergeSuggestions } from '../domain/enxoval'
import { babyRef } from '../domain/stock'

/**
 * Recalculates suggestions for a baby with the current settings.
 * Safe to call anytime: the family's own choices are always preserved.
 */
export async function recalcEnxoval(babyId: string) {
  const [baby, s] = await Promise.all([db.babies.get(babyId), db.settings.get('settings')])
  if (!baby) return
  const st = s ?? defaultSettings()
  const fresh = generateEnxoval({
    babyId,
    dueOrBirth: babyRef(baby),
    climate: st.climate,
    hemisphere: st.hemisphere,
    style: st.enxovalStyle ?? 'standard',
    laundryEveryDays: st.laundryEveryDays,
  })
  await db.transaction('rw', db.items, async () => {
    const existing = await db.items.where('babyId').equals(babyId).toArray()
    const { put, remove } = mergeSuggestions(existing, fresh)
    await db.items.bulkDelete(remove)
    await db.items.bulkPut(put)
  })
}
