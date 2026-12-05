import type { Config, Context } from '@netlify/edge-functions'

/**
 * Family links (/f/:slug): put the per-link manifest straight into the HTML, so that
 * iPhone "Add to Home Screen" opens this baby's page (no account), not the full app.
 */
export default async (req: Request, ctx: Context) => {
  const slug = new URL(req.url).pathname.split('/')[2] ?? ''
  if (!/^[a-z0-9]{8,32}$/.test(slug)) return
  const res = await ctx.next()
  if (!(res.headers.get('content-type') ?? '').includes('text/html')) return res
  const html = (await res.text())
    .replace('<link rel="manifest" href="/manifest.webmanifest">', `<link rel="manifest" href="/api/family/${slug}/manifest">`)
  const headers = new Headers(res.headers)
  headers.delete('content-length')
  headers.set('cache-control', 'no-cache')
  return new Response(html, { status: res.status, headers })
}

export const config: Config = { path: '/f/*' }
