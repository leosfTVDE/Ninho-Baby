import { useEffect } from 'react'
import { defaultFamilyPrefs, type FamilyLink, type FamilyPrefs, type FamilySnapshot } from '../../domain/family'
import { saveSettings } from '../../db/hooks'
import { publishFamily, refreshParent } from '../../lib/familyApi'
import type { Baby, Settings } from '../../domain/types'

export const prefsOf = (s: Settings): FamilyPrefs => ({ ...defaultFamilyPrefs(), ...s.family })

export async function saveFamily(patch: Partial<FamilyPrefs>, settings: Settings) {
  await saveSettings({ family: { ...prefsOf(settings), ...patch } })
}

export function buildSnapshot(link: FamilyLink, p: FamilyPrefs, baby: Baby, settings: Settings): FamilySnapshot {
  return {
    slug: link.slug,
    linkName: link.name,
    emoji: link.emoji,
    babyName: baby.name,
    dueDate: baby.dueDate,
    birthDate: baby.birthDate,
    locale: link.locale,
    message: link.message?.trim() || undefined,
    show: link.show,
    tone: p.tone,
    template: p.tone === 'custom' ? p.template : undefined,
    oneOff: p.oneOff,
    builtins: p.builtins,
    dates: link.show.dates ? p.dates : [],
    giftListSlug: link.show.gifts ? settings.giftListSlug : undefined,
  }
}

const pubKey = (slug: string) => `ninho.family.pub.${slug}`

/** Publishes every family link whose content changed (runs in the background, retries when online). */
export async function syncFamilyLinks(baby: Baby, settings: Settings) {
  const p = prefsOf(settings)
  let failed = false
  for (const link of p.links) {
    const snap = buildSnapshot(link, p, baby, settings)
    const body = JSON.stringify(snap)
    if (localStorage.getItem(pubKey(link.slug)) === body) continue
    try {
      await publishFamily(snap, link.token)
      localStorage.setItem(pubKey(link.slug), body)
    } catch {
      failed = true
    }
  }
  return !failed
}

export const parentInfo = (baby: Baby, settings: Settings) => ({ babyName: baby.name, dueDate: baby.dueDate, birthDate: baby.birthDate, locale: settings.locale, mode: prefsOf(settings).mode })

export function useFamilySync(baby: Baby | null | undefined, settings: Settings | undefined) {
  useEffect(() => {
    if (baby && settings) refreshParent(parentInfo(baby, settings)).catch(() => {})
  }, [baby, settings])
  useEffect(() => {
    if (!baby || !settings?.family?.links.length) return
    const run = () => { syncFamilyLinks(baby, settings) }
    const t = setTimeout(run, 1200)
    window.addEventListener('online', run)
    return () => { clearTimeout(t); window.removeEventListener('online', run) }
  }, [baby, settings])
}

export const familyUrl = (slug: string) => `${location.origin}/f/${slug}`
