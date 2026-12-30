// Template: the build (vite.config.ts) prefixes it with
// `const MANIFEST = { build, files: { path: sha256 } }`. Served as is (dev), it fails on purpose.
// Caches the game shell only: no player data, no server response.

const SCOPE = self.registration.scope
// A URL cannot contain a space, so one scope's prefix never matches another scope's cache.
const PREFIX = `babelion ${SCOPE} `
const CACHE = PREFIX + MANIFEST.build
const SHELL = new Map(Object.entries(MANIFEST.files).map(([path, hash]) => [new URL(path, SCOPE).href, hash]))
const INDEX = new URL('index.html', SCOPE).href

async function sha256(buffer) {
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

// Everything is fetched and verified before the first write; any failure aborts the install.
async function precache() {
  // A cache of this exact build may already serve pages: never overwrite or delete it.
  const existed = await caches.has(CACHE)
  try {
    // Reuse only a verified response from this scope. No network for unchanged assets.
    const previous = (await caches.keys()).find(key => key.startsWith(PREFIX) && key !== CACHE)
    const entries = await Promise.all([...SHELL].map(async ([url, hash]) => {
      if (previous) {
        const saved = await caches.match(url, { cacheName: previous })
        if (saved?.ok && !saved.redirected && saved.url === url &&
          await sha256(await saved.clone().arrayBuffer()) === hash) return [url, saved]
      }
      // Bypass the HTTP cache; a redirected response cannot answer a navigation.
      const response = await fetch(url, { cache: 'reload', redirect: 'error' })
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`)
      // A CDN or a half-finished deploy can serve another build's file.
      if (await sha256(await response.clone().arrayBuffer()) !== hash) throw new Error(`${url}: hash mismatch`)
      return [url, response]
    }))
    const cache = await caches.open(CACHE)
    await Promise.all(entries.map(async ([url, response]) => {
      if (!await cache.match(url)) await cache.put(url, response)
    }))
  } catch (error) {
    if (!existed) await caches.delete(CACHE)
    throw error
  }
}

// No skipWaiting or clients.claim: the new version waits until the old one is closed.
self.addEventListener('install', event => event.waitUntil(precache()))

// Deletes this scope's other builds, unless a newer worker is installing or waiting with its own.
// Idempotent, so navigations repeat it: a browser restart can cut activate short (seen in WebKit).
async function prune() {
  const keys = await caches.keys()
  // Check after taking the snapshot so an update started during keys() is protected too.
  if (self.registration.installing || self.registration.waiting) return
  await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)))
}

self.addEventListener('activate', event => event.waitUntil(prune()))

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  let key = url.origin + url.pathname // query ignored
  if (key === SCOPE) key = INDEX
  // Outside the closed list (/health, game server, other origin, unknown route): network, untouched.
  if (!SHELL.has(key)) return
  // A failed prune never blocks the shell; offline it only touches CacheStorage.
  const pruned = request.mode === 'navigate' ? prune().catch(() => {}) : Promise.resolve()
  event.respondWith(
    pruned.then(() => caches.open(CACHE))
      .then(cache => cache.match(key))
      // Cache evicted by the browser: the same resource from the network, never an HTML fallback.
      .then(hit => hit ?? fetch(request)),
  )
})
