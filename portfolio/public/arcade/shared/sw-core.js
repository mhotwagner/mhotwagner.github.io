// The offline copy itself. Each page's sw.js sets NAME, VERSION and FILES, then loads this.
const CACHE = NAME + '@' + VERSION, HOME = new URL('./', self.registration.scope).href;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => NAME === 'arcade' && self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith(NAME + '@') && k !== CACHE); for (const k of old) await caches.delete(k); await self.clients.claim();
  // The first version answered every game's address with the front page. Reopen any tab left like that.
  if (NAME === 'arcade' && old.length) for (const c of await self.clients.matchAll({ type: 'window' })) if (new URL(c.url).pathname !== new URL(HOME).pathname) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Only this page's own address. The front page's worker also sees games being opened, and must let those through.
  const key = e.request.mode === 'navigate' && [HOME, HOME + 'index.html'].includes(url.origin + url.pathname) ? HOME : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
