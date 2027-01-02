// Guarda os arquivos para o app abrir sem internet. Troque a versao quando atualizar o app.
var VERSAO = 'pp-v3-4';
var ARQ = ['./', 'index.html', 'style.css', 'fontes.css', 'logic.js', 'tema.js', 'efeitos.js', 'app.js', 'midia.js', 'prod.js', 'calendario.js', 'exportar.js', 'financas.js', 'vida.js', 'vida2.js', 'musica.js', 'arquivos.js', 'terminal.js', 'mais.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'].concat(['fontes/bebas-neue-latin-400-normal.woff2', 'fontes/fira-code-latin-400-normal.woff2', 'fontes/fira-code-latin-700-normal.woff2', 'fontes/ibm-plex-mono-latin-400-normal.woff2', 'fontes/ibm-plex-mono-latin-700-normal.woff2', 'fontes/jetbrains-mono-latin-400-normal.woff2', 'fontes/jetbrains-mono-latin-700-normal.woff2', 'fontes/orbitron-latin-400-normal.woff2', 'fontes/orbitron-latin-700-normal.woff2', 'fontes/press-start-2p-latin-400-normal.woff2', 'fontes/share-tech-mono-latin-400-normal.woff2', 'fontes/special-elite-latin-400-normal.woff2', 'fontes/vt323-latin-400-normal.woff2']);
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(ARQ); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSAO; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(function (r) {
    var c = r.clone(); caches.open(VERSAO).then(function (ca) { ca.put(e.request, c); }); return r;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
