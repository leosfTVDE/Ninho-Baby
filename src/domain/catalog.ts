import type { CategoryGroup, Locale, Phase, Priority, SizeCode, Thermal } from './types'

type L10n = Record<Locale, string>
type QtyByThermal = Record<Thermal, number>

export interface Category {
  id: string
  group: CategoryGroup
  phase: Phase
  priority: Priority
  icon: string
  name: L10n
  /** Clothing-like items bought per size. */
  sized?: boolean
  /** Sized: quantity per size for the first sizes (nb, 0-3, 3-6). */
  perSize?: Partial<Record<SizeCode, QtyByThermal>>
  /** Unsized: quantity by thermal feel of the birth season. */
  qty?: QtyByThermal
  /** Pieces consumed per day — drives stock coverage alerts. */
  dailyUse?: number
  /** Can be identified from a photo of a garment. */
  recognizable?: boolean
  /** Unit label for counting (e.g. diaper packs). */
  unit?: L10n
}

const T = (hot: number, mild: number, cold: number): QtyByThermal => ({ hot, mild, cold })
const all = (n: number) => T(n, n, n)

/**
 * Baseline catalog distilled from common enxoval lists used in BR/PT/US
 * (hospital lists, pediatric society guidance, popular checklists),
 * intentionally lean: it is better to buy the next size later than to over-buy.
 */
