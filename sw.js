// 离线缓存: 页面先用缓存、后台更新 (下次打开生效); 语音包文件名带内容指纹, 缓存一次就不再下载
const PAGE = 'star-page-1', VOICE = 'star-voice-1';
self.addEventListener('install', e => e.waitUntil(caches.open(PAGE).then(c => c.addAll(['./', 'v/index.json', 'hw.js', 'manifest.webmanifest', 'icon-192.png'].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  const from = (name, key, put) => caches.open(name).then(async c => (await c.match(key)) || fetch(r).then(x => { if (put && (x.ok || x.type === 'opaque')) c.put(key, x.clone()).catch(() => {}); return x; }));
  if (/\/(v\/[0-9a-f]+\.bin|a\/[0-9a-f]+\.txt)$/.test(u.pathname)) return e.respondWith(from(VOICE, r.url, true));
  if (u.origin !== location.origin) return;
  const key = r.mode === 'navigate' ? new URL('./', self.registration.scope).href : r.url;
  e.respondWith(caches.open(PAGE).then(async c => { const old = await c.match(key), net = fetch(r, { cache: 'no-cache' }).then(x => { if (x.ok) return c.put(key, x.clone()).catch(() => {}).then(() => x); return x; }); if (old) { e.waitUntil(net.catch(() => {})); return old; } return net; }));
});
