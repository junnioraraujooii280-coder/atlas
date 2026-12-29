// Busca a versão nova quando há internet; sem internet, usa a cópia guardada.
const CACHE = 'bibliotheca-v11';
const ARQUIVOS = ['./', 'index.html', 'css/bibliotheca.css', ...['app', 'telas', 'nucleo', 'sorteador', 'departamentos', 'acervo', 'catalogs', 'lab', 'db', 'crypto-vault', 'sync', 'supabase', 'config'].map(x => `js/${x}.js`), ...['velas', 'rosas', 'tarot', 'tapete', 'livros', 'couro', 'manuscrito', 'barroco', 'estante', 'celeste', 'carta', 'zodiaco', 'barroco-azul', 'estante-azul', 'celeste-azul', 'carta-azul', 'zodiaco-azul'].map(x => `fotos/${x}.webp`), 'fontes/PlayfairDisplay-Regular.ttf', 'fontes/PlayfairDisplay-Italic.ttf', 'fontes/Outfit-VariableFont_wght.ttf', 'manifest.webmanifest', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^(bibliotheca|universo-2027|atlas)-/.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
