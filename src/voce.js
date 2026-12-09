/* Testo a blocchi brevi, riga guida e lettura a voce. */
(function () {
  'use strict';
  var U = window.UI;
  var h = U.h;

  /* Spezza solo dopo . ! ? seguiti da spazio e maiuscola; le iniziali dei nomi restano unite. */
  function singole(testo) {
    var pezzi = String(testo)
      .replace(/([.!?])\s+(?=[A-ZÀ-ÖØ-Þ])/g, '$1\u0000')
      .split('\u0000');
    var intere = [];
    pezzi.forEach(function (f) {
      var prima = intere[intere.length - 1];
      if (prima && /(^|\s)([A-Z]|Dr|Prof|St)\.$/.test(prima)) intere[intere.length - 1] = prima + ' ' + f;
      else intere.push(f);
    });
    return intere;
  }

  /* Blocchi da una o due frasi brevi. */
  function frasi(testo) {
    var intere = singole(testo);
    var blocchi = [];
    for (var i = 0; i < intere.length; i += 1) {
      if (i + 1 < intere.length && intere[i].length + intere[i + 1].length <= 150) {
        blocchi.push(intere[i] + ' ' + intere[i + 1]);
        i += 1;
      } else blocchi.push(intere[i]);
    }
    return blocchi;
  }

  var guida = null;      // blocco toccato dal lettore
  var coda = [];         // blocchi da leggere ad alta voce
  var indice = 0;
  var inPausa = false;
  var giro = 0;
  var attesa = null;
  var ultima = null;     // tengo il riferimento: alcuni browser perdono l'evento di fine

  function trova(chiave) {
    return Array.from(document.querySelectorAll('[data-frase]')).find(function (x) { return x.dataset.frase === chiave; }) || null;
  }

  /* Riapplica le evidenze dopo che la schermata è stata ridisegnata. */
  function segna() {
    document.querySelectorAll('.pg-frase.guida, .pg-frase.parlata').forEach(function (x) { x.classList.remove('guida', 'parlata'); });
    var g = guida && trova(guida);
    if (g) g.classList.add('guida');
    var v = coda[indice] && trova(coda[indice].chiave);
    if (v) v.classList.add('parlata');
    var foglio = document.querySelector('.pg-foglio');
    if (foglio) foglio.classList.toggle('con-guida', !!(g || v));
  }

  function tocca(chiave) {
    guida = guida === chiave ? null : chiave;
    segna();
  }

  /* Paragrafo come testo continuo, diviso in blocchi. */
  function testo(p, nome, contenuto) {
    var concentra = window.Pagina.stato.concentrazione;
    var el = h('p', { class: 'pg-testo' });
    frasi(contenuto).forEach(function (f, k) {
      var chiave = p.id + '/' + nome + '/' + k;
      if (k) el.append(' ');
      el.append(h('span', {
        class: 'pg-frase', 'data-frase': chiave, tabindex: concentra ? '0' : null,
        onclick: function () { tocca(chiave); },
        onkeydown: function (e) { if (e.key === 'Enter') tocca(chiave); }
      }, f));
    });
    return el;
  }

  function voci() { return window.speechSynthesis ? window.speechSynthesis.getVoices() : []; }
  function disponibile() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
    var v = voci();
    return !v.length || v.some(function (x) { return /^it/i.test(x.lang); });
  }

  function pannello() {
    var box = document.getElementById('pg-voce');
    if (!coda.length) {
      if (box) box.remove();
      document.body.classList.remove('pg-ascolto');
      return;
    }
    if (!box) {
      box = h('div', { id: 'pg-voce', class: 'pg-voce-barra', role: 'group', 'aria-label': 'Lettura a voce' });
      document.body.append(box);
    }
    var aperto = !!box.querySelector('details[open]');
    document.body.classList.add('pg-ascolto');
    var velocita = h('select', { 'aria-label': 'Velocità della voce', onchange: function (e) {
      window.Pagina.stato.velocita = Number(e.target.value);
      window.Pagina.salva();
      if (!inPausa) parla();
    } }, [[0.7, 'Lenta'], [0.85, 'Calma'], [1, 'Normale'], [1.2, 'Veloce']].map(function (v) {
      return h('option', { value: String(v[0]) }, v[1]);
    }));
    velocita.value = String(window.Pagina.stato.velocita);
    box.replaceChildren(
      h('button', { class: 'pg-btn pg-btn-piccolo pg-btn-pieno', type: 'button', onclick: pausa }, inPausa ? 'Riprendi' : 'Pausa'),
      h('button', { class: 'pg-btn pg-btn-piccolo', type: 'button', onclick: stop }, 'Stop'),
      velocita,
      h('details', { class: 'pg-voce-scelta', open: aperto }, h('summary', null, 'Cambia voce'),
        U.voci.selettore(function () { if (!inPausa) parla(); })));
  }

  function parla() {
    var mio = ++giro;
    clearTimeout(attesa);
    window.speechSynthesis.cancel();
    if (!coda[indice]) { stop(); return; }
    var u = U.voci.prepara(coda[indice].testo);
    ultima = u;
    u.onend = function () {
      if (mio !== giro) return;
      var pausaDopo = coda[indice].pausa;
      indice += 1;
      attesa = setTimeout(function () { if (mio === giro) parla(); }, pausaDopo);
    };
    u.onerror = function () {
      if (mio !== giro) return;
      stop();
      U.avviso('La voce non è partita. Prova a sceglierne un\'altra nelle Impostazioni.');
    };
    window.speechSynthesis.speak(u);
    segna();
    var el = trova(coda[indice].chiave);
    if (el) el.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  /* parti: [[nome, testo], ...] con gli stessi nomi usati da testo() */
  function leggi(p, parti) {
    coda = [];
    parti.forEach(function (parte) {
      var blocchi = frasi(parte[1]);
      blocchi.forEach(function (blocco, k) {
        var sue = singole(blocco);
        sue.forEach(function (f, j) {
          // pausa più lunga alla fine del paragrafo
          var fine = k === blocchi.length - 1 && j === sue.length - 1;
          coda.push({ chiave: p.id + '/' + parte[0] + '/' + k, testo: f, pausa: fine ? 650 : 160 });
        });
      });
    });
    indice = 0;
    inPausa = false;
    pannello();
    parla();
  }

  // la pausa ripete il blocco da capo: pause() non funziona su tutti i telefoni
  function pausa() {
    inPausa = !inPausa;
    if (inPausa) { giro += 1; clearTimeout(attesa); window.speechSynthesis.cancel(); }
    else parla();
    pannello();
  }

  function stop() {
    var attiva = coda.length;
    giro += 1;
    clearTimeout(attesa);
    coda = [];
    indice = 0;
    inPausa = false;
    if (attiva && window.speechSynthesis) window.speechSynthesis.cancel();
    pannello();
    segna();
  }

  function lascia() { stop(); guida = null; }

  window.addEventListener('pagehide', stop);
  if (window.speechSynthesis && window.speechSynthesis.addEventListener) {
    var prima = disponibile();
    window.speechSynthesis.addEventListener('voiceschanged', function () {
      if (disponibile() !== prima) {
        prima = disponibile();
        if (window.App && document.querySelector('.pg-foglio')) window.App.ridisegna();
      }
    });
  }

  U.frasi = frasi;
  U.voce = { testo: testo, leggi: leggi, stop: stop, lascia: lascia, segna: segna, disponibile: disponibile, inCorso: function () { return coda.length > 0; } };
})();
