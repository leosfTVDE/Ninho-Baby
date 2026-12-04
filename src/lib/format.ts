import type { Currency, Locale } from '../domain/types'

export const money = (v: number, currency: Currency, locale: Locale) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: v % 1 ? 2 : 0 }).format(v)

export const date = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso + 'T12:00:00'))

export const monthKey = (d = new Date()) => d.toISOString().slice(0, 7)
