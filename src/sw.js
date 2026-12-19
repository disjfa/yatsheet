const CACHE = "yatsheet-__VERSION__"
const FILES = __FILES__

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith("yatsheet-") && k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request))
    return
  }

  event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request)))
})

const networkFirst = async (request) => {
  const saved = () => caches.match("./", { cacheName: CACHE })
  const network = fetch(request, { cache: "no-cache" })
  network.catch(() => {})
  const slow = new Promise((resolve) => setTimeout(resolve, 3000, "slow"))
  try {
    const first = await Promise.race([network, slow])
    if (first !== "slow" && first.ok) return first
    return (await saved()) ?? (await network)
  } catch {
    return (await saved()) ?? Response.error()
  }
}
