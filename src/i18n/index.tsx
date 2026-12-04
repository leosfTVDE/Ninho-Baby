import { createContext, useContext, useMemo, type ReactNode } from 'react'
import ptBR, { type Dict } from './locales/pt-BR'
import ptPT from './locales/pt-PT'
import en from './locales/en'
import type { Locale } from '../domain/types'

const DICTS: Record<Locale, Dict> = { 'pt-BR': ptBR, 'pt-PT': ptPT, en }

type Path<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Path<T[K], `${P}${K}.`>
}[keyof T & string]
export type TKey = Path<Dict>

function lookup(d: Dict, key: string): string {
  return key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], d) as string ?? key
}

export function translate(locale: Locale, key: TKey, vars?: Record<string, string | number>) {
  let s = lookup(DICTS[locale], key) ?? lookup(ptBR, key)
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

const Ctx = createContext<{ locale: Locale; t: (k: TKey, v?: Record<string, string | number>) => string }>({
  locale: 'pt-BR',
  t: (k, v) => translate('pt-BR', k, v),
})

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => ({ locale, t: (k: TKey, v?: Record<string, string | number>) => translate(locale, k, v) }), [locale])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useI18n = () => useContext(Ctx)
