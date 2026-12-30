// নতুন সংস্করণ প্রকাশের সময় নিচের নম্বরটি বাড়ান
const CACHE = 'hidayah-v2';
const FILES = ['./', './index.html', './style.css', './app.js', './adhan.min.js', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('hidayah-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// ইন্টারনেট থাকলে নতুন ফাইল, না থাকলে সেভ করা ফাইল
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
