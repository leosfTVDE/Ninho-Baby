import type { Locale, SizeCode } from './types'

/** Age window (months) in which each size is typically worn. */
export const SIZES: { code: SizeCode; from: number; to: number }[] = [
  { code: 'nb', from: 0, to: 1 },
  { code: '0-3', from: 1, to: 3 },
  { code: '3-6', from: 3, to: 6 },
  { code: '6-9', from: 6, to: 9 },
  { code: '9-12', from: 9, to: 12 },
  { code: '12-18', from: 12, to: 18 },
  { code: '18-24', from: 18, to: 24 },
]

const LABELS: Record<Locale, Record<SizeCode, string>> = {
  'pt-BR': { nb: 'RN', '0-3': 'P', '3-6': 'M', '6-9': 'G', '9-12': 'GG', '12-18': '1', '18-24': '2' },
  'pt-PT': { nb: '0-1M', '0-3': '1-3M', '3-6': '3-6M', '6-9': '6-9M', '9-12': '9-12M', '12-18': '12-18M', '18-24': '18-24M' },
  en: { nb: 'NB', '0-3': '0-3M', '3-6': '3-6M', '6-9': '6-9M', '9-12': '9-12M', '12-18': '12-18M', '18-24': '18-24M' },
}

export const sizeLabel = (code: SizeCode | undefined, locale: Locale) =>
  code ? LABELS[locale][code] : ''

export const sizeIndex = (code: SizeCode) => SIZES.findIndex((s) => s.code === code)

/** Baby age in fractional months at a given date (negative before birth). */
export function ageInMonths(birthOrDue: string, at = new Date()): number {
  const b = new Date(birthOrDue + 'T12:00:00')
  return (at.getTime() - b.getTime()) / (1000 * 60 * 60 * 24 * 30.4375)
}

export function currentSize(ageMonths: number): SizeCode {
  if (ageMonths < 0) return 'nb'
  return (SIZES.find((s) => ageMonths < s.to) ?? SIZES[SIZES.length - 1]).code
}

export function nextSize(code: SizeCode): SizeCode | undefined {
  return SIZES[sizeIndex(code) + 1]?.code
}

/** Middle date of the window when a size will be worn — used for season lookup. */
export function sizeMidDate(code: SizeCode, birthOrDue: string): Date {
  const s = SIZES[sizeIndex(code)]
  const d = new Date(birthOrDue + 'T12:00:00')
  d.setDate(d.getDate() + Math.round(((s.from + s.to) / 2) * 30.4375))
  return d
}

/** Map arbitrary tag text (e.g. "RN", "P", "0-3M", "3 meses", "NB") to a canonical size. */
export function parseSizeTag(raw: string | undefined | null): SizeCode | undefined {
  if (!raw) return undefined
  const t = raw.toUpperCase().replace(/\s+/g, '').replace('MESES', 'M').replace('MONTHS', 'M')
  if (/^(RN|NB|NEWBORN|0-1M?|PREMATURO|PREEMIE)$/.test(t)) return 'nb'
  if (/^(P|0-3M?|1-3M?|3M)$/.test(t)) return '0-3'
  if (/^(M|3-6M?|6M)$/.test(t)) return '3-6'
  if (/^(G|6-9M?|9M)$/.test(t)) return '6-9'
  if (/^(GG|9-12M?|12M)$/.test(t)) return '9-12'
  if (/^(1|12-18M?|18M|1A)$/.test(t)) return '12-18'
  if (/^(2|18-24M?|24M|2A)$/.test(t)) return '18-24'
  return undefined
}
