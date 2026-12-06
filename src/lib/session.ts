import { refreshSession } from '@netlify/identity'
import { keepSession } from './auth'

/** Authorization header with the signed-in user's token (refreshed if close to expiry). */
export async function authHeaders(): Promise<Record<string, string>> {
  await refreshSession().catch(() => null)
  keepSession()
  const jwt = /(?:^|;\s*)nf_jwt=([^;]+)/.exec(document.cookie)?.[1]
  return jwt ? { authorization: `Bearer ${jwt}` } : {}
}
