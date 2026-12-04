import Anthropic from '@anthropic-ai/sdk'
import type { Config } from '@netlify/functions'

// Keep in sync with src/domain/catalog.ts (recognizable: true)
const CATEGORIES = [
  'body_short', 'body_long', 'romper', 'pants', 'shorts', 'socks', 'underwear', 'hat', 'mittens',
  'cardigan', 'outfit_set', 'bib', 'burp_cloth', 'blanket', 'swaddle', 'sleep_sack', 'hooded_towel', 'other',
] as const
const SIZES = ['nb', '0-3', '3-6', '6-9', '9-12', '12-18', '18-24'] as const

const SCHEMA = {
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

const SYSTEM = `You classify a single photo of a baby/infant clothing or textile item for a wardrobe app.
Category guide (BR / PT / EN names):
- body_short: bodysuit/onesie with short sleeves (body manga curta)
- body_long: bodysuit/onesie with long sleeves (body manga longa)
- romper: one-piece covering legs, often footed (macacão, babygrow, sleeper)
- pants: leggings/pants, often footed (mijão, calça, culote)
- shorts, socks, underwear (cuequinha/calcinha/diaper cover), hat (touca/gorro), mittens (luvinhas)
- cardigan: knit/jacket/sweater (casaquinho)
- outfit_set: 2-piece set or dress (conjuntinho, vestido)
- bib (babador), burp_cloth (fralda de pano/muslin), blanket (manta), swaddle (cueiro), sleep_sack, hooded_towel
- other: anything else
Size: map a visible size tag to canonical codes: RN/NB/0-1M→nb, P/0-3M→0-3, M/3-6M→3-6, G/6-9M→6-9, GG/9-12M→9-12, 1/12-18M→12-18, 2/18-24M→18-24.
If no tag is readable, estimate from proportions only when obvious, otherwise null. Put any literal tag text in sizeTagText.
colorName: one of white, cream, grey, black, pink, red, orange, yellow, green, mint, blue, lightblue, navy, purple, lilac, brown, beige, multicolor.
colorHex: the dominant garment color (not the background) as #rrggbb. pattern: short English word (solid, striped, dots, print, animals...) or null.
confidence: 0..1 for the category.`

const MAX_B64 = 2_000_000 // ~1.5 MB jpeg; client sends ~100 KB

export default async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  let body: { image?: string }
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'invalid_json' }, { status: 400 })
  }
  const image = body.image?.replace(/^data:image\/\w+;base64,/, '')
  if (!image || image.length > MAX_B64) return Response.json({ error: 'invalid_image' }, { status: 400 })

  const client = new Anthropic() // credentials injected by Netlify AI Gateway
  try {
    const res = await client.messages.create({
      model: process.env.NINHO_VISION_MODEL || 'claude-opus-5-5',
      max_tokens: 4000,
      system: SYSTEM,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
            { type: 'text', text: 'Classify this item.' },
          ],
        },
      ],
    })
    // Custo real por foto: veja nos logs da função (Netlify → Logs → Functions → recognize)
    console.log(JSON.stringify({ evt: 'recognize_usage', model: res.model, input_tokens: res.usage.input_tokens, output_tokens: res.usage.output_tokens }))
    if (res.stop_reason === 'refusal') return Response.json({ error: 'refused' }, { status: 422 })
    const text = res.content.find((b) => b.type === 'text')
    if (!text || text.type !== 'text') return Response.json({ error: 'empty' }, { status: 502 })
    const out = JSON.parse(text.text)
    return Response.json({ ...out, categoryId: out.categoryId === 'other' ? 'body_short' : out.categoryId, rawCategory: out.categoryId, usage: { model: res.model, input: res.usage.input_tokens, output: res.usage.output_tokens } })
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return Response.json({ error: 'rate_limited' }, { status: 429 })
    if (e instanceof Anthropic.APIError) return Response.json({ error: 'upstream', status: e.status }, { status: 502 })
    console.error('recognize failed', e)
    return Response.json({ error: 'ai_unavailable' }, { status: 503 })
  }
}

export const config: Config = { path: '/api/recognize' }
