import { gestationAt, sizeAtWeek } from './pregnancy'
import type { Locale } from './types'

/**
 * "Família que acompanha": relatives follow the pregnancy through
 *  1. a weekly card the mother sends to the family WhatsApp group (no cost), and
 *  2. read-only links (/f/:slug) whose visitors can opt in to weekly web-push notices.
 * Shared by the app, the public page and the Netlify functions (pure, no DOM).
 */

export type FamilyMode = 'both' | 'whatsapp' | 'link'
export type FamilyTone = 'neutral' | 'faith' | 'fun' | 'custom'

export interface SpecialDate {
  id: string
  emoji: string
  title: string
  /** YYYY-MM-DD */
  date: string
  message?: string
}

export interface FamilyShow {
  fetus: boolean
  size: boolean
  dates: boolean
  gifts: boolean
}

export interface FamilyLink {
  id: string
  slug: string
  /** Owner secret (stays on the device). */
  token: string
  name: string
  emoji: string
  message?: string
  locale: Locale
  show: FamilyShow
  createdAt: number
}

export interface FamilyPrefs {
  mode: FamilyMode
  tone: FamilyTone
  /** Text used when tone = custom (with {variables}). */
  template?: string
  /** A different text for one specific week only. */
  oneOff?: { week: number; text: string }
  builtins: { birth: boolean; months: boolean; countdown: boolean }
  dates: SpecialDate[]
  links: FamilyLink[]
  /** Last pregnancy week (or month after birth, negative) the mother shared on WhatsApp. */
  sharedKey?: string
  seenHelp?: boolean
}

export const defaultFamilyPrefs = (): FamilyPrefs => ({
  mode: 'both',
  tone: 'neutral',
  builtins: { birth: true, months: true, countdown: true },
  dates: [],
  links: [],
})

/** What a family link publishes (no enxoval, no photos, no personal data beyond the baby's name). */
export interface FamilySnapshot {
  slug: string
  linkName: string
  emoji: string
  babyName: string
  dueDate: string
  birthDate?: string
  locale: Locale
  message?: string
  show: FamilyShow
  tone: FamilyTone
  template?: string
  oneOff?: { week: number; text: string }
  builtins: { birth: boolean; months: boolean; countdown: boolean }
  dates: SpecialDate[]
  giftListSlug?: string
  updatedAt?: number
}

type L10n = Record<Locale, string>

/** Short, family-friendly novelty per development stage (ids match fetusArt stages). */
const NEWS: { from: number; text: L10n }[] = [
  { from: 0, text: { 'pt-BR': 'Tudo está só começando! 🌱', 'pt-PT': 'Está tudo só a começar! 🌱', en: 'It is all just beginning! 🌱' } },
  { from: 5, text: { 'pt-BR': 'O coraçãozinho já está batendo. ❤️', 'pt-PT': 'O coraçãozinho já está a bater. ❤️', en: 'The tiny heart is already beating. ❤️' } },
  { from: 7, text: { 'pt-BR': 'Os bracinhos e as perninhas estão se formando.', 'pt-PT': 'Os bracinhos e as perninhas estão a formar-se.', en: 'Little arms and legs are forming.' } },
  { from: 9, text: { 'pt-BR': 'Já se mexe, mesmo que a mamãe ainda não sinta.', 'pt-PT': 'Já se mexe, mesmo que a mãe ainda não sinta.', en: 'Already moving, even if mum can’t feel it yet.' } },
  { from: 14, text: { 'pt-BR': 'Faz caretas e chupa o dedo. Os chutes estão chegando!', 'pt-PT': 'Faz caretas e chucha no dedo. Os pontapés estão a chegar!', en: 'Pulling faces and sucking a thumb. Kicks are coming!' } },
  { from: 22, text: { 'pt-BR': 'Já reconhece as vozes de quem mais conversa com o bebê.', 'pt-PT': 'Já reconhece as vozes de quem mais conversa com o bebé.', en: 'Already recognises the voices of the people who talk to them most.' } },
  { from: 30, text: { 'pt-BR': 'Está ganhando peso e se preparando para nascer.', 'pt-PT': 'Está a ganhar peso e a preparar-se para nascer.', en: 'Gaining weight and getting ready to be born.' } },
]

export function newsAt(week: number, locale: Locale) {
  let n = NEWS[0]
  for (const x of NEWS) if (x.from <= week) n = x
  return n.text[locale]
}

