/* Brain scrolling: dati, ordine del feed, scheda attiva e azioni. brain.js e nuovi.js sono facoltativi. */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var h = U.h;
  var BLOCCO = 8;
  var modo = 'perte';
  var osservatore = null;
  var fermo = window.matchMedia('(prefers-reduced-motion: reduce)');

  var grezzi = window.BRAIN && typeof window.BRAIN === 'object' ? window.BRAIN : {};
  function testo(x) { return typeof x === 'string' ? x : ''; }
  var citazioni = (Array.isArray(grezzi.citazioni) ? grezzi.citazioni : []).filter(function (c) { return c && testo(c.testo); }).map(function (c) {
    return { k: ('c:' + c.testo).slice(0, 200), tipo: 'citazione', testo: c.testo, originale: testo(c.originale), autore: testo(c.autore),
      url: U.linkSicuro(testo(c.url)) || '', video: '', pageId: '', area: testo(c.area), skill: testo(c.skill), quando: testo(c.quando) };
  });
  var video = (Array.isArray(grezzi.video) ? grezzi.video : []).filter(function (v) { return v && /^[\w-]{11}$/.test(testo(v.id)); }).map(function (v) {
    return { k: 'v:' + v.id, tipo: 'video', testo: testo(v.titolo), originale: '', autore: testo(v.canale), verticale: v.verticale === true || /#shorts/i.test(testo(v.titolo)),
      url: 'https://www.youtube.com/watch?v=' + v.id, video: v.id, pageId: '', area: testo(v.area), skill: testo(v.skill), quando: testo(v.quando) };
  });

  /* Ogni passo breve di una pagina è un'idea a sé: così non si ripetono. */
  var idee = null;
  function leIdee() {
    if (idee) return idee;
    idee = [];
    P.dati.pagine.forEach(function (p) {
      var pezzi = [];
      p.paragrafi.forEach(function (t) { U.frasi(t).forEach(function (f) { if (f.length >= 60 && f.length <= 220) pezzi.push(f); }); });
      (pezzi.length ? pezzi : [p.azione]).forEach(function (f) {
        idee.push({ k: 'i:' + p.id + ':' + window.Feed.impronta(f), tipo: 'idea', testo: f, originale: p.titolo,
          autore: p.libro.titolo + ', di ' + p.libro.autore, url: '', video: '', pageId: p.id, area: p.area, skill: p.skill });
      });
    });
    return idee;
  }

  function mieAree() { return P.skillScelte().map(function (id) { return P.skillMap.get(id).area; }); }
  function mio(x) {
    var scelte = P.skillScelte();
    if (x.skill && P.skillMap.has(x.skill)) return scelte.indexOf(x.skill) !== -1;
    return mieAree().indexOf(x.area) !== -1;
  }
  /* i video sono pochi: se le tue skill ne hanno meno di sei, si allarga alle tue aree */
  function mieiVideo() {
    var suoi = video.filter(mio);
    if (suoi.length < 6) { var aree = mieAree(); suoi = video.filter(function (v) { return mio(v) || aree.indexOf(v.area) !== -1; }); }
    return suoi.length ? suoi : video;
  }

  function sorgente() {
    if (modo === 'preferiti') {
      var restanti = P.stato.preferiti.slice();
      return function () { var x = restanti.shift(); return x ? { x: x, nuovo: false } : null; };
    }
    var altri = citazioni.concat(leIdee());
    return window.Feed.alterna({
      elementi: modo === 'tutto' ? altri.concat(video) : altri.filter(mio).concat(mieiVideo()),
      visti: P.stato.visti, esclusi: P.stato.esclusi, interessi: P.stato.interessi,
      seme: P.stato.seme, giorno: P.oggiStr(), adesso: Date.now(), preferenza: P.stato.preferenza
    });
  }

  function reagisci(x, evento) {
    window.Feed.reagisci(P.stato.interessi, x.skill, evento);
    P.salva();
  }

  /* Quanto resti su una scheda dice quanto ti interessa. */
  var davanti = null;
  function entra(el) {
    if (davanti && davanti.el === el) return;
    esce(true);
    davanti = { el: el, da: Date.now() };
    if (el.dato && modo !== 'preferiti') {
      window.Feed.segnaVisto(P.stato.visti, el.dato.k);
      P.salva();
    }
  }
  function esce(scorrendo) {
    if (!davanti) return;
    var x = davanti.el.dato;
    var quanto = Date.now() - davanti.da;
    davanti = null;
    if (!x || modo === 'preferiti' || P.stato.esclusi.indexOf(window.Feed.impronta(x.k)) !== -1) return;
    if (quanto >= 8000) reagisci(x, 'lungo');
    else if (scorrendo && quanto < 1500) reagisci(x, 'saltato');
  }
  // il tempo a schermo spento non conta
  document.addEventListener('visibilitychange', function () { if (davanti) davanti.da = Date.now(); });

  function indice(x) { return P.stato.preferiti.findIndex(function (y) { return y.k === x.k; }); }
  function segnaTasto(el) {
    var b = el.querySelector('.pg-salva');
    var si = indice(el.dato) !== -1;
    b.setAttribute('aria-pressed', String(si));
    b.lastChild.textContent = si ? 'Salvato' : 'Salva';
  }
  function salva(el, anchTogli) {
    var i = indice(el.dato);
    if (i === -1) P.stato.preferiti.unshift(Object.assign({}, el.dato));
    else if (anchTogli) P.stato.preferiti.splice(i, 1);
    else return;
    reagisci(el.dato, i === -1 ? 'salvato' : 'tolto');
    segnaTasto(el);
  }

  function nonMiInteressa(el) {
    var x = el.dato;
    var id = window.Feed.impronta(x.k);
    var dopo = el.nextSibling;
    var rullo = el.parentNode;
    var preferito = indice(x);
    var tolto = preferito === -1 ? null : P.stato.preferiti.splice(preferito, 1)[0];
    P.stato.esclusi.push(id);
    if (P.stato.esclusi.length > window.Feed.MASSIMO_ESCLUSI) P.stato.esclusi.shift();
    reagisci(x, 'no');
    davanti = null;
    window.Filmati.spegni();
    if (osservatore) osservatore.unobserve(el);
    el.classList.remove('pg-attiva');
    el.remove();
    U.avviso('Non te lo mostro più', 'Annulla', function () {
      var i = P.stato.esclusi.indexOf(id);
      if (i !== -1) P.stato.esclusi.splice(i, 1);
      if (tolto) P.stato.preferiti.splice(preferito, 0, tolto);
      reagisci(x, 'annulla');
      rullo.insertBefore(el, dopo && dopo.parentNode === rullo ? dopo : null);
      if (osservatore) osservatore.observe(el);
      el.scrollIntoView({ block: 'nearest' });
    });
  }

  function condividi(x) {
    var corpo = x.tipo === 'citazione' ? '"' + x.testo + '" (' + x.autore + ')' : x.testo + ' (' + x.autore + ')';
    var tutto = corpo + (x.url ? '\n' + x.url : '');
    function copia() { U.copia(tutto).then(function () { U.avviso('Copiato'); }, function () { U.avviso('Non sono riuscito a copiare.'); }); }
    if (!navigator.share) { copia(); return; }
    navigator.share(x.url ? { text: corpo, url: x.url } : { text: corpo }).catch(function (e) {
      if (e && e.name !== 'AbortError') copia();
    });
  }

  function tasto(classe, icona, nome, fai) {
    return h('button', { class: 'pg-tasto ' + classe, type: 'button', onclick: fai }, U.icona(icona), h('span', null, nome));
  }
  function slide(x, nuovo) {
    var el = window.Schede.crea(x, nuovo);
    el.append(h('div', { class: 'pg-lato' },
      tasto('pg-salva', 'salvati', 'Salva', function () { salva(el, true); }),
      tasto('pg-invia', 'condividi', navigator.share ? 'Condividi' : 'Copia', function () { condividi(x); }),
      tasto('pg-no', 'no', 'Non mi interessa', function () { nonMiInteressa(el); })));
    segnaTasto(el);
    return el;
  }

  function avvisoFine() {
    var el = h('article', { class: 'pg-slide', 'data-comp': 'fine' }, h('div', { class: 'pg-scena' }, h('div', { class: 'pg-corpo-slide' },
      h('h2', null, 'Hai visto tutto: domani ne arrivano altri'),
      h('p', null, 'Qui sotto ritrovi quelli visti da più tempo.'))));
    return el;
  }

  var attiva = null;
  var ambiente = null;
  function sfondo(el) {
    if (!ambiente) return;
    ambiente.style.setProperty('--a', el.style.getPropertyValue('--a') || '#4a3ad6');
    ambiente.style.backgroundImage = el.sfondo ? 'url("' + el.sfondo + '")' : '';
  }
  function rendiAttiva(el) {
    if (attiva && attiva !== el) attiva.classList.remove('pg-attiva');
    attiva = el;
    el.classList.add('pg-attiva');
    entra(el);
    window.Filmati.attiva(el);
    var tela = el.querySelector('.pg-tela');
    if (tela) window.Fondi.avvia(tela); else window.Fondi.ferma();
    if (el.dataset.area) U.tinta(el.dataset.area);
    window.Schede.adatta(el);
    sfondo(el);
  }

  /* i fondi delle schede vicine hanno già un fotogramma: mai nere mentre arrivano */
  function prepara(el) {
    window.Schede.adatta(el);
    var tela = el.querySelector('.pg-tela');
    if (tela) window.Fondi.disegna(tela, 3);
  }

  function lascia() {
    esce(false);
    window.Filmati.spegni();
    window.Fondi.ferma();
    if (osservatore) osservatore.disconnect();
    osservatore = null;
    attiva = null;
  }

  U.viste.brain = function () {
    lascia();
    window.Schede.ricomincia();
    var rullo = h('div', { class: 'pg-rullo', tabindex: '0', role: 'feed', 'aria-label': 'Brain scrolling' });
    var prossima = sorgente();
    function carica() {
      var nuove = [];
      for (var i = 0; i < BLOCCO; i += 1) {
        var v = prossima();
        if (!v) break;
        var el = v.fine ? avvisoFine() : slide(v.x, v.nuovo);
        el.dopoRitratto = (function (s) { return function () { if (s === attiva) rendiAttiva(s); else if (s.isConnected) prepara(s); }; })(el);
        rullo.append(el);
        nuove.push(el);
        if (osservatore) osservatore.observe(el);
      }
      requestAnimationFrame(function () { nuove.forEach(prepara); });
    }
    if (window.IntersectionObserver) {
      osservatore = new IntersectionObserver(function (voci) {
        voci.forEach(function (v) {
          if (v.intersectionRatio < 0.6 || !v.target.isConnected) return;
          rendiAttiva(v.target);
          if (v.target.nextElementSibling === null || v.target.nextElementSibling.nextElementSibling === null) carica();
        });
      }, { root: rullo, threshold: [0.6] });
    }
    carica();

    var muovi = window.Moto.scorrimento(rullo);
    window.Moto.tocchi(rullo, function (el) { salva(el, false); });
    window.Moto.copertine(rullo, function () { return attiva; });
    requestAnimationFrame(muovi);

    function passo(verso) {
      var alto = rullo.clientHeight;
      rullo.scrollTo({ top: (Math.round(rullo.scrollTop / alto) + verso) * alto, behavior: fermo.matches ? 'auto' : 'smooth' });
    }
    rullo.addEventListener('keydown', function (e) {
      var verso = e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' ? -1 : 0;
      if (verso) { e.preventDefault(); passo(verso); }
    });

    if (!rullo.firstChild) {
      rullo.append(h('div', { class: 'pg-vuoto' }, h('p', null, modo === 'preferiti'
        ? 'Non hai ancora preferiti. Tocca due volte una scheda del feed, o "Salva".'
        : 'Per le tue skill non c\'è ancora nulla. Prova "Tutto".')));
    }

    var filtri = [['perte', 'Per te'], ['tutto', 'Tutto'], ['preferiti', 'Preferiti']].map(function (v) {
      return h('button', { type: 'button', 'aria-pressed': String(modo === v[0]), 'data-fk': 'feed-' + v[0],
        onclick: function () { modo = v[0]; window.App.ridisegna(); } }, v[1]);
    });
    ambiente = h('div', { class: 'pg-ambiente', 'aria-hidden': 'true' });

    return h('section', { class: 'pg-reel' + (fermo.matches || !window.IntersectionObserver ? '' : ' anima') },
      h('h1', { class: 'pg-nascosto' }, 'Brain scrolling'),
      ambiente,
      h('div', { class: 'pg-colonna' },
        h('div', { class: 'pg-reel-filtri', role: 'group', 'aria-label': 'Cosa vedere' }, filtri),
        rullo),
      h('div', { class: 'pg-frecce' },
        h('button', { class: 'pg-strumento', type: 'button', onclick: function () { passo(-1); } }, 'Su'),
        h('button', { class: 'pg-strumento', type: 'button', onclick: function () { passo(1); } }, 'Giù')));
  };

  U.brain = { lascia: lascia };
})();
