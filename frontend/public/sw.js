/* Belopets service worker — mínimo y seguro.
 * - Solo cachea assets estáticos (/_next/static, iconos, manifest, imágenes de pets).
 * - Páginas: network-first, con respaldo al caché.
 * - NUNCA cachea /api ni peticiones que no sean GET.
 * - Al activar, borra los cachés de versiones viejas.
 */

const CACHE_VERSION = 'belopets-v1'
const STATIC_CACHE = `${CACHE_VERSION}-static`
const PAGES_CACHE = `${CACHE_VERSION}-pages`

const PRECACHE_URLS = ['/', '/manifest.json', '/apple-icon.png', '/icon.svg', '/icon-light-32x32.png', '/icon-dark-32x32.png']

function isStaticAsset(url) {
  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/pets/') ||
    url.pathname === '/manifest.json' ||
    /\.(png|svg|jpg|jpeg|webp|ico|woff2?)$/.test(url.pathname)
  )
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(() => {
        // Si un asset falla, el SW igual se instala; el resto se cachea al usarse.
      }),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('belopets-') && key !== STATIC_CACHE && key !== PAGES_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  // Nunca cachear la API ni datos del backend.
  if (url.pathname.startsWith('/api')) return

  if (isStaticAsset(url)) {
    // Assets estáticos: del caché si está, si no de la red y se guarda.
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
    return
  }

  // Páginas y lo demás: red primero, caché como respaldo si no hay conexión.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && request.mode === 'navigate') {
          const copy = response.clone()
          caches.open(PAGES_CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(() => caches.match(request)),
  )
})