export const TEMPLATES: Record<Exclude<FamilyTone, 'custom'>, L10n> = {
  neutral: {
    'pt-BR': '🍼 {nome} chegou à semana {semana}! Já está do tamanho de {fruta}. {novidade} Faltam {faltam} semanas. 💚',
    'pt-PT': '🍼 {nome} chegou à semana {semana}! Já está do tamanho de {fruta}. {novidade} Faltam {faltam} semanas. 💚',
    en: '🍼 {nome} reached week {semana}! Now the size of {fruta}. {novidade} {faltam} weeks to go. 💚',
  },
  faith: {
    'pt-BR': '🙏 Graças a Deus, {nome} completou {semana} semanas! Já está do tamanho de {fruta}. {novidade} Obrigada pelas orações! 💚',
    'pt-PT': '🙏 Graças a Deus, {nome} completou {semana} semanas! Já está do tamanho de {fruta}. {novidade} Obrigada pelas orações! 💚',
    en: '🙏 Thank God, {nome} is {semana} weeks along! Now the size of {fruta}. {novidade} Thank you for your prayers! 💚',
  },
  fun: {
    'pt-BR': '📣 Notícias da barriga: semana {semana}! {nome} já está do tamanho de {fruta} 😄 {novidade} Faltam só {faltam} semanas!',
    'pt-PT': '📣 Notícias da barriga: semana {semana}! {nome} já está do tamanho de {fruta} 😄 {novidade} Faltam só {faltam} semanas!',
    en: '📣 Bump news: week {semana}! {nome} is now the size of {fruta} 😄 {novidade} Only {faltam} weeks to go!',
  },
}

const MONTHS: Record<FamilyTone, L10n> = {
  neutral: { 'pt-BR': '🎂 {nome} completa {meses} hoje! 💚', 'pt-PT': '🎂 {nome} faz {meses} hoje! 💚', en: '🎂 {nome} turns {meses} today! 💚' },
  faith: { 'pt-BR': '🙏 Graças a Deus, {nome} completa {meses} hoje! 💚', 'pt-PT': '🙏 Graças a Deus, {nome} faz {meses} hoje! 💚', en: '🙏 Thank God, {nome} turns {meses} today! 💚' },
  fun: { 'pt-BR': '🎉 Mesversário! {nome} completa {meses} hoje 😄', 'pt-PT': '🎉 Mêsversário! {nome} faz {meses} hoje 😄', en: '🎉 Happy month-day! {nome} turns {meses} today 😄' },
  custom: { 'pt-BR': '🎂 {nome} completa {meses} hoje! 💚', 'pt-PT': '🎂 {nome} faz {meses} hoje! 💚', en: '🎂 {nome} turns {meses} today! 💚' },
}

const L: Record<string, L10n> = {
  weekTitle: { 'pt-BR': 'Semana {semana} {emoji}', 'pt-PT': 'Semana {semana} {emoji}', en: 'Week {semana} {emoji}' },
  bornTitle: { 'pt-BR': '{nome} nasceu! 🎉', 'pt-PT': '{nome} nasceu! 🎉', en: '{nome} is born! 🎉' },
  bornBody: { 'pt-BR': 'Chegou! Toque para ver a novidade. 💚', 'pt-PT': 'Chegou! Toque para ver a novidade. 💚', en: 'The baby has arrived! Tap to see. 💚' },
  countdown: { 'pt-BR': 'Faltam {n} dias para {nome} chegar! ⏳', 'pt-PT': 'Faltam {n} dias para {nome} chegar! ⏳', en: '{n} days until {nome} arrives! ⏳' },
  special: { 'pt-BR': 'Hoje é dia de {titulo}! 💚', 'pt-PT': 'Hoje é dia de {titulo}! 💚', en: 'Today is {titulo}! 💚' },
  month1: { 'pt-BR': '1 mês', 'pt-PT': '1 mês', en: '1 month' },
  monthN: { 'pt-BR': '{n} meses', 'pt-PT': '{n} meses', en: '{n} months' },
  welcomeTitle: { 'pt-BR': 'Pronto! 🔔', 'pt-PT': 'Pronto! 🔔', en: 'All set! 🔔' },
  welcomeBody: { 'pt-BR': 'Você vai receber as novidades de {nome} toda semana.', 'pt-PT': 'Vai receber as novidades de {nome} todas as semanas.', en: 'You will get news about {nome} every week.' },
}

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)).replace(/\s{2,}/g, ' ').trim()

