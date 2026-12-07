const CACHE_VERSION = 'v3';
const STATIC_CACHE = `assounga-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `assounga-runtime-${CACHE_VERSION}`;
const API_CACHE = `assounga-api-${CACHE_VERSION}`;

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/apple-touch-icon.png',
  '/assounga-logo.jpg',
  '/fiche_inscription_scolaire_2026_2027.pdf',
  '/documents/inscription/Fiche_inscription_scolaire_ASSOUNGA_2026_2027.pdf',
  '/documents/cartes_scolaires/carte_scolaire_assounga_1.pdf',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => ![STATIC_CACHE, RUNTIME_CACHE, API_CACHE].includes(k))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Navigation requests: network-first, fallback to cached shell
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match('/index.html'))
        )
    );
    return;
  }

  // Same-origin static assets: cache-first, then cache the result
  if (url.origin === self.location.origin) {
    // JS/CSS chunks from Vite build
    if (url.pathname.startsWith('/assets/') || /\.(?:js|css|png|jpg|jpeg|gif|webp|svg|woff2?|ttf|eot|pdf|webmanifest)$/.test(url.pathname)) {
      event.respondWith(
        caches.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }).catch(() => cached);
        })
      );
      return;
    }
  }

  // Google Fonts: cache-first with long TTL
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }).catch(() => cached);
      })
    );
    return;
  }

  // Supabase REST API GET requests: stale-while-revalidate for offline data access
  if (url.hostname.endsWith('.supabase.co') && (url.pathname.startsWith('/rest/v1') || url.pathname.startsWith('/storage/v1'))) {
    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkFetch = fetch(request)
          .then((response) => {
            if (response.ok && response.type === 'basic') {
              const copy = response.clone();
              cache.put(request, copy);
            }
            return response;
          })
          .catch(() => cached);

        // Return cached immediately if available, otherwise wait for network
        if (cached) return cached;
        return networkFetch;
      })
    );
    return;
  }

  // Supabase auth: network-only, don't cache
  if (url.hostname.endsWith('.supabase.co') && url.pathname.startsWith('/auth/v1')) {
    event.respondWith(
      fetch(request).catch(() => new Response('{"error":"offline"}', {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }))
    );
    return;
  }
});
