import { useLiveQuery } from 'dexie-react-hooks'
import { db, defaultSettings } from './db'
import type { Settings } from '../domain/types'

export function useSettings(): Settings | undefined {
  return useLiveQuery(async () => (await db.settings.get('settings')) ?? defaultSettings(), [])
}

export async function saveSettings(patch: Partial<Settings>) {
  const cur = (await db.settings.get('settings')) ?? defaultSettings()
  await db.settings.put({ ...cur, ...patch })
}

export function useActiveBaby() {
  return useLiveQuery(async () => {
    const s = await db.settings.get('settings')
    if (!s?.activeBabyId) return null
    return (await db.babies.get(s.activeBabyId)) ?? null
  }, [])
}

export function useItems(babyId?: string) {
  return useLiveQuery(async () => (babyId ? (await db.items.where('babyId').equals(babyId).toArray()).filter((i) => !i.deletedAt) : []), [babyId]) ?? []
}

export function useGarments(babyId?: string) {
  return useLiveQuery(async () => (babyId ? (await db.garments.where('babyId').equals(babyId).toArray()).filter((g) => !g.deletedAt) : []), [babyId]) ?? []
}

export const touch = <T extends object>(o: T) => ({ ...o, updatedAt: Date.now() })
