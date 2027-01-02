const CACHE = 'usterki-v223';
const ZX_CACHE = 'usterki-czytnik-1'; // czytnik kodów (vendor/zxing*): osobna pamięć, NIE czyszczona przy zwykłej aktualizacji aplikacji; zmień numer tylko przy zmianie samego czytnika
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'i18n.js', 'lang-en.js', 'lang-uk.js', 'guard.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png', 'icons/icon-64.png', 'icons/icon-maskable-512.png',
  'vendor/pdf.min.js', 'vendor/pdf.worker.min.js', 'vendor/jspdf.umd.min.js', 'vendor/jszip.min.js', 'vendor/pdf-lib.min.js',
  'vendor/mozjpeg_enc.js', 'vendor/mozjpeg_enc.wasm', 'vendor/LiberationSans-Regular.ttf', 'vendor/LiberationSans-Bold.ttf', 'vendor/standard_fonts/LiberationSans-Regular.ttf', 'vendor/standard_fonts/LiberationSans-Bold.ttf'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); // jednorazowo: wersja 1.17.7 nie mogła pokazać paska aktualizacji
});
// Nowa wersja czeka, aż użytkownik kliknie „Zaktualizuj” (albo zamknie aplikację)
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); 
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'usterki-licencja' && k !== ZX_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Biblioteki: najpierw pamięć podręczna. Pliki aplikacji: najpierw sieć (szybkie aktualizacje), offline z pamięci.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isVendor = new URL(req.url).pathname.includes('/vendor/');
  const save = res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; };
  if (isVendor && /\/vendor\/zxing[-_]reader/.test(new URL(req.url).pathname)) {
    e.respondWith(caches.open(ZX_CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
  } else if (isVendor) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(save)));
  } else {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(save).catch(() => caches.match(req, { ignoreSearch: true }).then(h => h || caches.match('index.html'))));
  }
});
