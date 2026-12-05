import type { Config } from '@netlify/functions'
import { checkInvite, createInvites, FOUNDERS_BEFORE, listInvites } from '../lib/invites'

/**
 *  POST /api/invites/check  { code }  → { ok }      (public: lets the signup form say "invalid code" early)
 *  GET  /api/invites                   → [Invite]   (owners only; creates the first 10 codes)
 *  POST /api/invites/more              → [Invite]   (owners only; +5 codes)
 */
const noStore = { 'cache-control': 'no-store' }

/** Asks Identity who owns the token (Bearer from the app, or the nf_jwt cookie). */
async function isOwner(req: Request) {
  const cookieJwt = /(?:^|;\s*)nf_jwt=([^;]+)/.exec(req.headers.get('cookie') ?? '')?.[1]
  const auth = req.headers.get('authorization') || (cookieJwt ? `Bearer ${cookieJwt}` : '')
  if (!auth) { console.log('[invites] no token'); return false }
  const r = await fetch(new URL('/.netlify/identity/user', req.url), { headers: { authorization: auth } }).catch(() => null)
  if (!r?.ok) { console.log('[invites] identity said', r?.status); return false }
  const u = (await r.json()) as { created_at?: string; app_metadata?: { roles?: string[] } }
  if (u.app_metadata?.roles?.includes('admin')) return true
  const ok = !!u.created_at && new Date(u.created_at) < new Date(FOUNDERS_BEFORE)
  if (!ok) console.log('[invites] not owner, created', u.created_at)
  return ok
}

export default async (req: Request) => {
  const action = new URL(req.url).pathname.split('/')[3] ?? ''
  if (action === 'check' && req.method === 'POST') {
    const { code } = (await req.json().catch(() => ({}))) as { code?: string }
    return Response.json({ ok: await checkInvite(code ?? '') }, { headers: noStore })
  }
  if (!(await isOwner(req))) return new Response('Forbidden', { status: 403, headers: noStore })
  if (action === 'more' && req.method === 'POST') await createInvites(5)
  else if (action || req.method !== 'GET') return new Response('Not found', { status: 404 })
  let list = await listInvites()
  if (!list.length) { await createInvites(10); list = await listInvites() }
  return Response.json(list, { headers: noStore })
}

export const config: Config = { path: ['/api/invites', '/api/invites/:action'] }
