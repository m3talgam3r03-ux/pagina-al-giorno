/* Rete prima, copia salvata se sei senza connessione: così le pagine nuove arrivano. */
'use strict';
var CACHE = 'pagina-v5';
var FILE = [
  './', 'index.html', 'stile-base.css', 'stile-viste.css', 'stile-sezioni.css',
  'contenuti.js', 'logica.js', 'ui.js', 'libri.js', 'vista-oggi.js', 'vista-lettura.js',
  'vista-raccolta.js', 'app.js', 'voce.js', 'schemi.js', 'vista-biblioteca.js',
  'schemi.css', 'biblioteca.css', 'facile.css', 'libro-cover.js', 'libro-cover.css',
  'voci.js', 'vista-brain.js', 'brain.css', 'brain-scene.css', 'ripasso.css',
  'ripasso.js', 'calendario.js', 'questionario.js', 'questionario.css', 'vista-questionario.js', 'vista-ripasso.js', 'vista-impostazioni.js',
  'brain-fondi.js', 'brain-video.js', 'brain-ritratto.js', 'brain-slide.js', 'brain-moto.js', 'unisci.js', 'feed.js', 'manifest.webmanifest',
  'icone/icona.svg', 'icone/icona-192.png', 'icone/icona-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILE.map(function (f) { return new Request(f, { cache: 'reload' }); })).then(function () {
      // il catalogo è facoltativo: se manca, l'app si installa lo stesso
      return Promise.all(['biblioteca.js', 'brain.js', 'nuovi.js'].map(function (f) {
        return c.add(new Request(f, { cache: 'reload' })).catch(function () {});
      }));
    });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nomi) {
    return Promise.all(nomi.filter(function (n) { return n.indexOf('pagina-') === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  // Open Library e le copertine passano direttamente dalla rete
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(function (r) {
      if (r.ok) {
        var copia = r.clone();
        e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(e.request, copia); }));
      }
      return r;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (c) {
        if (c) return c;
        return e.request.mode === 'navigate' ? caches.match('index.html') : Response.error();
      });
    })
  );
});
