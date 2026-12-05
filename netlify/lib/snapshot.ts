import type { FamilySnapshot, FamilyTone, SpecialDate } from '../../src/domain/family'
import type { Locale } from '../../src/domain/types'

const ISO = /^\d{4}-\d{2}-\d{2}$/
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : undefined)
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d)
const isoOk = (v: unknown): v is string => typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(v))

/**
 * Rebuilds a published family snapshot field by field, so a malformed one can never
 * reach the hourly push job (which reads every field). Returns null when unusable.
 */
export function cleanSnapshot(body: unknown, slug: string): FamilySnapshot | null {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  const babyName = str(b.babyName, 60)?.trim()
  if (!babyName || !isoOk(b.dueDate) || (b.birthDate != null && b.birthDate !== '' && !isoOk(b.birthDate))) return null
  if (!Array.isArray(b.dates) || b.dates.length > 100) return null
  const locale: Locale = b.locale === 'en' || b.locale === 'pt-PT' ? b.locale : 'pt-BR'
  const tone: FamilyTone = b.tone === 'faith' || b.tone === 'fun' || b.tone === 'custom' ? b.tone : 'neutral'
  const show = (b.show && typeof b.show === 'object' ? b.show : {}) as Record<string, unknown>
  const bi = (b.builtins && typeof b.builtins === 'object' ? b.builtins : {}) as Record<string, unknown>
  const dates: SpecialDate[] = []
  for (const d of b.dates as unknown[]) {
    if (!d || typeof d !== 'object') continue
    const x = d as Record<string, unknown>
    if (!isoOk(x.date)) continue
    dates.push({ id: str(x.id, 40) ?? String(dates.length), emoji: str(x.emoji, 16) ?? '📅', title: str(x.title, 80) ?? '', date: x.date, message: str(x.message, 500) })
  }
  const o = b.oneOff as Record<string, unknown> | undefined
  return {
    slug,
    linkName: str(b.linkName, 60) ?? '',
    emoji: str(b.emoji, 16) ?? '💚',
    babyName,
    dueDate: b.dueDate as string,
    birthDate: isoOk(b.birthDate) ? b.birthDate : undefined,
    locale,
    message: str(b.message, 500),
    show: { fetus: bool(show.fetus, true), size: bool(show.size, true), dates: bool(show.dates, true), gifts: bool(show.gifts, false) },
    tone,
    template: str(b.template, 1000),
    oneOff: o && typeof o === 'object' && Number.isInteger(o.week) && typeof o.text === 'string' ? { week: o.week as number, text: o.text.slice(0, 1000) } : undefined,
    builtins: { birth: bool(bi.birth, true), months: bool(bi.months, true), countdown: bool(bi.countdown, true) },
    dates,
    giftListSlug: typeof b.giftListSlug === 'string' && /^[a-z0-9]{8,32}$/.test(b.giftListSlug) ? b.giftListSlug : undefined,
    updatedAt: Date.now(),
  }
}
