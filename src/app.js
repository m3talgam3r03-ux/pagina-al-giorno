/* Navigazione, barra, transizioni, preferenze di lettura, service worker. */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var h = U.h;
  var main = document.getElementById('pg-main');
  var barra = document.getElementById('pg-barra');
  var nav = document.getElementById('pg-nav');
  var fermo = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ultimaPagina = null;
  var giornoMostrato = P.oggiStr();

  function preferenze() {
    document.documentElement.dataset.tema = P.stato.tema;
    document.documentElement.dataset.facile = P.stato.facile ? 'si' : 'no';
    document.documentElement.dataset.concentra = P.stato.concentrazione ? 'si' : 'no';
    document.documentElement.style.setProperty('--scala', String(P.stato.testo));
  }
  function testo(verso) {
    P.stato.testo = Math.round(Math.min(1.5, Math.max(0.85, P.stato.testo + verso * 0.1)) * 100) / 100;
    P.salva();
    preferenze();
  }
  function tema() {
    P.stato.tema = P.stato.tema === 'notte' ? 'carta' : 'notte';
    P.salva();
    preferenze();
  }

  function commuta(nome) {
    P.stato[nome] = !P.stato[nome];
    P.salva();
    preferenze();
    ridisegna();
  }

  function rotta() {
    var pezzi = location.hash.replace(/^#\/?/, '').split('/');
    var id = '';
    try { id = decodeURIComponent(pezzi[1] || ''); } catch (e) { id = ''; }
    var nome = pezzi[0] || 'oggi';
    if (nome === 'pagina' || nome === 'approfondisci') {
      var p = P.perId.get(id);
      if (!p) return { nome: 'oggi' };
      return { nome: nome, pagina: p };
    }
    if (['avvio', 'questionario', 'oggi', 'brain', 'salvati', 'crescita', 'libri', 'impostazioni'].indexOf(nome) === -1) nome = 'oggi';
    if (!P.skillScelte().length && nome !== 'impostazioni') nome = 'questionario';
    return { nome: nome };
  }

  function disegnaCornice(r) {
    var primo = !P.skillScelte().length;
    var leggo = !!r.pagina;
    document.body.classList.toggle('pg-primo', primo);
    document.body.classList.toggle('pg-su-brain', r.nome === 'brain');
    document.body.classList.toggle('pg-quest', r.nome === 'questionario');
    var destra;
    if (leggo) {
      destra = [
        h('button', { class: 'pg-strumento', type: 'button', 'aria-label': 'A- testo più piccolo', 'data-fk': 'a-meno', onclick: function () { testo(-1); } }, 'A-'),
        h('button', { class: 'pg-strumento', type: 'button', 'aria-label': 'A+ testo più grande', 'data-fk': 'a-piu', onclick: function () { testo(1); } }, 'A+'),
        h('button', { class: 'pg-strumento', type: 'button', 'aria-label': 'Foglio chiaro o scuro', 'data-fk': 'foglio', onclick: tema }, 'Foglio'),
        h('button', { class: 'pg-strumento', type: 'button', 'aria-label': 'Facile: lettura facile', 'aria-pressed': String(P.stato.facile), 'data-fk': 'facile', onclick: function () { commuta('facile'); } }, 'Facile')
      ];
    } else {
      destra = [h('a', { class: 'pg-strumento', href: '#/impostazioni', 'aria-label': 'Impostazioni' }, U.icona('impostazioni'))];
    }
    barra.replaceChildren(
      leggo ? h('a', { class: 'pg-strumento', href: r.nome === 'approfondisci' ? '#/pagina/' + encodeURIComponent(r.pagina.id) : '#/oggi' }, 'Indietro')
        : h('a', { class: 'pg-marchio', href: '#/oggi' }, 'Pagina'),
      h('div', { class: 'pg-barra-azioni' }, destra));

    var attiva = leggo ? 'oggi' : r.nome;
    nav.replaceChildren.apply(nav, [['oggi', 'Oggi'], ['brain', 'Brain scrolling'], ['salvati', 'Salvati'], ['crescita', 'Crescita'], ['libri', 'Libri']].map(function (v) {
      return h('a', { href: '#/' + v[0], 'aria-current': attiva === v[0] ? 'page' : null }, U.icona(v[0]), v[1]);
    }));
    document.title = r.pagina ? r.pagina.titolo + ' | Pagina' : 'Pagina';
  }

  function costruisci(r) {
    if (r.nome === 'libri') return U.viste.libri();
    if (r.pagina) return U.viste[r.nome](r.pagina);
    if (r.nome !== 'oggi') U.tinta(null);
    return U.viste[r.nome]();
  }

  function progresso() {
    var b = document.querySelector('.pg-progresso');
    if (!b) return;
    var tot = document.documentElement.scrollHeight - window.innerHeight;
    b.style.transform = 'scaleX(' + (tot > 0 ? Math.min(1, window.scrollY / tot) : 0) + ')';
  }

  function monta(r, nuova) {
    disegnaCornice(r);
    var el = costruisci(r);
    if (nuova) el.classList.add('pg-entra');
    var pezzi = [el];
    if (r.pagina) pezzi.unshift(h('div', { class: 'pg-progresso', 'aria-hidden': 'true' }));
    if (!P.memoriaOk) pezzi.unshift(h('p', { class: 'pg-vista' }, 'Il browser non permette di salvare: i dati si perdono alla chiusura.'));
    main.replaceChildren.apply(main, pezzi);
    U.voce.segna();
    progresso();
  }

  function vai() {
    var r = rotta();
    giornoMostrato = P.oggiStr();
    U.voce.lascia();
    U.brain.lascia();
    document.getElementById('pg-avviso').replaceChildren();
    var usaTransizione = document.startViewTransition && !fermo.matches && main.firstChild;
    function scambia() {
      monta(r, !usaTransizione);
      window.scrollTo(0, 0);
      // tornando a Oggi la copertina da cui venivi si richiude al suo posto
      if (r.nome === 'oggi' && ultimaPagina) {
        var c = Array.from(main.querySelectorAll('.pg-copertina')).find(function (x) { return x.dataset.pagina === ultimaPagina; });
        if (c) c.style.viewTransitionName = 'copertina';
      }
      if (r.pagina) ultimaPagina = r.pagina.id;
    }
    function pulisciNomi() {
      main.querySelectorAll('.pg-copertina').forEach(function (c) { c.style.viewTransitionName = ''; });
    }
    if (usaTransizione) {
      var t = document.startViewTransition(scambia);
      t.ready.catch(function () {});
      t.finished.then(pulisciNomi, pulisciNomi);
    } else scambia();
  }

  /* Stessa schermata, dati nuovi: tengo posizione e fuoco. */
  function ridisegna() {
    var y = window.scrollY;
    var fk = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fk : null;
    monta(rotta(), false);
    window.scrollTo(0, y);
    if (fk) {
      var el = Array.from(document.querySelectorAll('[data-fk]')).find(function (x) { return x.dataset.fk === fk; });
      if (el && !el.disabled) el.focus({ preventScroll: true });
    }
  }

  window.App = { ridisegna: ridisegna, preferenze: preferenze, testo: testo, tema: tema, commuta: commuta };

  document.querySelector('.pg-salta').addEventListener('click', function (e) { e.preventDefault(); main.focus(); });
  window.addEventListener('hashchange', vai);
  window.addEventListener('scroll', progresso, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && giornoMostrato !== P.oggiStr()) vai();
  });

  preferenze();
  vai();

  if (/^https?:$/.test(location.protocol)) {
    document.head.append(h('link', { rel: 'manifest', href: 'manifest.webmanifest' }));
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
