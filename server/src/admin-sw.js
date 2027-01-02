// The Control Room opens from the owner's own device: the page is kept here and shown at once, and a newer one is fetched behind it.
// Only the empty page is kept. Players, money and the owner's key never come here.
const C = 'nsroom1', PAGE = '/admin';
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.add(PAGE)).catch(() => {})); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.mode !== 'navigate' || !/^\/admin\/?$/.test(new URL(e.request.url).pathname)) return;
  const old = caches.match(PAGE), net = fetch(PAGE, { cache: 'no-cache' });
  e.respondWith(old.then(r => r || net));
  e.waitUntil((async () => {
    const r = await net.then(x => x.clone(), () => null), o = await old; if (!r) return;
    const c = await caches.open(C); if (r.status === 404) return c.delete(PAGE); if (!r.ok) return;
    const a = o && o.headers.get('etag'), b = r.headers.get('etag'); if (o && a === b) return;
    await c.put(PAGE, r); if (a && b) for (const w of await clients.matchAll({ type: 'window' })) w.postMessage('new');
  })());
});
