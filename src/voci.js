/* Scelta della voce: tutte le voci italiane del dispositivo, le migliori per prime. */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var h = U.h;
  var MIGLIORI = [/natural/i, /neural/i, /premium/i, /enhanced|migliorata/i, /online/i, /google/i];
  var CAMPIONE = 'Ciao. Con questa voce ti leggo le pagine. Faccio una breve pausa tra una frase e l\'altra.';
  var prova = null;

  function punteggio(v) {
    return MIGLIORI.reduce(function (tot, re, i) { return tot + (re.test(v.name) ? MIGLIORI.length - i : 0); }, 0);
  }
  function elenco() {
    if (!window.speechSynthesis) return [];
    return window.speechSynthesis.getVoices()
      .filter(function (v) { return /^it([-_]|$)/i.test(v.lang); })
      .sort(function (a, b) { return punteggio(b) - punteggio(a) || a.name.localeCompare(b.name); });
  }
  function id(v) { return v.voiceURI || v.name; }

  /* La voce scelta, oppure la migliore disponibile. */
  function scelta() {
    var tutte = elenco();
    return tutte.find(function (v) { return id(v) === P.stato.voce; }) || tutte[0] || null;
  }

  function prepara(testo) {
    var u = new window.SpeechSynthesisUtterance(testo);
    var v = scelta();
    u.lang = v ? v.lang : 'it-IT';
    if (v) u.voice = v;
    u.rate = P.stato.velocita;
    return u;
  }

  function riempi(select) {
    var tutte = elenco();
    select.replaceChildren.apply(select, tutte.length
      ? tutte.map(function (v) { return h('option', { value: id(v) }, v.name + (punteggio(v) ? ' (qualità alta)' : '')); })
      : [h('option', { value: '' }, 'Voce italiana del dispositivo')]);
    var v = scelta();
    select.value = v ? id(v) : '';
  }

  function nota(el) {
    var tutte = elenco();
    var testo = '';
    if (!tutte.length) testo = 'Il browser non ha ancora elencato voci italiane. La qualità dipende dalle voci installate sul dispositivo.';
    else if (!tutte.some(punteggio)) testo = 'Su questo dispositivo ci sono solo voci base. La qualità dipende dalle voci installate: puoi aggiungerne di migliori dalle impostazioni di sistema, alla voce sintesi vocale.';
    el.textContent = testo;
    el.hidden = !testo;
  }

  /* dopo: cosa fare quando la voce cambia mentre si sta leggendo */
  function selettore(dopo) {
    var select = h('select', { 'data-voci': true, 'aria-label': 'Voce', onchange: function (e) {
      P.stato.voce = e.target.value;
      P.salva();
      if (dopo) dopo();
    } });
    var riga = h('p', { class: 'pg-nota-voce', 'data-nota-voci': true });
    riempi(select);
    nota(riga);
    return h('div', { class: 'pg-selettore-voce' },
      h('div', { class: 'pg-voce-riga' }, select,
        h('button', { class: 'pg-btn pg-btn-piccolo', type: 'button', onclick: function () {
          if (U.voce.inCorso()) U.voce.stop();
          window.speechSynthesis.cancel();
          prova = prepara(CAMPIONE);
          prova.onerror = function (e) {
            if (e.error !== 'interrupted' && e.error !== 'canceled') U.avviso('Questa voce non parte. Se è online, serve la connessione.');
          };
          window.speechSynthesis.speak(prova);
        } }, 'Prova')),
      riga);
  }

  // molti browser caricano le voci dopo la pagina
  if (window.speechSynthesis && window.speechSynthesis.addEventListener) {
    window.speechSynthesis.addEventListener('voiceschanged', function () {
      document.querySelectorAll('select[data-voci]').forEach(riempi);
      document.querySelectorAll('[data-nota-voci]').forEach(nota);
    });
  }

  U.voci = { elenco: elenco, scelta: scelta, prepara: prepara, selettore: selettore, punteggio: punteggio };
})();
