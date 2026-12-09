/* Mappa concettuale e grafici, in HTML e SVG, senza librerie. Solo testo, mai HTML dai dati. */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var h = U.h;
  var NS = 'http://www.w3.org/2000/svg';
  var conta = 0;

  function s(tag, attributi) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attributi || {}).forEach(function (k) { el.setAttribute(k, attributi[k]); });
    return el;
  }
  function numero(v, unita) {
    var u = typeof unita === 'string' ? unita : '';
    return v.toLocaleString('it-IT') + (u === '%' ? '%' : u ? ' ' + u : '');
  }

  U.mappa = function (p) {
    var m = p.mappa;
    if (!m || !m.centro || !Array.isArray(m.rami) || !m.rami.length) return null;
    var rami = h('ul', { class: 'pg-rami' }, m.rami.map(function (r) {
      return h('li', { class: 'pg-ramo' },
        h('strong', null, r.nome),
        h('ul', null, (r.punti || []).map(function (x) { return h('li', null, x); })));
    }));
    rami.style.setProperty('--n', String(m.rami.length));
    var el = h('details', { class: 'pg-mappa', open: !P.stato.mappaChiusa },
      h('summary', null, h('h2', null, 'La mappa')),
      h('div', { class: 'pg-albero' }, h('p', { class: 'pg-centro' }, m.centro), rami));
    el.addEventListener('toggle', function () {
      if (!el.isConnected) return;
      P.stato.mappaChiusa = !el.open;
      P.salva();
    });
    return el;
  };

  function barre(g) {
    var max = Math.max.apply(null, g.voci.map(function (v) { return Math.abs(v.valore); })) || 1;
    return h('ul', { class: 'pg-barre' }, g.voci.map(function (v) {
      var piena = h('i');
      piena.style.width = Math.max(2, Math.abs(v.valore) / max * 100) + '%';
      return h('li', null,
        h('div', { class: 'pg-barre-testa' }, h('span', null, v.etichetta), h('strong', null, numero(v.valore, g.unita))),
        h('div', { class: 'pg-barre-pista', 'aria-hidden': 'true' }, piena));
    }));
  }

  /* Ogni fetta ha un colore E una trama diversa, più il suo numero. */
  function trame(defs, base) {
    var stili = [
      ['var(--fetta-scura)', null],
      ['var(--tinta)', 'M-2 2l4-4M0 10l10-10M8 12l4-4'],
      ['var(--fetta-chiara)', 'M3 3h.1M8 8h.1'],
      ['var(--tinta)', 'M0 5h10'],
      ['var(--fetta-chiara)', 'M0 0l10 10M10 0L0 10'],
      ['var(--fetta-scura)', 'M5 0v10']
    ];
    return stili.map(function (st, i) {
      var id = base + '-' + i;
      var pat = s('pattern', { id: id, width: '10', height: '10', patternUnits: 'userSpaceOnUse' });
      var fondo = s('rect', { width: '10', height: '10' });
      fondo.style.fill = st[0];
      pat.append(fondo);
      if (st[1]) {
        var linea = s('path', { d: st[1], 'stroke-width': i === 2 ? '3' : '2', 'stroke-linecap': 'round', fill: 'none' });
        linea.style.stroke = i === 5 ? 'var(--fetta-chiara)' : 'var(--fetta-segno)';
        pat.append(linea);
      }
      defs.append(pat);
      return 'url(#' + id + ')';
    });
  }

  function ciambella(g) {
    var totale = g.voci.reduce(function (t, v) { return t + v.valore; }, 0) || 1;
    var svg = s('svg', { viewBox: '0 0 200 200', class: 'pg-ciambella', 'aria-hidden': 'true' });
    var defs = s('defs');
    svg.append(defs);
    conta += 1;
    var riempi = trame(defs, 'pg-trama-' + conta);
    var giro = 2 * Math.PI * 70;
    var fatto = 0;
    var numeri = [];
    g.voci.forEach(function (v, i) {
      var quota = v.valore / totale;
      var c = s('circle', {
        cx: '100', cy: '100', r: '70', fill: 'none', 'stroke-width': '46',
        'stroke-dasharray': Math.max(0, quota * giro - 3) + ' ' + giro,
        'stroke-dashoffset': String(-fatto * giro), transform: 'rotate(-90 100 100)'
      });
      c.style.stroke = riempi[i % riempi.length];
      svg.append(c);
      var angolo = (fatto + quota / 2) * 2 * Math.PI - Math.PI / 2;
      var x = 100 + 70 * Math.cos(angolo);
      var y = 100 + 70 * Math.sin(angolo);
      var bollo = s('circle', { cx: x, cy: y, r: '12', class: 'pg-bollo' });
      var n = s('text', { x: x, y: y, class: 'pg-bollo-n', 'text-anchor': 'middle', 'dominant-baseline': 'central' });
      n.textContent = String(i + 1);
      numeri.push(bollo, n);
      fatto += quota;
    });
    numeri.forEach(function (n) { svg.append(n); });

    var legenda = h('ol', { class: 'pg-legenda' }, g.voci.map(function (v, i) {
      var campione = s('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' });
      var q = s('rect', { width: '20', height: '20', rx: '4' });
      q.style.fill = riempi[i % riempi.length];
      campione.append(q);
      return h('li', null, campione, h('span', null, (i + 1) + '. ' + v.etichetta + ': ', h('strong', null, numero(v.valore, g.unita || '%'))));
    }));
    return h('div', { class: 'pg-torta' }, svg, legenda);
  }

  function passi(g) {
    return h('ol', { class: 'pg-passi' }, g.voci.map(function (v) { return h('li', null, v.etichetta); }));
  }

  U.grafico = function (p) {
    var g = p.grafico;
    if (!g || !Array.isArray(g.voci) || !g.voci.length) return null;
    if (g.tipo !== 'passi' && !g.voci.every(function (v) { return Number.isFinite(v.valore); })) return null;
    var disegno = g.tipo === 'barre' ? barre(g) : g.tipo === 'ciambella' ? ciambella(g) : g.tipo === 'passi' ? passi(g) : null;
    if (!disegno) return null;
    return h('figure', { class: 'pg-grafico' }, h('figcaption', null, g.titolo || ''), disegno);
  };
})();
