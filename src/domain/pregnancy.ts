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

export interface StageInfo { id: string; from: number; to: number; title: L10n; text: L10n }

/** What happens in each phase (gestational weeks, counted like the due date). */
export const STAGE_INFO: StageInfo[] = [
  {
    id: 'zygote', from: 1, to: 2,
    title: { 'pt-BR': 'Fecundação', 'pt-PT': 'Fecundação', en: 'Fertilisation' },
    text: {
      'pt-BR': 'Óvulo e espermatozoide se encontram: uma única célula com todo o DNA do bebê.',
      'pt-PT': 'Óvulo e espermatozoide encontram-se: uma única célula com todo o ADN do bebé.',
      en: 'Egg and sperm meet: a single cell carrying all of the baby’s DNA.',
    },
  },
  {
    id: 'blastocyst', from: 3, to: 4,
    title: { 'pt-BR': 'Implantação', 'pt-PT': 'Implantação', en: 'Implantation' },
    text: {
      'pt-BR': 'As células se multiplicam sem parar e o embrião se aninha no útero.',
      'pt-PT': 'As células multiplicam-se sem parar e o embrião aninha-se no útero.',
      en: 'Cells keep dividing and the embryo nestles into the uterus.',
    },
  },
  {
    id: 'embryo', from: 5, to: 6,
    title: { 'pt-BR': 'O coração começa a bater', 'pt-PT': 'O coração começa a bater', en: 'The heart starts beating' },
    text: {
      'pt-BR': 'Forma-se o tubo neural (futuro cérebro e coluna) e o coraçãozinho dá as primeiras batidas.',
      'pt-PT': 'Forma-se o tubo neural (futuro cérebro e coluna) e o coraçãozinho dá as primeiras batidas.',
      en: 'The neural tube (future brain and spine) forms and the tiny heart starts to beat.',
    },
  },
  {
    id: 'limbs', from: 7, to: 8,
    title: { 'pt-BR': 'Bracinhos e perninhas', 'pt-PT': 'Bracinhos e perninhas', en: 'Arms and legs' },
    text: {
      'pt-BR': 'Braços e pernas surgem como pequenos remos; os dedinhos começam a se desenhar.',
      'pt-PT': 'Braços e pernas surgem como pequenos remos; os dedinhos começam a desenhar-se.',
      en: 'Arms and legs appear as tiny paddles; fingers and toes start to take shape.',
    },
  },
  {
    id: 'fetus', from: 9, to: 13,
    title: { 'pt-BR': 'Agora é um feto', 'pt-PT': 'Agora é um feto', en: 'Now a fetus' },
    text: {
      'pt-BR': 'Os órgãos principais estão formados, os dedos se separam e o bebê já se mexe (você ainda não sente).',
      'pt-PT': 'Os órgãos principais estão formados, os dedos separam-se e o bebé já se mexe (ainda não se sente).',
      en: 'Major organs are formed, fingers separate and the baby already moves (you can’t feel it yet).',
    },
  },
  {
    id: 'growing', from: 14, to: 21,
    title: { 'pt-BR': 'Caretas e primeiros chutes', 'pt-PT': 'Caretas e primeiros pontapés', en: 'Faces and first kicks' },
    text: {
      'pt-BR': 'Chupa o dedo, faz caretas e, por volta de 18–20 semanas, a mãe começa a sentir os movimentos.',
      'pt-PT': 'Chucha no dedo, faz caretas e, por volta das 18–20 semanas, a mãe começa a sentir os movimentos.',
      en: 'Sucks a thumb, pulls faces, and around 18–20 weeks mum starts to feel the movements.',
    },
  },
  {
    id: 'chubby', from: 22, to: 29,
    title: { 'pt-BR': 'Já ouve a voz de vocês', 'pt-PT': 'Já ouve a vossa voz', en: 'Hears your voice' },
    text: {
      'pt-BR': 'Reconhece sons e vozes, abre os olhos (~26–28 semanas) e começa a ganhar gordurinha.',
      'pt-PT': 'Reconhece sons e vozes, abre os olhos (~26–28 semanas) e começa a ganhar gordurinha.',
      en: 'Recognises sounds and voices, opens the eyes (~26–28 weeks) and starts gaining baby fat.',
    },
  },
  {
    id: 'headdown', from: 30, to: 40,
    title: { 'pt-BR': 'Preparando para nascer', 'pt-PT': 'A preparar-se para nascer', en: 'Getting ready for birth' },
    text: {
      'pt-BR': 'Ganha peso rápido, os pulmões amadurecem e, em geral, vira de cabeça para baixo até ~36 semanas.',
      'pt-PT': 'Ganha peso depressa, os pulmões amadurecem e, em geral, vira de cabeça para baixo até às ~36 semanas.',
      en: 'Gains weight fast, the lungs mature and the baby usually turns head-down by ~36 weeks.',
    },
  },
]

export function stageInfoAt(week: number): StageInfo {
  let s = STAGE_INFO[0]
  for (const st of STAGE_INFO) if (st.from <= Math.max(1, week)) s = st
  return s
}
