// Offline support. Opens instantly from the saved copy, then quietly
// downloads any newer version in the background for next time.
const CACHE = 'randomizer-default-v2';
const FILES = [
  './', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  ...['plus-jakarta-sans', 'urbanist', 'archivo', 'press-start-2p', 'jersey-10', 'outfit', 'fredoka',
    'mr-dafoe', 'chakra-petch-400', 'chakra-petch-500', 'chakra-petch-600', 'chakra-petch-700', 'chakra-petch-700-italic', 'caveat-brush', 'patrick-hand']
    .map((f) => `./fonts/${f}-latin.woff2`),
  './styles.webp', './gsap.min.js', './SplitText.min.js', './motion.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

// Only this copy's old saved copies are cleared: /roy, /adam and /default keep their own.
const MINE = /^randomizer-default-v\d+$/;
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => MINE.test(k) && k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  // Saved without anything after a "?", so a link with extras can't leave an old copy behind.
  const page = req.url.split('?')[0];
  const fresh = fetch(req).then(async (res) => {
    if (res.ok) {
      const copy = res.clone();
      const cache = await caches.open(CACHE);
      await cache.put(page, copy);
    }
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  // Only this copy's own cache: the main link's can hold an old /roy, /adam or /default page.
  e.respondWith(caches.open(CACHE).then((c) => c.match(page)).then((cached) => cached || fresh));
});
