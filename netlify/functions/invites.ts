import type { Config } from '@netlify/functions'
import { getUser } from '@netlify/identity'
import { checkInvite, createInvites, FOUNDERS_BEFORE, listInvites } from '../lib/invites'

/**
 *  POST /api/invites/check  { code }  → { ok }      (public: lets the signup form say "invalid code" early)
 *  GET  /api/invites                   → [Invite]   (owners only; creates the first 10 codes)
 *  POST /api/invites/more              → [Invite]   (owners only; +5 codes)
 */
const noStore = { 'cache-control': 'no-store' }

async function isOwner() {
  const u = await getUser()
  if (!u) return false
  if (u.roles?.includes('admin')) return true
  return !!u.createdAt && u.createdAt < FOUNDERS_BEFORE
}

export default async (req: Request) => {
  const action = new URL(req.url).pathname.split('/')[3] ?? ''
  if (action === 'check' && req.method === 'POST') {
    const { code } = (await req.json().catch(() => ({}))) as { code?: string }
    return Response.json({ ok: await checkInvite(code ?? '') }, { headers: noStore })
  }
  if (!(await isOwner())) return new Response('Forbidden', { status: 403, headers: noStore })
  if (action === 'more' && req.method === 'POST') await createInvites(5)
  else if (action || req.method !== 'GET') return new Response('Not found', { status: 404 })
  let list = await listInvites()
  if (!list.length) { await createInvites(10); list = await listInvites() }
  return Response.json(list, { headers: noStore })
}

export const config: Config = { path: ['/api/invites', '/api/invites/:action'] }
