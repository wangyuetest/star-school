// 离线缓存: 页面先问网络要最新的 (4 秒没回应就用缓存), 所以打开就是新版; 语音包和图片的地址带内容指纹, 缓存一次就不再下载
const PAGE = 'star-page-2', VOICE = 'star-voice-1';
self.addEventListener('install', e => e.waitUntil(caches.open(PAGE).then(c => c.addAll(['./', 'hw.js', 'manifest.webmanifest', 'icon-192.png'].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// 从旧版 (先用缓存) 换过来时, 把已经打开的旧页面刷新一次
self.addEventListener('activate', e => e.waitUntil((async () => { await self.clients.claim(); if (await caches.delete('star-page-1')) for (const w of await self.clients.matchAll({ type: 'window' })) w.navigate(w.url).catch(() => {}); })()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  const from = (name, key, put) => caches.open(name).then(async c => (await c.match(key)) || fetch(r).then(x => { if (put && (x.ok || x.type === 'opaque')) c.put(key, x.clone()).catch(() => {}); return x; }));
  if (/\/[va]\/[0-9a-f]+\.bin$/.test(u.pathname)) return e.respondWith(from(VOICE, r.url, true));
  if (u.origin !== location.origin) return;
  if (u.search.startsWith('?v=')) return e.respondWith(caches.open(PAGE).then(async c => { const old = await c.match(r.url); if (old) return old; const x = await fetch(r); if (x.ok) { for (const k of await c.keys()) if (k.url !== r.url && k.url.split('?')[0] === r.url.split('?')[0]) c.delete(k); c.put(r.url, x.clone()).catch(() => {}); } return x; }));
  const key = r.mode === 'navigate' ? new URL('./', self.registration.scope).href : r.url;
  e.respondWith(caches.open(PAGE).then(async c => {
    const old = await c.match(key), net = fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' }).then(x => { if (x.ok) return c.put(key, x.clone()).catch(() => {}).then(() => x); return x; });
    if (!old) return net; e.waitUntil(net.catch(() => {}));
    return Promise.race([net.then(x => x.ok ? x : old, () => old), new Promise(s => setTimeout(() => s(old), 4000))]);
  }));
});
