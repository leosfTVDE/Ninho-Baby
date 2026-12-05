import { refreshSession } from '@netlify/identity'

/** Authorization header with the signed-in user's token (refreshed if close to expiry). */
export async function authHeaders(): Promise<Record<string, string>> {
  await refreshSession().catch(() => null)
  const jwt = /(?:^|;\s*)nf_jwt=([^;]+)/.exec(document.cookie)?.[1]
  return jwt ? { authorization: `Bearer ${jwt}` } : {}
}
