import type { PublicGiftList, Reservation } from '../domain/types'
import { authHeaders } from './session'

export interface RecognizeResult {
  categoryId: string
  size?: string | null
  colorName?: string | null
  colorHex?: string | null
  pattern?: string | null
  brand?: string | null
  confidence: number
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`${res.status} ${await res.text().catch(() => '')}`)
  return res.json() as Promise<T>
}

export async function recognizeGarment(imageBase64: string, locale: string): Promise<RecognizeResult> {
  return json(await fetch('/api/recognize', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify({ image: imageBase64, locale }),
  }))
}

export async function publishGiftList(list: PublicGiftList, token: string) {
  return json<{ ok: true }>(await fetch(`/api/lists/${list.slug}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(list),
  }))
}

export async function fetchGiftList(slug: string) {
  return json<{ list: PublicGiftList; reservations: Reservation[] }>(await fetch(`/api/lists/${slug}`))
}

export async function reserveGift(slug: string, r: Omit<Reservation, 'at'>) {
  return json<{ ok: true; reservation: Reservation }>(await fetch(`/api/lists/${slug}/reserve`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(r),
  }))
}

export interface CheckoutResult { itemId: string; requested: number; taken: number }
export async function checkoutGifts(slug: string, body: { name: string; message?: string; lines: { itemId: string; qty: number }[] }) {
  const res = await fetch(`/api/lists/${slug}/checkout`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; results?: CheckoutResult[] }
  if (!res.ok && res.status !== 409) throw new Error(`checkout_${res.status}`)
  return data.results ?? []
}

export async function fetchGiftListAsOwner(slug: string, token: string) {
  return json<{ list: PublicGiftList; reservations: Reservation[] }>(
    await fetch(`/api/lists/${slug}?owner=1`, { headers: { authorization: `Bearer ${token}` } }),
  )
}
