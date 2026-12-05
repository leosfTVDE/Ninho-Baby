/** Who is calling? Asks Netlify Identity on this site's fixed address (never one taken from the request). */
export interface IdentityUser { id: string; email?: string; created_at?: string; app_metadata?: { roles?: string[] } }

export async function identityUser(req: Request): Promise<IdentityUser | null> {
  const base = process.env.URL || 'https://ninhobaby.app'
  const cookieJwt = /(?:^|;\s*)nf_jwt=([^;]+)/.exec(req.headers.get('cookie') ?? '')?.[1]
  const auth = req.headers.get('authorization') || (cookieJwt ? `Bearer ${cookieJwt}` : '')
  if (!/^Bearer\s+\S+$/i.test(auth)) return null
  const r = await fetch(new URL('/.netlify/identity/user', base), { headers: { authorization: auth } }).catch(() => null)
  if (!r?.ok) return null
  const u = (await r.json().catch(() => null)) as IdentityUser | null
  return u?.id ? u : null
}

/** App owners: e-mails in the INVITE_OWNERS env var (comma-separated, set on Netlify, not in git) or the Identity "admin" role. */
export function isOwnerUser(u: IdentityUser | null) {
  if (!u) return false
  if (u.app_metadata?.roles?.includes('admin')) return true
  const owners = (process.env.INVITE_OWNERS ?? '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)
  return !!u.email && owners.includes(u.email.toLowerCase())
}
