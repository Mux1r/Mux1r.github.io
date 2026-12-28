// 舊網址的 service worker 退場：解除註冊，再把開著的頁面重新載入，由跳轉頁帶到新網址。
// 快取和新網址、其他 app 同網域共用，這裡不刪；新版的 service worker 會清掉自己的舊快取。
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    const pages = await self.clients.matchAll({ type: 'window' });
    await self.registration.unregister();
    await Promise.all(pages.map(c => c.navigate('/HMSS/').catch(() => {})));
  })());
});
