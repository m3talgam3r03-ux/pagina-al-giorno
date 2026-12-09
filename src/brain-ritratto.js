/* Ritratto dell'autore da Wikipedia (italiana, poi inglese). Si manda solo il nome dell'autore della frase. */
(function () {
  'use strict';
  var memoria = new Map();
  // film, serie, giochi e libri non hanno un volto da mostrare
  var NON_PERSONA = /\b(film|serie|videogioco|videogame|romanzo|album|brano|manga|anime|fumetto|opera|libro|trattato|personaggio|movie|series|game|novel|song|book|character|franchise)\b/i;

  function chiedi(lingua, nome) {
    var url = 'https://' + lingua + '.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(nome.replace(/ /g, '_'));
    return fetch(url, { referrerPolicy: 'no-referrer', credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.type !== 'standard' || NON_PERSONA.test(d.description || '')) return null;
        var grande = d.originalimage;
        var piccola = d.thumbnail;
        var src = grande && grande.source;
        // originali enormi: si chiede la misura da 960
        if (grande && grande.width > 1400 && piccola && /\/\d+px-/.test(piccola.source)) src = piccola.source.replace(/\/\d+px-/, '/960px-');
        if (!src && piccola) src = piccola.source;
        if (!/^https:\/\/upload\.wikimedia\.org\//.test(src || '') || /\.svg/i.test(src)) return null;
        var pagina = d.content_urls && d.content_urls.desktop && d.content_urls.desktop.page;
        if (!/^https:\/\/[a-z]+\.wikipedia\.org\//.test(pagina || '')) pagina = 'https://' + lingua + '.wikipedia.org/';
        return { src: src, riserva: piccola ? piccola.source : '', pagina: pagina };
      })
      .catch(function () { return null; });
  }

  /* Promessa di {src, riserva, pagina} oppure null. */
  window.Ritratto = function (autore) {
    var nome = String(autore || '').split(/[,(]/)[0].trim().slice(0, 80);
    if (!nome || !window.fetch) return Promise.resolve(null);
    if (!memoria.has(nome)) {
      memoria.set(nome, chiedi('it', nome).then(function (r) { return r || chiedi('en', nome); }));
    }
    return memoria.get(nome);
  };
})();
