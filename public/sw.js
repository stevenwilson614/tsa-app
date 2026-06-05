// Minimal app-shell service worker. Network-first for navigations (fresh data),
// cache-first for static assets.
const CACHE = 'tsa-sales-v1'
// Resolve paths relative to where the SW is served (/ in dev, /tsa-app/ on Pages).
const BASE = self.location.pathname.replace(/sw\.js$/, '')
const SHELL = [BASE, BASE + 'index.html', BASE + 'icon.svg', BASE + 'manifest.webmanifest']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  // Never cache Supabase API / auth / realtime calls.
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).catch(() => caches.match(BASE + 'index.html').then((r) => r ?? fetch(request))))
    return
  }
  e.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((res) => {
      const copy = res.clone()
      caches.open(CACHE).then((c) => c.put(request, copy))
      return res
    })),
  )
})
