/* Web push for Ninho Baby: family notices and the parents' weekly reminder (imported by the Workbox service worker). */
self.addEventListener('push', (event) => {
  let d = {}
  try { d = event.data ? event.data.json() : {} } catch { d = { title: 'Ninho Baby', body: event.data && event.data.text() } }
  const title = d.title || 'Ninho Baby'
  const actions = Array.isArray(d.actions) ? d.actions : []
  event.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    icon: d.image || '/icons/icon-192.png',
    image: d.image,
    badge: '/icons/icon-192.png',
    tag: d.tag,
    // Buttons show on Android and computers; on iPhone a tap opens data.url.
    actions: actions.map((a) => ({ action: a.action, title: a.title })),
    data: { url: d.url || '/', actions },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data = event.notification.data || {}
  if (event.action === 'dismiss') return
  const chosen = event.action && (data.actions || []).find((a) => a.action === event.action)
  const url = new URL((chosen && chosen.url) || data.url || '/', self.location.origin).href
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const same = all.find((c) => c.url === url)
    if (same && 'focus' in same) return same.focus()
    const any = all.find((c) => new URL(c.url).origin === self.location.origin && 'navigate' in c)
    if (any) { try { await any.navigate(url); return any.focus() } catch { /* fall through */ } }
    return self.clients.openWindow(url)
  })())
})
