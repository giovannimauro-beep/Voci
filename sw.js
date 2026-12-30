/* Offline-Cache fuer die Kinder Spielesammlung */
const CACHE = 'spielesammlung-v26';
const AUDIO_VERSION = '20261230-brain-1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon.svg',
  './voci-audio.js?v=' + AUDIO_VERSION, './voci-audio-de.js?v=' + AUDIO_VERSION, './animal-sounds.js?v=' + AUDIO_VERSION, './IQ-Test.html'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Schriften: Cache zuerst, sonst Netz und ablegen
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    })));
    return;
  }
  // Eigene Dateien: Netz zuerst mit Revalidierung (kein Versions-Mix aus
  // neuem index.html und altem voci-audio.js/animal-sounds.js), Offline Cache.
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })
      .then((hit) => hit || caches.match('./index.html'))));
  }
});
