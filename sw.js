// 니홍고 노트 오프라인 캐시.
// 화면(HTML)과 data.js는 인터넷이 되면 항상 최신으로 받고(실패하면 저장본), 녹음 파일은 저장본을 먼저 씀.
importScripts('data.js');
const D = self.NN_DATA;
const CACHE = 'nihongo-' + D.version;
const FRESH = ['./', 'data.js', 'config.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FRESH.concat(D.audio))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('.html');
  const js = /\/(data|config)\.js$/.exec(url.pathname);
  if (isPage || js) {
    const key = isPage ? './' : js[1] + '.js';
    e.respondWith(fetch(req, { cache: 'no-store' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
      return res;
    }).catch(() => caches.match(key)));
    return;
  }
  // 녹음 등: 저장본 우선, 없으면 전체 파일을 받아 저장 (Range 요청이어도 전체로)
  e.respondWith(caches.match(url.href).then(hit => hit || fetch(url.href).then(res => {
    if (res.ok && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(url.href, copy)); }
    return res;
  })));
});
