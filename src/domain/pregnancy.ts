import type { Locale } from './types'

const DAY = 24 * 60 * 60 * 1000
/** Due date = 40 weeks (280 days) after the last menstrual period (Naegele). */
export const PREGNANCY_DAYS = 280

export interface Gestation {
  /** Completed weeks (0–42). */
  weeks: number
  /** Extra days beyond completed weeks (0–6). */
  days: number
  /** Month of pregnancy, 1–9 (Brazilian/Portuguese convention). */
  month: number
  trimester: 1 | 2 | 3
  /** 0..1 progress of the pregnancy. */
  progress: number
  daysLeft: number
}

export function gestationAt(dueDate: string, now = new Date()): Gestation {
  // Whole calendar days, independent of the time of day and DST.
  const [y, m, d] = dueDate.split('-').map(Number)
  const due = Date.UTC(y, m - 1, d)
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const elapsed = Math.max(0, Math.round((today - (due - PREGNANCY_DAYS * DAY)) / DAY))
  const weeks = Math.min(42, Math.floor(elapsed / 7))
  return {
    weeks,
    days: elapsed % 7,
    month: Math.min(9, Math.floor(elapsed / 7 / 4.345) + 1),
    trimester: weeks < 14 ? 1 : weeks < 28 ? 2 : 3,
    progress: Math.min(1, elapsed / PREGNANCY_DAYS),
    daysLeft: Math.max(0, Math.round((due - today) / DAY)),
  }
}

type L10n = Record<Locale, string>
export interface SizeRef { week: number; emoji: string; name: L10n; cm: number; grams: number }

/**
 * Approximate size by week (crown–rump until week 20, crown–heel after),
 * with the fruit/vegetable comparisons popular in pregnancy apps.
 */
export const SIZE_BY_WEEK: SizeRef[] = [
  { week: 4, emoji: '🌱', cm: 0.1, grams: 0, name: { 'pt-BR': 'uma semente de papoula', 'pt-PT': 'uma semente de papoila', en: 'a poppy seed' } },
  { week: 6, emoji: '🫘', cm: 0.6, grams: 0, name: { 'pt-BR': 'uma lentilha', 'pt-PT': 'uma lentilha', en: 'a lentil' } },
  { week: 8, emoji: '🫐', cm: 1.6, grams: 1, name: { 'pt-BR': 'um mirtilo', 'pt-PT': 'um mirtilo', en: 'a blueberry' } },
  { week: 10, emoji: '🍓', cm: 3.1, grams: 4, name: { 'pt-BR': 'um morango', 'pt-PT': 'um morango', en: 'a strawberry' } },
  { week: 12, emoji: '🍋', cm: 5.4, grams: 14, name: { 'pt-BR': 'um limão', 'pt-PT': 'um limão', en: 'a lime' } },
  { week: 14, emoji: '🍑', cm: 8.7, grams: 43, name: { 'pt-BR': 'um pêssego', 'pt-PT': 'um pêssego', en: 'a peach' } },
  { week: 16, emoji: '🥑', cm: 11.6, grams: 100, name: { 'pt-BR': 'um abacate', 'pt-PT': 'um abacate', en: 'an avocado' } },
  { week: 18, emoji: '🫑', cm: 14.2, grams: 190, name: { 'pt-BR': 'um pimentão', 'pt-PT': 'um pimento', en: 'a bell pepper' } },
  { week: 20, emoji: '🍌', cm: 25.6, grams: 300, name: { 'pt-BR': 'uma banana', 'pt-PT': 'uma banana', en: 'a banana' } },
  { week: 22, emoji: '🥭', cm: 27.8, grams: 430, name: { 'pt-BR': 'uma manga grande', 'pt-PT': 'uma manga grande', en: 'a large mango' } },
  { week: 24, emoji: '🌽', cm: 30, grams: 600, name: { 'pt-BR': 'uma espiga de milho', 'pt-PT': 'uma maçaroca de milho', en: 'an ear of corn' } },
  { week: 26, emoji: '🥬', cm: 35.6, grams: 760, name: { 'pt-BR': 'um pé de alface', 'pt-PT': 'uma alface', en: 'a head of lettuce' } },
  { week: 28, emoji: '🍆', cm: 37.6, grams: 1000, name: { 'pt-BR': 'uma berinjela', 'pt-PT': 'uma beringela', en: 'an eggplant' } },
  { week: 30, emoji: '🥥', cm: 39.9, grams: 1300, name: { 'pt-BR': 'um coco', 'pt-PT': 'um coco', en: 'a coconut' } },
  { week: 32, emoji: '🍍', cm: 42.4, grams: 1700, name: { 'pt-BR': 'um abacaxi', 'pt-PT': 'um ananás', en: 'a pineapple' } },
  { week: 34, emoji: '🍈', cm: 45, grams: 2100, name: { 'pt-BR': 'um melão', 'pt-PT': 'um melão', en: 'a cantaloupe' } },
  { week: 36, emoji: '🥬', cm: 47.4, grams: 2600, name: { 'pt-BR': 'um repolho', 'pt-PT': 'uma couve', en: 'a cabbage' } },
  { week: 38, emoji: '🎃', cm: 49.8, grams: 3100, name: { 'pt-BR': 'uma abóbora', 'pt-PT': 'uma abóbora', en: 'a small pumpkin' } },
  { week: 40, emoji: '🍉', cm: 51.2, grams: 3400, name: { 'pt-BR': 'uma melancia pequena', 'pt-PT': 'uma melancia pequena', en: 'a small watermelon' } },
]

export function sizeAtWeek(week: number): SizeRef {
  let best = SIZE_BY_WEEK[0]
  for (const s of SIZE_BY_WEEK) if (s.week <= week) best = s
  return best
}
