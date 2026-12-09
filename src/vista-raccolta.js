/* Salvati, Crescita, Impostazioni (con backup). */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var h = U.h;
  var filtro = { skill: '', testo: '' };

  U.viste.salvati = function () {
    var elenco = h('div');
    var presenti = Array.from(new Set(P.stato.salvati.map(function (s) { return s.skill; })));
    if (presenti.indexOf(filtro.skill) === -1) filtro.skill = '';

    function nomeSkill(id) { return P.skillMap.has(id) ? P.skillMap.get(id).nome : id; }

    function voce(s) {
      var p = P.perId.get(s.pageId);
      var campo = h('textarea', { rows: '2', oninput: function (e) { s.nota = e.target.value; P.salva(); } });
      campo.value = s.nota;
      var el = h('article', { class: 'pg-voce' },
        h('div', { class: 'pg-voce-testa' },
          p ? U.copertinaLibro(p.libro, 'piccola', true) : null,
          h('div', null,
            h('h3', null, s.titolo),
            h('p', { class: 'pg-tenue' }, (s.zona ? 'Paragrafo' : 'Pagina intera') + ', ' + nomeSkill(s.skill) + (p ? ', da ' + p.libro.titolo : '')))),
        s.testo ? h('blockquote', null, U.frasi(s.testo).map(function (f) { return [h('span', { class: 'pg-blocchetto' }, f), ' ']; })) : null,
        h('label', null, 'La tua nota', campo),
        h('div', { class: 'pg-fila' },
          p ? h('a', { class: 'pg-btn pg-btn-piccolo', href: (s.zona === 'a' ? '#/approfondisci/' : '#/pagina/') + encodeURIComponent(p.id) }, 'Apri') : h('span', { class: 'pg-tenue' }, 'La pagina non è più disponibile.'),
          h('button', {
            class: 'pg-link', type: 'button', onclick: function () {
              var i = P.rimuoviSalvato(s);
              window.App.ridisegna();
              U.avviso('Rimosso dai salvati', 'Annulla', function () { P.ripristinaSalvato(s, i); window.App.ridisegna(); });
            }
          }, 'Rimuovi')));
      el.style.setProperty('--suo', U.colore(p ? p.area : ''));
      return el;
    }

    function disegna() {
      var q = filtro.testo.trim().toLowerCase();
      var voci = P.stato.salvati.filter(function (s) {
        if (filtro.skill && s.skill !== filtro.skill) return false;
        var p = P.perId.get(s.pageId);
        return !q || [s.titolo, s.testo, s.nota, p ? p.libro.titolo + ' ' + p.libro.autore : ''].join(' ').toLowerCase().indexOf(q) !== -1;
      });
      if (!P.stato.salvati.length) {
        elenco.replaceChildren(h('div', { class: 'pg-vuoto' },
          h('p', null, 'Non hai ancora salvato nulla. Mentre leggi, tocca "Salva paragrafo" o "Salva la pagina".'),
          h('a', { class: 'pg-btn pg-btn-pieno', href: '#/oggi' }, 'Vai alle pagine di oggi')));
      } else if (!voci.length) {
        elenco.replaceChildren(h('p', { class: 'pg-vuoto' }, 'Nessun salvato corrisponde alla ricerca.'));
      } else elenco.replaceChildren.apply(elenco, voci.map(voce));
    }

    var scelta = h('select', { onchange: function (e) { filtro.skill = e.target.value; disegna(); } },
      h('option', { value: '' }, 'Tutte le skill'),
      presenti.map(function (id) { return h('option', { value: id }, nomeSkill(id)); }));
    scelta.value = filtro.skill;
    var cerca = h('input', { type: 'search', placeholder: 'Parola, titolo, autore', oninput: function (e) { filtro.testo = e.target.value; disegna(); } });
    cerca.value = filtro.testo;
    disegna();

    return h('section', { class: 'pg-vista' },
      h('h1', null, 'Salvati'),
      h('p', { class: 'pg-intro' }, 'Le pagine e i paragrafi che tieni.'),
      P.stato.salvati.length ? h('div', { class: 'pg-filtri' }, h('label', null, 'Skill', scelta), h('label', null, 'Cerca', cerca)) : null,
      elenco);
  };

  U.viste.crescita = function () {
    var n = P.giorniDiFila();
    return h('section', { class: 'pg-vista' },
      h('h1', null, 'Crescita'),
      h('div', { class: 'pg-fila-giorni' }, h('b', null, String(n)), h('span', null, n === 1 ? 'giorno di fila' : 'giorni di fila')),
      P.stato.obiettivo ? h('div', { class: 'pg-blocco pg-obiettivo' }, h('h2', null, 'Il tuo obiettivo'), h('p', null, P.stato.obiettivo)) : null,
      P.skillScelte().map(function (id) {
        var s = P.skillMap.get(id);
        var tutte = P.pagineDi(id);
        var lette = tutte.filter(function (p) { return P.stato.lette[p.id]; }).length;
        var perc = tutte.length ? Math.round(lette / tutte.length * 100) : 0;
        var barra = h('i');
        barra.style.width = perc + '%';
        var el = h('div', { class: 'pg-skill' },
          h('div', { class: 'pg-skill-testa' }, h('h2', null, s.nome), h('strong', null, 'Livello ' + P.LIVELLI[P.livello(id)])),
          h('div', { class: 'pg-barretta', role: 'progressbar', 'aria-label': 'Pagine lette di ' + s.nome, 'aria-valuenow': String(perc), 'aria-valuemin': '0', 'aria-valuemax': '100' }, barra),
          h('p', { class: 'pg-tenue' }, lette + ' di ' + tutte.length + (tutte.length === 1 ? ' pagina letta' : ' pagine lette')));
        el.style.setProperty('--suo', U.colore(s.area));
        return el;
      }),
      U.ripasso.conto(),
      h('div', { class: 'pg-blocco' },
        h('p', null, 'Il livello sale quando finisci le pagine del tuo, o quando dici che una era troppo facile.'),
        h('a', { class: 'pg-btn', href: '#/avvio' }, 'Cambia skill')));
  };

  U.viste.impostazioni = function () {
    return h('section', { class: 'pg-vista' },
      h('h1', null, 'Impostazioni'),
      h('div', { class: 'pg-blocco' }, h('h2', null, 'Cosa vuoi migliorare'),
        h('p', null, 'Poche domande per scegliere cosa ti proponiamo. Le risposte restano sul tuo telefono.'),
        h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'rifai-q', onclick: function () { P.rifaiQuestionario(); location.hash = '#/questionario'; } }, 'Rifai il questionario')),
      h('div', { class: 'pg-blocco' }, h('h2', null, 'Cosa leggi'),
        h('p', null, 'Skill e numero di pagine al giorno.'),
        h('a', { class: 'pg-btn', href: '#/avvio' }, 'Cambia skill e ritmo')),
      h('div', { class: 'pg-blocco' }, h('h2', null, 'Lettura'),
        h('p', null, 'Dimensione del testo ' + Math.round(P.stato.testo * 100) + '%.'),
        h('div', { class: 'pg-segmenti' },
          h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'meno', onclick: function () { window.App.testo(-1); window.App.ridisegna(); } }, 'Testo più piccolo'),
          h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'piu', onclick: function () { window.App.testo(1); window.App.ridisegna(); } }, 'Testo più grande'),
          h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'tema', 'aria-pressed': String(P.stato.tema === 'notte'), onclick: function () { window.App.tema(); window.App.ridisegna(); } }, 'Foglio scuro'),
          h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'facile', 'aria-pressed': String(P.stato.facile), onclick: function () { window.App.commuta('facile'); } }, 'Lettura facile'),
          h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'concentra', 'aria-pressed': String(P.stato.concentrazione), onclick: function () { window.App.commuta('concentrazione'); } }, 'Concentrazione')),
        h('p', null, 'Lettura facile: carattere più chiaro, più spazio e frasi a blocchi. Concentrazione: tocca un blocco e gli altri si attenuano.')),
      U.voce.disponibile() ? h('div', { class: 'pg-blocco' }, h('h2', null, 'Voce'),
        h('p', null, 'La voce che legge le pagine. Quelle disponibili dipendono dal tuo dispositivo e dal browser.'),
        U.voci.selettore()) : null,
      U.impostazioniExtra());
  };
})();
