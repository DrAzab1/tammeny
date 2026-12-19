// Network first, so people always get the newest version. The saved copy is used only when there is no connection.
const CACHE = 'tammeny'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  e.respondWith(fetch(request).then((r) => {
    if (r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy))) }
    return r
  }).catch(async () => (await caches.match(request, { ignoreSearch: true })) ?? Response.error()))
})
