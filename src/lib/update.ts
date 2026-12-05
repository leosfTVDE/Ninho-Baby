import { registerSW } from 'virtual:pwa-register'

let reg: ServiceWorkerRegistration | undefined

/**
 * Keeps the installed app fresh. An iPhone home-screen app is usually resumed, not reopened,
 * so we also look for a new version whenever it comes back to the screen (and every 30 min).
 * With autoUpdate, the page reloads by itself once the new version takes over.
 */
export function startUpdates() {
  if (!('serviceWorker' in navigator)) return
  registerSW({
    immediate: true,
    onRegisteredSW(_url, r) {
      reg = r
      if (!r) return
      const check = () => { if (navigator.onLine) r.update().catch(() => {}) }
      setInterval(check, 30 * 60 * 1000)
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
    },
  })
}

/** Pull-to-refresh: look for a new version, then reload (the new one, if any, is picked up on reload). */
export async function refreshApp() {
  try {
    const r = reg ?? (await navigator.serviceWorker?.getRegistration())
    if (r && navigator.onLine) {
      await Promise.race([r.update(), new Promise((res) => setTimeout(res, 3000))])
      const waiting = r.waiting ?? r.installing
      if (waiting) {
        // New version found: wait (max 5s) until it takes over, then reload into it.
        await new Promise<void>((res) => {
          const t = setTimeout(res, 5000)
          navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); res() }, { once: true })
          waiting.postMessage({ type: 'SKIP_WAITING' })
        })
      }
    }
  } catch { /* offline or no SW: plain reload */ }
  location.reload()
}
