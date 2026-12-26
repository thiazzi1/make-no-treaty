// Lets the game open without a connection once it has been played online.
// Code is always fetched fresh when there is a connection, so nobody gets stuck on an old version.
const NAME = 'mnt-23', CORE = ['./', 'css/style.css', 'manifest.webmanifest', 'icons/icon-192.png', 'audio/music.json', ...['data','sim','art','art2','art3','audio','screens','honours','modes','duel','net','battle'].map(f => `js/${f}.js`),
  'village/', 'village/style.css', 'village/icon.png', 'village/manifest.webmanifest', ...['town','game','bots','net','draw','jobs','ui'].map(f => `village/${f}.js`),
  'marque/', 'marque/style.css', 'marque/icon.png', 'marque/manifest.webmanifest', ...['data','sea','game','officers','net','art','games','stations','hum','ui'].map(f => `marque/${f}.js`),
  'orders/', 'orders/style.css', 'orders/icon.png', 'orders/manifest.webmanifest', ...['data','game','net','land','draw','ui'].map(f => `orders/${f}.js`),
  ...['b612-latin-400-normal','b612-latin-700-normal','b612-mono-latin-700-normal','saira-stencil-one-latin-400-normal','alegreya-latin-500-normal','alegreya-latin-500-italic','alegreya-latin-800-normal','cabin-condensed-latin-500-normal','cabin-condensed-latin-700-normal','caveat-latin-500-normal','caveat-latin-700-normal','courier-prime-latin-400-normal','courier-prime-latin-700-normal','unifrakturcook-latin-700-normal'].map(f => `fonts/${f}.woff2`)];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(CORE))); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())));
const keep = (q, r) => { if (r.ok && r.status === 200) { const copy = r.clone(); caches.open(NAME).then(c => c.put(q, copy)).catch(() => {}); } return r; };
addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/(audio|fonts|icons)\//.test(u.pathname) && !u.pathname.endsWith('.json')) return e.respondWith(caches.match(q).then(r => r || fetch(q).then(r => keep(q, r))));
  e.respondWith(new Promise((ok, no) => {
    const old = () => caches.match(q, { ignoreSearch:true }); let done = 0; const slow = setTimeout(() => old().then(r => { if (r && !done) { done = 1; ok(r); } }), 4000);
    fetch(q, { cache:'no-cache' }).then(r => { clearTimeout(slow); keep(q, r); if (!done) { done = 1; ok(r); } }, x => { clearTimeout(slow); old().then(r => { if (!done) { done = 1; r ? ok(r) : no(x); } }); });
  }));
});
