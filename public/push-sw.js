/* Web push for "Acompanhe o bebê" (imported by the Workbox service worker). */
self.addEventListener('push', (event) => {
  let d = {}
  try { d = event.data ? event.data.json() : {} } catch { d = { title: 'Ninho Baby', body: event.data && event.data.text() } }
  const title = d.title || 'Ninho Baby'
  event.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    icon: d.image || '/icons/icon-192.png',
    image: d.image,
    badge: '/icons/icon-192.png',
    tag: d.tag,
    data: { url: d.url || '/' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of all) {
      if (c.url === url && 'focus' in c) return c.focus()
    }
    return self.clients.openWindow(url)
  })())
})
