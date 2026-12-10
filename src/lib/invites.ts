import { authHeaders } from './session'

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

export const normalizeInvite = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')

/** For the first screen: 'unknown' when offline or the server can't answer (the code is checked again at signup). */
export async function inviteStatus(code: string): Promise<'ok' | 'bad' | 'unknown'> {
  if (!code) return 'bad'
  try {
    const r = await fetch('/api/invites/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) })
    if (r.status === 429) return 'unknown'
    if (!r.ok) return 'unknown'
    return (await r.json()).ok ? 'ok' : 'bad'
  } catch { return 'unknown' }
}

/** Owner-only list (null when this account isn't an owner). */
export async function fetchInvites(more = false): Promise<Invite[] | null> {
  try {
    const r = await fetch(more ? '/api/invites/more' : '/api/invites', { method: more ? 'POST' : 'GET', credentials: 'same-origin', headers: await authHeaders() })
    return r.ok ? await r.json() : null
  } catch { return null }
}
