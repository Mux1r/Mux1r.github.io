const SHELL_CACHE = 'his-bridge-shell-v12';
const FONT_CACHE = 'his-bridge-font-v1';
const FONT_KEY = '/his-bridge/__cached_hospital_eudc.ttf';

const SHELL_ASSETS = [
  '/his-bridge/',
  '/his-bridge/index.html',
  '/his-bridge/manifest.webmanifest',
  '/his-bridge/icon-192.png',
  '/his-bridge/icon-512.png',
  '/his-bridge/apple-touch-icon.png',
  '/his-bridge/favicon.png',
  '/his-bridge/splash.webp',
  '/his-bridge/splash-pro.webp',
  '/his-bridge/pro-manifest.webmanifest',
  '/his-bridge/pro-icon-192.png',
  '/his-bridge/pro-apple-touch-icon.png',
  '/his-bridge/pro-favicon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(cache => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys
        .filter(k => k.startsWith('his-bridge-') && k !== SHELL_CACHE && k !== FONT_CACHE) // 同網域還有其他 app，只清自己的
        .map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 1. 醫院造字檔：跨節點共用同一份本機快取（Cache-First，避免每次重抓 1.25 MB）
  if (url.pathname === '/fonts/hospital-eudc.ttf' && url.hostname.endsWith('.tail54a813.ts.net')) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async cache => {
        const cached = await cache.match(FONT_KEY);
        if (cached) return cached;
        const resp = await fetch(req);
        if (resp && resp.ok) {
          cache.put(FONT_KEY, resp.clone()).catch(() => {});
        }
        return resp;
      })
    );
    return;
  }

  // 2. 其他連往 Tailscale 節點的請求（/api/*、/index.html 等）：一律走即時網路不快取
  if (url.origin !== self.location.origin) return;

  // 3. 本站 PWA 殼層檔案：Stale-While-Revalidate（秒開＋背景靜默更新）
  if (url.pathname.startsWith('/his-bridge/')) {
    const cacheKey = (url.pathname === '/his-bridge/' || url.pathname === '/his-bridge/index.html')
      ? '/his-bridge/index.html'
      : url.pathname;
    event.respondWith(
      caches.open(SHELL_CACHE).then(async cache => {
        const cached = await cache.match(cacheKey);
        const netPromise = fetch(req).then(resp => {
          if (resp && resp.ok) cache.put(cacheKey, resp.clone()).catch(() => {});
          return resp;
        }).catch(() => cached);
        return cached || netPromise;
      })
    );
  }
});