export const CATALOG: Category[] = [
  // ——— Clothing (photo-recognizable) ———
  { id: 'body_short', group: 'clothing', phase: 'newborn', priority: 'essential', icon: '👕', sized: true, recognizable: true, dailyUse: 2,
    name: { 'pt-BR': 'Body manga curta', 'pt-PT': 'Body manga curta', en: 'Short-sleeve bodysuit' },
    perSize: { nb: T(6, 4, 2), '0-3': T(8, 6, 3), '3-6': T(8, 6, 3) } },
  { id: 'body_long', group: 'clothing', phase: 'newborn', priority: 'essential', icon: '👚', sized: true, recognizable: true, dailyUse: 2,
    name: { 'pt-BR': 'Body manga longa', 'pt-PT': 'Body manga comprida', en: 'Long-sleeve bodysuit' },
    perSize: { nb: T(2, 4, 6), '0-3': T(3, 6, 8), '3-6': T(3, 6, 8) } },
  { id: 'romper', group: 'clothing', phase: 'newborn', priority: 'essential', icon: '🧸', sized: true, recognizable: true, dailyUse: 1.5,
    name: { 'pt-BR': 'Macacão', 'pt-PT': 'Babygrow', en: 'Footed sleeper / romper' },
    perSize: { nb: T(2, 4, 5), '0-3': T(3, 5, 6), '3-6': T(3, 5, 6) } },
  { id: 'pants', group: 'clothing', phase: 'newborn', priority: 'essential', icon: '👖', sized: true, recognizable: true, dailyUse: 1.5,
    name: { 'pt-BR': 'Mijão / calça', 'pt-PT': 'Calça com pé', en: 'Pants / leggings' },
    perSize: { nb: T(2, 4, 5), '0-3': T(3, 5, 6), '3-6': T(3, 5, 6) } },
  { id: 'shorts', group: 'clothing', phase: 'first_months', priority: 'optional', icon: '🩳', sized: true, recognizable: true, dailyUse: 1,
    name: { 'pt-BR': 'Shorts / bermuda', 'pt-PT': 'Calções', en: 'Shorts' },
    perSize: { '0-3': T(2, 0, 0), '3-6': T(3, 1, 0) } },
  { id: 'socks', group: 'clothing', phase: 'newborn', priority: 'essential', icon: '🧦', sized: true, recognizable: true, dailyUse: 2,
    name: { 'pt-BR': 'Meias (pares)', 'pt-PT': 'Meias (pares)', en: 'Socks (pairs)' },
    perSize: { nb: T(4, 6, 8), '0-3': T(4, 6, 8), '3-6': T(4, 5, 6) } },
  { id: 'underwear', group: 'clothing', phase: 'first_months', priority: 'optional', icon: '🩲', sized: true, recognizable: true,
    name: { 'pt-BR': 'Cuequinha / calcinha', 'pt-PT': 'Cuecas / cuequinhas', en: 'Diaper covers / underwear' },
    perSize: { '3-6': T(2, 2, 1) } },
  { id: 'hat', group: 'clothing', phase: 'newborn', priority: 'recommended', icon: '🧢', sized: true, recognizable: true,
    name: { 'pt-BR': 'Touca / gorro', 'pt-PT': 'Gorro', en: 'Hat / beanie' },
    perSize: { nb: T(1, 2, 3), '0-3': T(1, 1, 2) } },
  { id: 'mittens', group: 'clothing', phase: 'newborn', priority: 'recommended', icon: '🧤', sized: true, recognizable: true,
    name: { 'pt-BR': 'Luvinhas (pares)', 'pt-PT': 'Luvas (pares)', en: 'Mittens (pairs)' },
    perSize: { nb: T(1, 2, 3) } },
  { id: 'cardigan', group: 'clothing', phase: 'newborn', priority: 'essential', icon: '🧥', sized: true, recognizable: true,
    name: { 'pt-BR': 'Casaquinho', 'pt-PT': 'Casaco de malha', en: 'Cardigan / jacket' },
    perSize: { nb: T(1, 2, 3), '0-3': T(1, 2, 3), '3-6': T(1, 2, 2) } },
  { id: 'outfit_set', group: 'clothing', phase: 'first_months', priority: 'optional', icon: '👗', sized: true, recognizable: true, dailyUse: 0.5,
    name: { 'pt-BR': 'Conjuntinho / vestido', 'pt-PT': 'Conjunto / vestido', en: 'Outfit set / dress' },
    perSize: { '0-3': T(2, 2, 1), '3-6': T(2, 2, 2) } },
  { id: 'bib', group: 'clothing', phase: 'first_months', priority: 'recommended', icon: '🍼', recognizable: true, dailyUse: 3,
    name: { 'pt-BR': 'Babador', 'pt-PT': 'Babete', en: 'Bib' }, qty: all(6) },
  { id: 'burp_cloth', group: 'clothing', phase: 'newborn', priority: 'essential', icon: '🧻', recognizable: true, dailyUse: 4,
    name: { 'pt-BR': 'Fralda de pano / boquinha', 'pt-PT': 'Fralda de pano', en: 'Muslin / burp cloth' }, qty: all(12) },

  // ——— Sleep ———
  { id: 'crib', group: 'sleep', phase: 'newborn', priority: 'essential', icon: '🛏️',
    name: { 'pt-BR': 'Berço', 'pt-PT': 'Berço / cama de grades', en: 'Crib / bassinet' }, qty: all(1) },
  { id: 'mattress', group: 'sleep', phase: 'newborn', priority: 'essential', icon: '🟫',
    name: { 'pt-BR': 'Colchão firme do berço', 'pt-PT': 'Colchão firme', en: 'Firm crib mattress' }, qty: all(1) },
  { id: 'crib_sheet', group: 'sleep', phase: 'newborn', priority: 'essential', icon: '🛌',
    name: { 'pt-BR': 'Lençol com elástico', 'pt-PT': 'Lençol ajustável', en: 'Fitted crib sheet' }, qty: all(3) },
  { id: 'blanket', group: 'sleep', phase: 'newborn', priority: 'essential', icon: '🧣', recognizable: true,
    name: { 'pt-BR': 'Manta', 'pt-PT': 'Manta', en: 'Receiving blanket' }, qty: T(1, 2, 3) },
  { id: 'swaddle', group: 'sleep', phase: 'newborn', priority: 'recommended', icon: '🌯', recognizable: true,
    name: { 'pt-BR': 'Cueiro / swaddle', 'pt-PT': 'Swaddle', en: 'Swaddle' }, qty: all(3) },
  { id: 'sleep_sack', group: 'sleep', phase: 'first_months', priority: 'optional', icon: '💤', recognizable: true,
    name: { 'pt-BR': 'Saco de dormir', 'pt-PT': 'Saco de dormir', en: 'Sleep sack' }, qty: T(0, 1, 2) },
  { id: 'mosquito_net', group: 'sleep', phase: 'newborn', priority: 'recommended', icon: '🦟',
    name: { 'pt-BR': 'Mosquiteiro', 'pt-PT': 'Mosquiteiro', en: 'Mosquito net' }, qty: T(1, 0, 0) },

  // ——— Bath & hygiene ———
  { id: 'diapers', group: 'bath_hygiene', phase: 'newborn', priority: 'essential', icon: '🧷', sized: true,
    unit: { 'pt-BR': 'pacotes', 'pt-PT': 'pacotes', en: 'packs' },
    name: { 'pt-BR': 'Fraldas descartáveis', 'pt-PT': 'Fraldas descartáveis', en: 'Disposable diapers' },
    perSize: { nb: all(3), '0-3': all(6), '3-6': all(8) } },
  { id: 'wipes', group: 'bath_hygiene', phase: 'newborn', priority: 'essential', icon: '🧽',
    name: { 'pt-BR': 'Lenços umedecidos', 'pt-PT': 'Toalhitas', en: 'Baby wipes' }, qty: all(8),
    unit: { 'pt-BR': 'pacotes', 'pt-PT': 'pacotes', en: 'packs' } },
  { id: 'diaper_cream', group: 'bath_hygiene', phase: 'newborn', priority: 'essential', icon: '🧴',
    name: { 'pt-BR': 'Pomada para assaduras', 'pt-PT': 'Creme muda-fraldas', en: 'Diaper rash cream' }, qty: all(2) },
  { id: 'bathtub', group: 'bath_hygiene', phase: 'newborn', priority: 'essential', icon: '🛁',
    name: { 'pt-BR': 'Banheira', 'pt-PT': 'Banheira', en: 'Baby bathtub' }, qty: all(1) },
  { id: 'hooded_towel', group: 'bath_hygiene', phase: 'newborn', priority: 'essential', icon: '🧖', recognizable: true,
    name: { 'pt-BR': 'Toalha com capuz', 'pt-PT': 'Toalha com capuz', en: 'Hooded towel' }, qty: all(3) },
  { id: 'baby_soap', group: 'bath_hygiene', phase: 'newborn', priority: 'essential', icon: '🫧',
    name: { 'pt-BR': 'Sabonete líquido neutro', 'pt-PT': 'Gel de banho neutro', en: 'Gentle baby wash' }, qty: all(1) },
  { id: 'thermometer', group: 'bath_hygiene', phase: 'newborn', priority: 'essential', icon: '🌡️',
    name: { 'pt-BR': 'Termômetro digital', 'pt-PT': 'Termómetro digital', en: 'Digital thermometer' }, qty: all(1) },
  { id: 'nail_clipper', group: 'bath_hygiene', phase: 'newborn', priority: 'recommended', icon: '✂️',
    name: { 'pt-BR': 'Tesourinha / lixa de unha', 'pt-PT': 'Tesoura / lima de unhas', en: 'Nail clipper / file' }, qty: all(1) },
  { id: 'nasal_aspirator', group: 'bath_hygiene', phase: 'newborn', priority: 'recommended', icon: '👃',
    name: { 'pt-BR': 'Aspirador nasal + soro', 'pt-PT': 'Aspirador nasal + soro', en: 'Nasal aspirator + saline' }, qty: all(1) },

  // ——— Feeding ———
  { id: 'nursing_pillow', group: 'feeding', phase: 'newborn', priority: 'recommended', icon: '🌙',
    name: { 'pt-BR': 'Almofada de amamentação', 'pt-PT': 'Almofada de amamentação', en: 'Nursing pillow' }, qty: all(1) },
  { id: 'bottles', group: 'feeding', phase: 'first_months', priority: 'optional', icon: '🍼',
    name: { 'pt-BR': 'Mamadeiras', 'pt-PT': 'Biberões', en: 'Bottles' }, qty: all(2) },
  { id: 'breast_pump', group: 'feeding', phase: 'first_months', priority: 'optional', icon: '🥛',
    name: { 'pt-BR': 'Bomba tira-leite', 'pt-PT': 'Bomba de extração', en: 'Breast pump' }, qty: all(1) },

  // ——— Outings ———
  { id: 'car_seat', group: 'outings', phase: 'maternity', priority: 'essential', icon: '🚗',
    name: { 'pt-BR': 'Bebê conforto (cadeirinha)', 'pt-PT': 'Ovo / cadeira auto grupo 0+', en: 'Infant car seat' }, qty: all(1) },
  { id: 'stroller', group: 'outings', phase: 'newborn', priority: 'recommended', icon: '🛒',
    name: { 'pt-BR': 'Carrinho', 'pt-PT': 'Carrinho de passeio', en: 'Stroller' }, qty: all(1) },
  { id: 'diaper_bag', group: 'outings', phase: 'maternity', priority: 'essential', icon: '👜',
    name: { 'pt-BR': 'Bolsa maternidade', 'pt-PT': 'Saco de maternidade', en: 'Diaper bag' }, qty: all(1) },
  { id: 'carrier', group: 'outings', phase: 'first_months', priority: 'optional', icon: '🦘',
    name: { 'pt-BR': 'Sling / canguru', 'pt-PT': 'Pano / marsúpio', en: 'Baby carrier / sling' }, qty: all(1) },

  // ——— Room ———
  { id: 'changing_pad', group: 'room', phase: 'newborn', priority: 'recommended', icon: '🧺',
    name: { 'pt-BR': 'Trocador', 'pt-PT': 'Muda-fraldas', en: 'Changing pad' }, qty: all(1) },
  { id: 'night_light', group: 'room', phase: 'newborn', priority: 'optional', icon: '💡',
    name: { 'pt-BR': 'Luz noturna', 'pt-PT': 'Luz de presença', en: 'Night light' }, qty: all(1) },
  { id: 'baby_monitor', group: 'room', phase: 'first_months', priority: 'optional', icon: '📡',
    name: { 'pt-BR': 'Babá eletrônica', 'pt-PT': 'Intercomunicador', en: 'Baby monitor' }, qty: all(1) },

  // ——— Maternity bag ———
  { id: 'mat_baby_outfits', group: 'maternity_bag', phase: 'maternity', priority: 'essential', icon: '🎒',
    name: { 'pt-BR': 'Trocas completas do bebê (mala)', 'pt-PT': 'Mudas completas do bebé (mala)', en: 'Baby outfits for hospital bag' },
    qty: all(6) },
  { id: 'mat_going_home', group: 'maternity_bag', phase: 'maternity', priority: 'recommended', icon: '🎀',
    name: { 'pt-BR': 'Saída de maternidade', 'pt-PT': 'Roupa de saída da maternidade', en: 'Going-home outfit' }, qty: all(1) },
  { id: 'mat_mom_gowns', group: 'maternity_bag', phase: 'maternity', priority: 'essential', icon: '👘',
    name: { 'pt-BR': 'Camisolas abertas na frente (mãe)', 'pt-PT': 'Camisas de noite abertas (mãe)', en: 'Front-opening nightgowns (mom)' }, qty: all(3) },
  { id: 'mat_nursing_bra', group: 'maternity_bag', phase: 'maternity', priority: 'essential', icon: '🤱',
    name: { 'pt-BR': 'Sutiã de amamentação', 'pt-PT': 'Soutien de amamentação', en: 'Nursing bra' }, qty: all(3) },
  { id: 'mat_pads', group: 'maternity_bag', phase: 'maternity', priority: 'essential', icon: '🩹',
    name: { 'pt-BR': 'Absorvente pós-parto', 'pt-PT': 'Pensos pós-parto', en: 'Postpartum pads' }, qty: all(2),
    unit: { 'pt-BR': 'pacotes', 'pt-PT': 'pacotes', en: 'packs' } },
  { id: 'mat_docs', group: 'maternity_bag', phase: 'maternity', priority: 'essential', icon: '📄',
    name: { 'pt-BR': 'Documentos + cartão pré-natal', 'pt-PT': 'Documentos + boletim de grávida', en: 'IDs + prenatal records' }, qty: all(1) },
]

export const CATEGORY_BY_ID = Object.fromEntries(CATALOG.map((c) => [c.id, c])) as Record<string, Category>
export const RECOGNIZABLE_IDS = CATALOG.filter((c) => c.recognizable).map((c) => c.id)

export const GROUP_ORDER: CategoryGroup[] = ['maternity_bag', 'clothing', 'sleep', 'bath_hygiene', 'feeding', 'outings', 'room']

export function categoryName(id: string, locale: Locale, fallback?: string) {
  return CATEGORY_BY_ID[id]?.name[locale] ?? fallback ?? id
}
