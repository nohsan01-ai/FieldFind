// FieldFind オフライン用キャッシュ。アプリ/データを更新したら VERSION を上げる
// 同じ github.io ドメインの Soil_GPS のキャッシュを消さないよう、削除対象は fieldfind- で始まるものに限る
const VERSION = 'fieldfind-v2';
const FILES = ['./', './index.html', './rcom_tokachi.json', './rcom_okhotsk.json', './icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('fieldfind-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// ネット優先（最新版を取得）→ 圏外・電波が弱く4秒で応答がなければキャッシュ
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin) return;
  const cached = () => caches.match(e.request, {ignoreSearch: true, cacheName: VERSION});
  const net = fetch(e.request).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); }
    return r;
  });
  const timeout = new Promise(res => setTimeout(res, 4000)).then(cached);
  e.respondWith(
    Promise.race([net, timeout]).then(r => r || net).catch(() => cached())
      .then(r => r || net)
  );
});
