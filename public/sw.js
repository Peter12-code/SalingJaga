const CACHE_NAME = 'salingjaga-pwa-v3'
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/logo.png',
  '/manifest.webmanifest',
]

// 1. INSTALL: Pre-cache core shell
self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[SW] Pre-caching partial failure, will cache on demand:', err)
      })
    })
  )
})

// 2. ACTIVATE: Clean up stale caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[SW] Deleting old cache version:', key)
            return caches.delete(key)
          }
        })
      )
    }).then(() => self.clients.claim())
  )
})

// 3. FETCH: Mission-Critical Resilience Strategy
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-GET requests, SSE live streams, browser extensions, and local dev files
  if (
    request.method !== 'GET' ||
    url.pathname.startsWith('/api/events/') ||
    url.protocol.startsWith('chrome-extension') ||
    url.hostname === 'localhost' ||
    url.hostname === '127.0.0.1' ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return
  }

  // Strategy A: Navigation requests (HTML Pages) -> Network First with Offline Fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(async () => {
          console.info('[SW] Network unreachable, serving cached offline shell')
          const cached = await caches.match(request)
          if (cached) return cached
          const indexCached = await caches.match('/index.html')
          if (indexCached) return indexCached
          return new Response(
            '<html><body style="background:#0a0f1d;color:#fff;font-family:sans-serif;padding:30px;text-align:center;"><h2>Mode Darurat Offline SalingJaga</h2><p>Koneksi internet terputus. Silakan hubungkan kembali perangkat Anda.</p></body></html>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          )
        })
    )
    return
  }

  // Strategy B: API Requests (/api/) -> Network First with Cache Fallback
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(async () => {
          const cachedApi = await caches.match(request)
          if (cachedApi) {
            console.info('[SW] Serving cached API data for offline resilience:', url.pathname)
            return cachedApi
          }
          return new Response(JSON.stringify({ error: 'offline', message: 'Koneksi jaringan terputus (Offline)' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          })
        })
    )
    return
  }

  // Strategy C: Static Assets (JS, CSS, Images, Fonts, Leaflet tiles) -> Stale-While-Revalidate
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return networkResponse
        })
        .catch(() => cachedResponse)

      return cachedResponse || fetchPromise
    })
  )
})
