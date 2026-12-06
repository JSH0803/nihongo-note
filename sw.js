// 니홍고 노트 오프라인 캐시
// - 화면(index.html): 인터넷 먼저 → 실패하면 저장본 (앱을 다시 켜면 최신 버전)
// - 발음(mp3): 저장본 먼저 → 없으면 받아서 저장
// 녹음 파일을 바꾸면 CACHE 이름의 숫자를 올리세요.
const CACHE = 'nihongo-v1';
const KANA = ['a','i','u','e','o','ka','ki','ku','ke','ko','sa','shi','su','se','so','ta','chi','tsu','te','to',
  'na','ni','nu','ne','no','ha','hi','fu','he','ho','ma','mi','mu','me','mo','ya','yu','yo',
  'ra','ri','ru','re','ro','wa','wo','n'];
const AUDIO = KANA.map(k => `audio/k-${k}.mp3`).concat(Array.from({ length: 30 }, (_, i) => `audio/w-${i}.mp3`));

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', ...AUDIO])).catch(() => {}));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;

  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')) {
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then(res => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./', copy)); }
          return res;
        })
        .catch(() => caches.match('./'))
    );
    return;
  }

  // 오디오 등: 캐시 먼저. 재생기가 보내는 Range 요청 대신 파일 전체를 받아 저장
  e.respondWith(
    caches.match(url.href, { ignoreSearch: true }).then(hit => hit || fetch(url.href).then(res => {
      if (res.ok && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(url.href, copy)); }
      return res;
    }))
  );
});
