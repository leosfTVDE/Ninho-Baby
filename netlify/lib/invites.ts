import { getStore } from '@netlify/blobs'

/** Tester invite codes. Kept only in Blobs (never in the repo). */
export const inviteStore = () => getStore({ name: 'invites', consistency: 'strong' })

export interface Invite { code: string; createdAt: string; usedBy?: string; usedAt?: string }

/** Accounts created before invites existed are the owners (can see the codes). */
export const FOUNDERS_BEFORE = '2026-12-05T17:40:00Z'

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O/1/I
export const normCode = (c: unknown) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')

function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(5))
  return 'NINHO' + Array.from(b, (x) => ALPHA[x % ALPHA.length]).join('')
}

export async function listInvites(): Promise<Invite[]> {
  const s = inviteStore()
  const { blobs } = await s.list({ prefix: 'code/' })
  const all = await Promise.all(blobs.map((b) => s.get(b.key, { type: 'json' }) as Promise<Invite | null>))
  return all.filter((x): x is Invite => !!x).sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.code.localeCompare(b.code))
}

export async function createInvites(n: number) {
  const s = inviteStore()
  const now = new Date().toISOString()
  for (let i = 0; i < n; i++) {
    const code = newCode()
    await s.setJSON(`code/${code}`, { code, createdAt: now } satisfies Invite)
  }
}

/** Is the code usable by this e-mail (free, or already taken by the same e-mail)? */
export async function checkInvite(code: string, email?: string) {
  const c = normCode(code)
  if (!c) return false
  const inv = (await inviteStore().get(`code/${c}`, { type: 'json' })) as Invite | null
  if (!inv) return false
  return !inv.usedBy || (!!email && inv.usedBy === email.toLowerCase())
}

/** Marks the code as used by this e-mail. Returns false if it can't be used. */
export async function claimInvite(code: string, email: string) {
  const c = normCode(code)
  if (!(await checkInvite(c, email))) return false
  const s = inviteStore()
  const inv = (await s.get(`code/${c}`, { type: 'json' })) as Invite
  if (!inv.usedBy) await s.setJSON(`code/${c}`, { ...inv, usedBy: email.toLowerCase(), usedAt: new Date().toISOString() })
  return true
}

export async function emailHasInvite(email: string) {
  const e = email.toLowerCase()
  return (await listInvites()).some((i) => i.usedBy === e)
}
