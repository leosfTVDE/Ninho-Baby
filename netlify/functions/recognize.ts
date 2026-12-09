import Anthropic from '@anthropic-ai/sdk'
import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { identityUser } from '../lib/auth'

// Keep in sync with src/domain/catalog.ts (recognizable: true)
const CATEGORIES = [
  'body_short', 'body_long', 'romper', 'pants', 'shorts', 'socks', 'underwear', 'hat', 'mittens',
  'cardigan', 'outfit_set', 'bib', 'burp_cloth', 'blanket', 'swaddle', 'sleep_sack', 'hooded_towel', 'other',
] as const
const SIZES = ['nb', '0-3', '3-6', '6-9', '9-12', '12-18', '18-24'] as const

const ITEM = {
  type: 'object',
  additionalProperties: false,
  required: ['categoryId', 'size', 'sizeTagText', 'colorName', 'colorHex', 'pattern', 'brand', 'confidence'],
  properties: {
    categoryId: { type: 'string', enum: [...CATEGORIES] },
    size: { anyOf: [{ type: 'string', enum: [...SIZES] }, { type: 'null' }] },
    sizeTagText: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    colorName: { type: 'string' },
    colorHex: { type: 'string' },
    pattern: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    brand: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    confidence: { type: 'number' },
  },
}
const SCHEMA = { type: 'object', additionalProperties: false, required: ['items'], properties: { items: { type: 'array', items: ITEM } } }
const MAX_ITEMS = 4

const SYSTEM = `You identify the baby/infant clothing or textile items in one photo for a wardrobe app.
Return one entry in "items" per separate garment visible (most photos have 1; at most 4). Two separate garments laid
out together (e.g. a top and shorts, a bodysuit and pants) are TWO items, each with its own category, even if sold as a set.
Category guide (BR / PT / EN names):
- body_short: bodysuit/onesie with short sleeves (body manga curta)
- body_long: bodysuit/onesie with long sleeves (body manga longa)
- romper: one-piece covering legs, often footed (macacão, babygrow, sleeper)
- pants: leggings/pants, often footed (mijão, calça, culote)
- shorts, socks, underwear (cuequinha/calcinha/diaper cover), hat (touca/gorro), mittens (luvinhas)
- cardigan: knit/jacket/sweater (casaquinho)
- outfit_set: a dress, or a single garment that is a sewn-together set (conjuntinho de peça única, vestido). Never use it for two separate pieces.
- bib (babador), burp_cloth (fralda de pano/muslin), blanket (manta), swaddle (cueiro), sleep_sack, hooded_towel
- other: anything else
Size: map a visible size tag to canonical codes: RN/NB/0-1M→nb, P/0-3M→0-3, M/3-6M→3-6, G/6-9M→6-9, GG/9-12M→9-12, 1/12-18M→12-18, 2/18-24M→18-24.
If no tag is readable, estimate from proportions only when obvious, otherwise null. Put any literal tag text in sizeTagText.
colorName: one of white, cream, grey, black, pink, red, orange, yellow, green, mint, blue, lightblue, navy, purple, lilac, brown, beige, multicolor.
colorHex: the dominant garment color (not the background) as #rrggbb. pattern: short English word (solid, striped, dots, print, animals...) or null.
confidence: 0..1 for the category. Shared size tags apply to every piece of the same set.
Ignore background objects that are not baby textiles (bedsheets, cosmetics, packaging).`

const MAX_B64 = 2_000_000 // ~1.5 MB jpeg; client sends ~100 KB
/** Each photo costs real money: only signed-in users, at most this many per day. */
const DAILY_LIMIT = Number(process.env.NINHO_RECOGNIZE_DAILY || 40)

