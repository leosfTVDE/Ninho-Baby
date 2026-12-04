/**
 * Affiliate/partner link decoration — single place to plug partner programs
 * later (Amazon Associates, Awin, Lomadee, etc.) without touching UI code.
 * Rules are region-aware and only ever ADD tracking params to known stores.
 */
type Rule = { host: RegExp; params: Record<string, string> }

const RULES: Rule[] = [
  // Example (disabled until a partner tag exists):
  // { host: /(^|\.)amazon\.com\.br$/, params: { tag: 'ninho-20' } },
]

export function decorateLink(raw?: string): string | undefined {
  if (!raw) return raw
  try {
    const u = new URL(raw)
    for (const r of RULES) if (r.host.test(u.hostname)) for (const [k, v] of Object.entries(r.params)) u.searchParams.set(k, v)
    return u.toString()
  } catch {
    return undefined
  }
}