export const lt = (key: keyof typeof L, locale: Locale, vars: Record<string, string | number> = {}) => fill(L[key][locale], vars)

export function monthsLabel(n: number, locale: Locale) {
  return n === 1 ? L.month1[locale] : fill(L.monthN[locale], { n })
}

export interface WeekVars { nome: string; semana: number; fruta: string; novidade: string; faltam: number; emoji: string }

export function weekVars(babyName: string, dueDate: string, locale: Locale, now = new Date()): WeekVars {
  const g = gestationAt(dueDate, now)
  const size = sizeAtWeek(g.weeks)
  return {
    nome: babyName,
    semana: g.weeks,
    fruta: size.name[locale],
    novidade: newsAt(g.weeks, locale),
    faltam: Math.max(0, Math.ceil(g.daysLeft / 7)),
    emoji: size.emoji,
  }
}

export function templateFor(p: { tone: FamilyTone; template?: string }, locale: Locale) {
  if (p.tone === 'custom' && p.template?.trim()) return p.template
  return TEMPLATES[p.tone === 'custom' ? 'neutral' : p.tone][locale]
}

/** The weekly text (honours the one-week override). */
export function weeklyText(p: { tone: FamilyTone; template?: string; oneOff?: { week: number; text: string } }, v: WeekVars, locale: Locale) {
  const tpl = p.oneOff && p.oneOff.week === v.semana && p.oneOff.text.trim() ? p.oneOff.text : templateFor(p, locale)
  return fill(tpl, { ...v })
}

const DAY = 86400000
const utcDay = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) }
/** Whole months between two ISO dates (only counts on the same day-of-month or later). */
export function monthsBetween(fromIso: string, toIso: string) {
  const [y1, m1, d1] = fromIso.split('-').map(Number)
  const [y2, m2, d2] = toIso.split('-').map(Number)
  return (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0)
}

export interface FamilyEvent { key: string; title: string; body: string; week?: number }

/**
 * Notices due on `localDate` (YYYY-MM-DD, in the relative's own timezone).
 * Weekly notice fires on the day a new gestational week starts.
 */
export function eventsOn(s: FamilySnapshot, localDate: string): FamilyEvent[] {
  const out: FamilyEvent[] = []
  const loc = s.locale
  const today = new Date(utcDay(localDate) + 12 * 3600000)
  if (!s.birthDate) {
    const v = weekVars(s.babyName, s.dueDate, loc, new Date(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
    const g = gestationAt(s.dueDate, new Date(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
    if (g.days === 0 && g.weeks >= 4 && g.weeks <= 42) {
      out.push({ key: `w${g.weeks}`, week: g.weeks, title: fill(L.weekTitle[loc], { semana: g.weeks, emoji: v.emoji }), body: weeklyText(s, v, loc) })
    }
    if (s.builtins.countdown) {
      const left = Math.round((utcDay(s.dueDate) - utcDay(localDate)) / DAY)
      if (left === 30 || left === 7) out.push({ key: `c${left}`, title: lt('countdown', loc, { n: left, nome: s.babyName }), body: v.novidade })
    }
  } else if (s.builtins.months) {
    const b = s.birthDate
    const n = monthsBetween(b, localDate)
    const [, , bd] = b.split('-').map(Number)
    const [ly, lm, ld] = localDate.split('-').map(Number)
    const lastDay = new Date(Date.UTC(ly, lm, 0)).getUTCDate()
    if (n >= 1 && n <= 24 && ld === Math.min(bd, lastDay)) {
      out.push({ key: `m${n}`, title: fill(MONTHS[s.tone][loc], { nome: s.babyName, meses: monthsLabel(n, loc) }), body: '💚' })
    }
  }
  if (s.show.dates) {
    for (const d of s.dates) {
      if (d.date === localDate) out.push({ key: `d:${d.id}`, title: `${d.emoji} ${d.title}`, body: d.message?.trim() || lt('special', loc, { titulo: d.title }) })
    }
  }
  return out
}

export const monthText = (tone: FamilyTone, locale: Locale, nome: string, n: number) => fill(MONTHS[tone][locale], { nome, meses: monthsLabel(n, locale) })
