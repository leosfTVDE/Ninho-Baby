// Core domain model. Everything is local-first (IndexedDB) and carries
// `updatedAt` + soft-delete `deletedAt` so a future cloud sync can merge rows.

export type Locale = 'pt-BR' | 'pt-PT' | 'en'
export type Currency = 'BRL' | 'EUR' | 'USD' | 'GBP'
export type Hemisphere = 'south' | 'north'
/** Base climate of where the family lives. Season is derived from date + hemisphere. */
export type ClimateZone = 'tropical' | 'temperate' | 'cold'
/** Thermal feel for a given period, derived from climate zone + season. */
export type Thermal = 'hot' | 'mild' | 'cold'

/** Canonical size codes. Labels are localized (BR uses RN/P/M/G/GG). */
export type SizeCode = 'nb' | '0-3' | '3-6' | '6-9' | '9-12' | '12-18' | '18-24'

export type Phase = 'maternity' | 'newborn' | 'first_months'
export type Priority = 'essential' | 'recommended' | 'optional'
/** Lean = minimalist list, complete = more spare pieces. */
export type EnxovalStyle = 'lean' | 'standard' | 'complete'

export type CategoryGroup =
  | 'clothing'
  | 'sleep'
  | 'bath_hygiene'
  | 'feeding'
  | 'outings'
  | 'room'
  | 'maternity_bag'

export interface Baby {
  id: string
  name: string
  /** ISO date. Due date before birth, birth date after. */
  dueDate: string
  birthDate?: string
  sex?: 'girl' | 'boy' | 'unknown'
  createdAt: number
  updatedAt: number
  deletedAt?: number
}

export type OnbStep = 'result' | 'account' | 'bonus' | 'plans'
export type Worry = 'waste' | 'size' | 'gifts' | 'track'

export interface Settings {
  id: 'settings'
  locale: Locale
  currency: Currency
  hemisphere: Hemisphere
  climate: ClimateZone
  country?: string
  theme: 'system' | 'light' | 'dark'
  activeBabyId?: string
  /** Days between laundry cycles — drives the "low stock" alert. */
  laundryEveryDays: number
  /** Global quantity knob for the suggested enxoval (undefined = standard). */
  enxovalStyle?: EnxovalStyle
  plan: PlanId
  onboarded: boolean
  /** "Como funciona" tour already shown. */
  seenTour?: boolean
  /** First-steps checklist on Home. */
  enxovalVisited?: boolean
  firstStepsDismissed?: boolean
  /** Show the "your enxoval is ready" screen once, right after onboarding. */
  welcomeSummary?: boolean
  /** Where a new family is in the first-run flow (result → account → gift-link bonus → plans). */
  onbStep?: OnbStep
  /** Worries picked in the first onboarding question (mirrored on the result screen). */
  worries?: Worry[]
  /** The gift link was actually sent/shared (not just published). */
  giftShared?: boolean
  /** Invite code typed on the first screen (and whether the server confirmed it), reused on the signup form. */
  inviteCode?: string
  inviteOk?: boolean
  /** The parent's last corrections to the photo reader ("category:size" codes), sent with the next photos. */
  aiLessons?: { ai: string[]; final: string[] }[]
  /** First-visit tips already closed (one per tab). */
  tipsSeen?: string[]
  /** Baby shower date (yyyy-mm-dd), shown on the timeline. */
  showerDate?: string
  /** Owner secret for the published gift list (kept on device). */
  giftListSlug?: string
  giftListToken?: string
  /** "Família que acompanha" (WhatsApp card + family links). */
  family?: import('./family').FamilyPrefs
  photoScansThisMonth: number
  photoScansMonth: string // YYYY-MM
}

/**
 * A line of the enxoval checklist: "6 bodies size RN".
 * Owned quantity = manualOwned + garments in the wardrobe with same category/size.
 */
export interface EnxovalItem {
  id: string
  babyId: string
  categoryId: string
  /** Custom label when the user renames or adds a free item. */
  label?: string
  size?: SizeCode
  phase: Phase
  priority: Priority
  targetQty: number
  /** Latest quantity suggested by the app (kept even when the family overrides). */
  suggestedQty?: number
  /** True when the family chose targetQty themselves — recalculation never touches it. */
  userSetQty?: boolean
  /** Hidden from the checklist (suggested items are hidden, never deleted). */
  hidden?: boolean
  manualOwned: number
  /** Show on the public gift list. */
  giftable: boolean
  /** Optional store link (affiliate-ready, see lib/affiliate.ts). */
  url?: string
  priceEstimate?: number
  notes?: string
  source: 'suggested' | 'custom'
  createdAt: number
  updatedAt: number
  deletedAt?: number
}

export type GarmentCondition = 'new' | 'good' | 'worn' | 'outgrown' | 'donated'

/** A physical piece in the baby's wardrobe (usually registered via photo). */
export interface Garment {
  id: string
  babyId: string
  categoryId: string
  size: SizeCode
  colorName?: string
  colorHex?: string
  pattern?: string
  brand?: string
  qty: number
  condition: GarmentCondition
  /** Small JPEG thumbnail (data stays on device). */
  photo?: Blob
  useCount: number
  lastUsedAt?: number
  inLaundry: number
  aiConfidence?: number
  createdAt: number
  updatedAt: number
  deletedAt?: number
}

export interface WearLog {
  id?: number
  garmentId: string
  babyId: string
  at: number
}

export type PlanId = 'free' | 'pro'

/** Snapshot the owner publishes for the shareable gift list. */
export interface PublicGiftList {
  slug: string
  babyName: string
  dueDate: string
  locale: Locale
  currency: Currency
  message?: string
  items: PublicGiftItem[]
  updatedAt: number
}

export interface PublicGiftItem {
  id: string
  label: string
  size?: string
  missing: number
  /** Deadline (yyyy-mm-dd): the public list shows first what is needed sooner. */
  due?: string
  priority: Priority
  url?: string
  priceEstimate?: number
}

export interface Reservation {
  itemId: string
  name: string
  qty: number
  message?: string
  at: number
}
