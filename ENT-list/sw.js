// 舊網址的 service worker 退場：清掉自己範圍的快取、解除註冊，再把開著的頁面帶到新網址。
// 同網域還有 DS、HMSS、HIS Bridge，快取名稱要含本範圍才刪。
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const scope = self.registration.scope;
    for (const k of await caches.keys()) if (k.includes(scope)) await caches.delete(k);
    await self.clients.claim();
    const pages = await self.clients.matchAll({ type: 'window' });
    await self.registration.unregister();
    await Promise.all(pages.map(c => c.navigate('/vitas/').catch(() => {})));
  })());
});
