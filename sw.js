// build.py updates the asset list and version for each game release.
importScripts('./offline.js')
const prefix = 'bunny-' + self.registration.scope + '-'
const cacheName = prefix + release
const assets = new Set(paths.map(path => new URL(path, self.registration.scope).href))

self.addEventListener('install', event => {
  // Keep the previous release active if any download fails.
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...assets].map(url => new Request(url, {cache:'reload'})))
  ))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(n => n.startsWith(prefix) && n !== cacheName)
      .map(n => caches.delete(n)))
    await self.clients.claim()
  })())
})

// Android audio playback can request just part of a cached MP3.
async function audioRange(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range)
  if (!match || (!match[1] && !match[2])) return response
  const body = await response.blob()
  const size = body.size
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1
  if (start > end) {
    return new Response(null, {status:416, headers:{'Content-Range':'bytes */' + size}})
  }
  return new Response(body.slice(start, end + 1), {
    status:206,
    headers:{
      'Content-Type':'audio/mpeg',
      'Accept-Ranges':'bytes',
      'Content-Length':String(end - start + 1),
      'Content-Range':'bytes ' + start + '-' + end + '/' + size
    }
  })
}

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (request.mode === 'navigate') url.search = ''
  const key = url.href === self.registration.scope ? new URL('index.html',url).href : url.href
  if (!assets.has(key)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const response = await cache.match(key)
    if (!response) return fetch(request)
    const range = request.headers.get('Range')
    return range && key.endsWith('.mp3') ? audioRange(response,range) : response
  })())
})
