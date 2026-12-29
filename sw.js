// Busca a versão nova quando há internet; sem internet, usa a cópia guardada.
const CACHE = 'atlas-v5';
const ARQUIVOS = ['./', 'index.html', 'style.css', 'dados.js', 'acervo.js', 'app.js', 'descobrir.js', 'inicio.js', 'flores.js', 'imagens/faixa.webp', 'imagens/papel.webp', 'fontes/PlayfairDisplay-Regular.ttf', 'fontes/PlayfairDisplay-Italic.ttf', 'fontes/Allura-Regular.ttf', 'fontes/Outfit-VariableFont_wght.ttf', 'manifest.webmanifest', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('atlas-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
