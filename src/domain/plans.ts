import type { PlanId } from './types'

/**
 * Entitlements are data, not scattered `if (pro)` checks.
 * Today enforced on device; when accounts/billing land, the server returns the
 * same shape (see docs/ARCHITECTURE.md → Monetização).
 */
export interface Entitlements {
  maxBabies: number
  maxGarments: number
  maxCustomItems: number
  aiScansPerMonth: number
  stockAlerts: 'basic' | 'full'
  exportData: boolean
  giftListThemes: boolean
}

export const PLANS: Record<PlanId, Entitlements> = {
  free: { maxBabies: 1, maxGarments: 60, maxCustomItems: 15, aiScansPerMonth: 15, stockAlerts: 'basic', exportData: false, giftListThemes: false },
  pro: { maxBabies: 5, maxGarments: Infinity, maxCustomItems: Infinity, aiScansPerMonth: 500, stockAlerts: 'full', exportData: true, giftListThemes: true },
}

export type Feature = keyof Entitlements

/**
 * Fase de validação: tudo liberado (inclusive IA) para todos.
 * Quando a monetização for decidida, mude para true — limites e tela de planos voltam.
 */
export const MONETIZATION_ENABLED = false

export const entitlementsFor = (plan: PlanId): Entitlements => (MONETIZATION_ENABLED ? PLANS[plan] : PLANS.pro)

/** Price points to validate later with experiments (localized display). */
export const PRICING = {
  BRL: { monthly: 12.9, yearly: 79.9 },
  EUR: { monthly: 3.99, yearly: 24.99 },
  USD: { monthly: 4.99, yearly: 29.99 },
  GBP: { monthly: 3.99, yearly: 24.99 },
} as const
