import Dexie, { type EntityTable } from 'dexie'
import type { Baby, EnxovalItem, Garment, Settings, WearLog } from '../domain/types'

/**
 * Local-first storage. Every row has updatedAt/deletedAt so a future
 * cloud sync (Netlify DB/Postgres) can do last-write-wins merges per row.
 */
export class NinhoDB extends Dexie {
  settings!: EntityTable<Settings, 'id'>
  babies!: EntityTable<Baby, 'id'>
  items!: EntityTable<EnxovalItem, 'id'>
  garments!: EntityTable<Garment, 'id'>
  wearLogs!: EntityTable<WearLog, 'id'>

  constructor() {
    super('ninho')
    this.version(1).stores({
      settings: 'id',
      babies: 'id, updatedAt',
      items: 'id, babyId, categoryId, [babyId+categoryId], updatedAt',
      garments: 'id, babyId, categoryId, size, [babyId+categoryId], updatedAt',
      wearLogs: '++id, garmentId, babyId, at',
    })
  }
}

export const db = new NinhoDB()

export function guessLocale(): Settings['locale'] {
  const l = navigator.language
  if (l.startsWith('pt-PT')) return 'pt-PT'
  if (l.startsWith('pt')) return 'pt-BR'
  return 'en'
}

export function defaultSettings(): Settings {
  const locale = guessLocale()
  return {
    id: 'settings',
    locale,
    currency: locale === 'pt-BR' ? 'BRL' : locale === 'pt-PT' ? 'EUR' : 'USD',
    hemisphere: locale === 'pt-BR' ? 'south' : 'north',
    climate: locale === 'pt-BR' ? 'tropical' : 'temperate',
    theme: 'system',
    laundryEveryDays: 2,
    enxovalStyle: 'standard',
    plan: 'free',
    onboarded: false,
    photoScansThisMonth: 0,
    photoScansMonth: new Date().toISOString().slice(0, 7),
  }
}
