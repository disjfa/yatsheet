// The service worker: keeps the app working offline once it's been opened.
// The build (see vite.config.ts) fills in the version and file list, and
// writes this file to dist/sw.js. It is not bundled or type-checked.

const CACHE = "yatsheet-872dac6883fc"
// Paths relative to the worker, so they work under the /yatsheet/ base.
const FILES = ["./","assets/index-BA_4s3wj.js","assets/1F5D2-BIkIGmOo.svg","assets/index-C8DmYhHI.css","airhorn.mp3","apple-touch-icon.png","favicon.ico","icon-192.png","icon-512.png","icon-maskable-192.png","icon-maskable-512.png","icon.svg","manifest.webmanifest"]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting())
  )
})

// Drop the files of older versions.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("yatsheet-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return

  // Pages: ask the network first, so a reload with internet always gets the
  // latest version (`no-cache` skips the browser's own HTTP cache). Offline,
  // or when the network takes over 3 seconds, open the saved app instead:
  // every page (/play, /games/…) is the same app.
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request))
    return
  }

  // Built files have a hash in their name, so a saved copy is never stale.
  event.respondWith(
    caches.match(request).then((cached) => cached ?? fetch(request))
  )
})

const networkFirst = async (request) => {
  const saved = () => caches.match("./", { cacheName: CACHE })
  const network = fetch(request, { cache: "no-cache" })
  network.catch(() => {}) // a late failure after the timeout is fine
  const slow = new Promise((resolve) => setTimeout(resolve, 3000, "slow"))
  try {
    const first = await Promise.race([network, slow])
    if (first !== "slow" && first.ok) return first
    return (await saved()) ?? (await network)
  } catch {
    return (await saved()) ?? Response.error()
  }
}
