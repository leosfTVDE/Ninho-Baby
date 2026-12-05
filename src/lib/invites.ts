import { refreshSession } from '@netlify/identity'

export interface Invite { code: string; createdAt: string; usedBy?: string; usedAt?: string }

/** Lets the signup form reject a wrong code before creating the account. Offline/unknown errors pass (the server checks again). */
export async function checkInviteCode(code: string) {
  if (!code) return false
  try {
    const r = await fetch('/api/invites/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) })
    if (!r.ok) return true
    return !!(await r.json()).ok
  } catch { return true }
}

/** Owner-only list (null when this account isn't an owner). */
export async function fetchInvites(more = false): Promise<Invite[] | null> {
  try {
    await refreshSession().catch(() => null)
    const jwt = /(?:^|;\s*)nf_jwt=([^;]+)/.exec(document.cookie)?.[1]
    const r = await fetch(more ? '/api/invites/more' : '/api/invites', { method: more ? 'POST' : 'GET', credentials: 'same-origin', headers: jwt ? { authorization: `Bearer ${jwt}` } : {} })
    return r.ok ? await r.json() : null
  } catch { return null }
}
