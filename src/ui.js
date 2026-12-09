/* Attrezzi comuni: creazione di elementi (solo testo, mai HTML), icone, tinte, avvisi. */
(function () {
  'use strict';

  var TINTE = { business: '#f2b441', crescita: '#a79dff', salute: '#56d1a7', sport: '#ff8069' };
  var DI_RISERVA = ['#6cc4f5', '#f49ac1', '#c9d65c'];

  function h(tag, attributi) {
    var el = document.createElement(tag);
    Object.keys(attributi || {}).forEach(function (k) {
      var v = attributi[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    Array.prototype.slice.call(arguments, 2).flat(Infinity).forEach(function (f) {
      if (f === null || f === undefined || f === false) return;
      el.append(f instanceof Node ? f : String(f));
    });
    return el;
  }

  var DISEGNI = {
    brain: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM10 9l5 3-5 3z',
    condividi: 'M12 3v12M7 8l5-5 5 5M5 13v7h14v-7',
    play: 'M8 5l11 7-11 7z',
    no: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM6 6l12 12',
    oggi: 'M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2zM4 19a2 2 0 0 1 2-2h13',
    salvati: 'M6 3h12v18l-6-4-6 4z',
    crescita: 'M4 20V13M10 20V9M16 20V12M22 20V4',
    libri: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
    impostazioni: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6'
  };
  function icona(nome) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(ns, 'path');
    p.setAttribute('d', DISEGNI[nome]);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '2');
    p.setAttribute('stroke-linejoin', 'round');
    p.setAttribute('stroke-linecap', 'round');
    svg.append(p);
    return svg;
  }

  function colore(area) {
    if (TINTE[area]) return TINTE[area];
    var n = String(area).split('').reduce(function (s, c) { return s + c.charCodeAt(0); }, 0);
    return DI_RISERVA[n % DI_RISERVA.length];
  }
  function tinta(area) { document.documentElement.style.setProperty('--tinta', colore(area || 'crescita')); }
  function eSalute(area) { return area === 'salute' || area === 'sport'; }
  function notaSalute() { return h('p', { class: 'pg-nota-salute' }, 'Informazioni generali, non consigli medici.'); }

  var timer = null;
  function avviso(testo, azione, esegui) {
    var box = document.getElementById('pg-avviso');
    clearTimeout(timer);
    var dentro = h('div', null, h('span', null, testo));
    if (azione) dentro.append(h('button', { class: 'pg-link', type: 'button', onclick: function () { box.replaceChildren(); esegui(); } }, azione));
    box.replaceChildren(dentro);
    timer = setTimeout(function () { box.replaceChildren(); }, azione ? 6000 : 2800);
  }

  function copia(testo) {
    function aMano() {
      var t = h('textarea', { 'aria-hidden': 'true' });
      t.value = testo;
      t.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.append(t);
      t.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      t.remove();
      return ok ? Promise.resolve() : Promise.reject(new Error('copia'));
    }
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(testo).catch(aMano);
    return aMano();
  }

  function dataLunga() {
    return new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  }
  function linkSicuro(url) { return /^https?:\/\//i.test(url || '') ? url : null; }

  window.UI = {
    h: h, icona: icona, colore: colore, tinta: tinta, eSalute: eSalute, notaSalute: notaSalute,
    avviso: avviso, copia: copia, dataLunga: dataLunga, linkSicuro: linkSicuro,
    viste: {}
  };
})();
