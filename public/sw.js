// Ruko service worker.
// Caches only the app shell. Never caches check results, API calls or uploads.
// A shared item (Share to Ruko) is held on this device only until the app opens it, then deleted.
const SHELL_CACHE = 'ruko-shell-v1';
const SHARE_CACHE = 'ruko-share-inbox';
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL_CACHE && k !== SHARE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function receiveShare(request) {
  try {
    const form = await request.formData();
    const text = [form.get('title'), form.get('text'), form.get('url')]
      .filter((v) => typeof v === 'string' && v.trim())
      .join('\n');
    const image = form.get('image');
    const inbox = await caches.open(SHARE_CACHE);
    if (text) await inbox.put('/shared/text', new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
    if (image && typeof image === 'object' && image.size > 0 && image.size <= 5 * 1024 * 1024) {
      await inbox.put('/shared/image', new Response(image, { headers: { 'Content-Type': image.type, 'X-File-Name': encodeURIComponent(image.name || 'shared.png') } }));
    }
    return Response.redirect('/?shared=1', 303);
  } catch {
    return Response.redirect('/?shared=0', 303);
  }
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (event.request.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith(receiveShare(event.request));
    return;
  }
  if (event.request.method !== 'GET' || url.pathname.startsWith('/api/')) return;
  // Pages: network first, fall back to the cached shell when offline.
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('/')));
    return;
  }
  // Static files: cached copy first for the shell files only.
  if (SHELL.includes(url.pathname)) {
    event.respondWith(caches.match(event.request).then((hit) => hit || fetch(event.request)));
  }
});