export default async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const user = await identityUser(req)
  if (!user) return Response.json({ error: 'login_required' }, { status: 401 })
  const usage = getStore({ name: 'usage', consistency: 'strong' })
  const dayKey = `recognize/${user.id}/${new Date().toISOString().slice(0, 10)}`
  const used = Number((await usage.get(dayKey, { type: 'text' })) ?? 0)
  if (used >= DAILY_LIMIT) return Response.json({ error: 'daily_limit' }, { status: 429 })
  await usage.set(dayKey, String(used + 1))
  let body: { image?: string; hints?: unknown }
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'invalid_json' }, { status: 400 })
  }
  const image = body.image?.replace(/^data:image\/\w+;base64,/, '')
  if (!image || image.length > MAX_B64) return Response.json({ error: 'invalid_image' }, { status: 400 })

  const client = new Anthropic() // usa ANTHROPIC_API_KEY do projeto (ou o AI Gateway da Netlify)
  const primary = process.env.NINHO_VISION_MODEL || 'claude-haiku-5-5'
  const fallback = process.env.NINHO_VISION_FALLBACK_MODEL || 'claude-sonnet-5-5'
  const minConfidence = Number(process.env.NINHO_MIN_CONFIDENCE || 0.6)

  try {
    const lessons = hintText(body.hints)
    let r = await classify(client, primary, image, lessons)
    // Haiku é ~20x mais barato; só pagamos o Sonnet nas fotos difíceis.
    if (fallback && fallback !== primary && (r.refused || (r.out?.confidence ?? 0) < minConfidence)) {
      const second = await classify(client, fallback, image, lessons)
      if (!second.refused && (r.refused || (second.out?.confidence ?? 0) >= (r.out?.confidence ?? 0))) r = { ...second, usage: [...r.usage, ...second.usage] }
      else r = { ...r, usage: [...r.usage, ...second.usage] }
    }
    // Custo real por foto: Netlify → Logs → Functions → recognize
    console.log(JSON.stringify({ evt: 'recognize_usage', calls: r.usage, confidence: r.out?.confidence, items: r.out?.items.length, lessons: lessons ? 1 : 0 }))
    if (r.refused || !r.out?.items.length) return Response.json({ error: 'refused' }, { status: 422 })
    const items = r.out.items.slice(0, MAX_ITEMS).map((it) => ({ ...it, categoryId: it.categoryId === 'other' ? 'body_short' : it.categoryId, rawCategory: it.categoryId }))
    // Top-level fields = first item, so older app versions still in people's caches keep working.
    return Response.json({ ...items[0], items, usage: r.usage })
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return Response.json({ error: 'rate_limited' }, { status: 429 })
    if (e instanceof Anthropic.APIError) return Response.json({ error: 'upstream', status: e.status }, { status: 502 })
    console.error('recognize failed', e)
    return Response.json({ error: 'ai_unavailable' }, { status: 503 })
  }
}

type Usage = { model: string; input: number; output: number }
type Item = { categoryId: string; confidence: number } & Record<string, unknown>
type Classified = { out?: { items: Item[]; confidence: number }; refused: boolean; usage: Usage[] }

/** "cat:size" tokens only (both from fixed lists), so nothing the client sends reaches the prompt as free text. */
function token(x: unknown) {
  if (typeof x !== 'string') return null
  const [c, sz] = x.split(':')
  if (!(CATEGORIES as readonly string[]).includes(c)) return null
  return sz && (SIZES as readonly string[]).includes(sz) ? `${c} (size ${sz})` : c
}
/** The user's own recent corrections, as short lessons for this photo. */
function hintText(hints: unknown) {
  if (!Array.isArray(hints)) return ''
  const lines = hints.slice(0, 8).flatMap((h) => {
    const ai = Array.isArray(h?.ai) ? h.ai.slice(0, MAX_ITEMS).map(token).filter(Boolean) : []
    const fin = Array.isArray(h?.final) ? h.final.slice(0, MAX_ITEMS).map(token).filter(Boolean) : []
    return ai.length && fin.length ? [`- you said [${ai.join(', ')}]; it was [${fin.join(', ')}]`] : []
  })
  return lines.length ? `This parent corrected earlier photos like this:\n${lines.join('\n')}\nLearn from these when the new photo is similar.` : ''
}

async function classify(client: Anthropic, model: string, image: string, lessons: string): Promise<Classified> {
  const res = await client.messages.create({
    model,
    max_tokens: 4000,
    system: SYSTEM,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
          { type: 'text', text: lessons ? `${lessons}\n\nIdentify the items in this photo.` : 'Identify the items in this photo.' },
        ],
      },
    ],
  })
  const usage = [{ model: res.model, input: res.usage.input_tokens, output: res.usage.output_tokens }]
  if (res.stop_reason === 'refusal') return { refused: true, usage }
  const text = res.content.find((b) => b.type === 'text')
  if (!text || text.type !== 'text') return { refused: true, usage }
  const parsed = JSON.parse(text.text) as { items: Item[] }
  const items = (parsed.items ?? []).filter((x) => x && typeof x.categoryId === 'string')
  // Fallback logic compares one number: the weakest piece decides whether the photo needs the bigger model.
  return { out: { items, confidence: items.length ? Math.min(...items.map((x) => x.confidence ?? 0)) : 0 }, refused: false, usage }
}

export const config: Config = { path: '/api/recognize', rateLimit: { windowLimit: 15, windowSize: 60, aggregateBy: ['ip', 'domain'] } }
