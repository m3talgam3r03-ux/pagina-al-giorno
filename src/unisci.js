/* Unisce le novità di nuovi.js (facoltativo) al feed e alla biblioteca, senza doppioni. */
(function () {
  'use strict';
  var N = window.NUOVI;
  if (!N || typeof N !== 'object') return;

  function lista(x) { return Array.isArray(x) ? x.filter(Boolean) : []; }
  function piatto(t) { return String(t || '').toLowerCase().replace(/\s+/g, ' ').trim(); }

  function unisci(base, nuovi, chiavi) {
    var out = lista(base).slice();
    var visti = new Map();
    out.forEach(function (x) { chiavi(x).forEach(function (k) { visti.set(k, x); }); });
    lista(nuovi).forEach(function (x) {
      var sue = chiavi(x);
      var gia = sue.map(function (k) { return visti.get(k); }).find(Boolean);
      if (gia) {
        if (!gia.quando && x.quando) gia.quando = x.quando;
        return;
      }
      out.push(x);
      sue.forEach(function (k) { visti.set(k, x); });
    });
    return out;
  }

  var brain = window.BRAIN && typeof window.BRAIN === 'object' ? window.BRAIN : {};
  window.BRAIN = {
    citazioni: unisci(brain.citazioni, N.citazioni, function (c) { return [piatto(c.testo)]; }),
    video: unisci(brain.video, N.video, function (v) { return [String(v.id)]; })
  };
  // un libro è lo stesso se coincide la scheda Open Library oppure titolo e autore
  window.BIBLIOTECA = unisci(window.BIBLIOTECA, N.libri, function (l) {
    var k = [piatto(l.titolo) + '|' + piatto(l.autore)];
    if (l.ol) k.push(String(l.ol));
    return k;
  });
})();
