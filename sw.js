const BOX = 'stopwatch-note';
const ALL = ['./', 'app.bin', 'icon.png', 'app.webmanifest'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then((c) => c.addAll(ALL.map((u) => new Request(u, { cache: 'no-cache' }))))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const name = url.pathname.slice(new URL('./', self.location).pathname.length).replace(/^index\.html$/, '') || './';
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !ALL.includes(name)) return;
  // GitHub는 같은 주소를 10분까지 예전 것으로 줄 수 있다. 뒤에 시각을 붙여 늘 새것을 받는다.
  const fresh = fetch(name + '?' + Date.now(), { cache: 'no-store' }).then(async (r) => {
    if (!r.ok) throw new Error(r.status);
    const copy = r.clone();
    await (await caches.open(BOX)).put(name, copy);
    return r;
  });
  const kept = () => caches.open(BOX).then((c) => c.match(name));
  // 인터넷이 아주 느리면 4초만 기다리고 보관해 둔 것을 연다. 새것은 뒤에서 마저 받아 다음에 쓴다.
  const slow = new Promise((go) => setTimeout(go, 4000)).then(kept).then((r) => r || fresh);
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(Promise.race([fresh, slow]).catch(() => kept().then((r) => r || Response.error())));
});
