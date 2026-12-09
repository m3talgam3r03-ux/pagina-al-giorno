/* Lettura di una pagina e approfondimento. */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var h = U.h;

  function paragrafo(p, zona, testo, i) {
    var salvato = P.trovaSalvato(p.id, zona, i);
    var nota = null;
    if (salvato) {
      var campo = h('textarea', { rows: '2', 'aria-label': 'La tua nota sul paragrafo', placeholder: 'La tua nota', 'data-fk': 'nota-' + zona + i, oninput: function (e) { salvato.nota = e.target.value; P.salva(); } });
      campo.value = salvato.nota;
      nota = campo;
    }
    return h('div', { class: 'pg-par' + (salvato ? ' salvato' : '') },
      U.voce.testo(p, zona + i, testo),
      h('div', { class: 'pg-par-azioni' },
        U.voce.disponibile() ? h('button', { class: 'pg-segnalibro', type: 'button', 'aria-label': 'Ascolta il paragrafo ' + (i + 1), onclick: function () { U.voce.leggi(p, [[zona + i, testo]]); } }, 'Ascolta') : null,
        h('button', {
          class: 'pg-segnalibro', type: 'button', 'aria-pressed': String(!!salvato), 'data-fk': 'par-' + zona + i,
          onclick: function () {
            var nuovo = P.commutaSalvato(p, zona, i, testo);
            U.avviso(nuovo ? 'Paragrafo salvato' : 'Paragrafo tolto dai salvati');
            window.App.ridisegna();
          }
        }, U.icona('salvati'), salvato ? 'Paragrafo salvato' : 'Salva paragrafo')),
      nota);
  }

  function attrezzi(p, parti, nome) {
    return h('div', { class: 'pg-attrezzi' },
      U.voce.disponibile() ? h('button', { class: 'pg-btn pg-btn-piccolo pg-btn-pieno', type: 'button', onclick: function () { U.voce.leggi(p, parti); } }, nome) : null,
      h('button', { class: 'pg-btn pg-btn-piccolo', type: 'button', 'aria-pressed': String(P.stato.concentrazione), 'data-fk': 'concentra', onclick: function () { window.App.commuta('concentrazione'); } }, 'Concentrazione'));
  }

  function testata(p, titolo) {
    var skill = P.skillMap.get(p.skill);
    return h('header', { class: 'pg-testata pg-testata-fila' },
      U.copertinaLibro(p.libro, 'grande', false),
      h('div', null,
        h('h1', null, titolo),
        h('p', { class: 'pg-libro-di' }, p.libro.titolo + ', di ' + p.libro.autore + ' (' + p.libro.anno + ')'),
        h('p', null, skill.nome + ', livello ' + P.LIVELLI[p.livello]),
        U.eSalute(p.area) ? U.notaSalute() : null));
  }

  function salvaPagina(p) {
    var salvata = P.trovaSalvato(p.id, null, null);
    var nota = null;
    if (salvata) {
      var campo = h('textarea', { id: 'pg-nota-pagina', placeholder: 'Perché la tieni?', 'data-fk': 'nota-pagina', oninput: function (e) { salvata.nota = e.target.value; P.salva(); } });
      campo.value = salvata.nota;
      nota = h('div', null, h('label', { for: 'pg-nota-pagina' }, 'La tua nota sulla pagina'), campo);
    }
    return h('div', null,
      h('div', { class: 'pg-fila' }, h('button', {
        class: 'pg-btn', type: 'button', 'aria-pressed': String(!!salvata), 'data-fk': 'salva-pagina',
        onclick: function () {
          var nuovo = P.commutaSalvato(p, null, null, '');
          U.avviso(nuovo ? 'Pagina salvata' : 'Pagina tolta dai salvati');
          window.App.ridisegna();
        }
      }, salvata ? 'Pagina salvata' : 'Salva la pagina')),
      nota);
  }

  U.viste.pagina = function (p) {
    U.tinta(p.area);
    var letta = !!P.stato.lette[p.id];
    var voto = P.stato.feedback[p.id] ? P.stato.feedback[p.id].v : null;

    var segna = h('button', {
      class: 'pg-btn pg-btn-pieno', type: 'button', disabled: P.stato.lette[p.id] === P.oggiStr(), 'data-fk': 'letta',
      onclick: function () {
        var salito = P.segnaLetta(p);
        U.avviso(salito ? 'Letta. In ' + P.skillMap.get(p.skill).nome + ' sali al livello ' + P.LIVELLI[salito] + '.' : 'Segnata come letta');
        window.App.ridisegna();
      }
    }, P.stato.lette[p.id] === P.oggiStr() ? 'Letta oggi' : letta ? 'Segna come riletta' : 'Segna come letta');

    var voti = [['facile', 'Troppo facile'], ['giusta', 'Giusta'], ['difficile', 'Troppo difficile']].map(function (v) {
      return h('button', {
        class: 'pg-btn pg-btn-piccolo', type: 'button', 'aria-pressed': String(voto === v[0]), 'data-fk': 'voto-' + v[0],
        onclick: function () {
          var l = P.daFeedback(p, v[0]);
          U.avviso('Il tuo livello in ' + P.skillMap.get(p.skill).nome + ' è ' + P.LIVELLI[l] + '.');
          window.App.ridisegna();
        }
      }, v[1]);
    });

    return h('article', { class: 'pg-foglio' },
      testata(p, p.titolo),
      h('div', { class: 'pg-corpo' },
        attrezzi(p, p.paragrafi.map(function (t, i) { return ['p' + i, t]; }).concat([['azione', p.azione]]), 'Ascolta la pagina'),
        U.mappa(p),
        U.grafico(p),
        p.paragrafi.map(function (t, i) { return paragrafo(p, 'p', t, i); }),
        h('section', { class: 'pg-azione' }, h('h2', { style: 'margin:0' }, 'Da fare oggi'), U.voce.testo(p, 'azione', p.azione)),
        h('div', { class: 'pg-fila' }, segna,
          h('a', { class: 'pg-btn', href: '#/approfondisci/' + encodeURIComponent(p.id) }, 'Approfondisci')),
        h('fieldset', { class: 'pg-gruppo' }, h('legend', null, 'Com\'era questa pagina?'), h('div', { class: 'pg-segmenti' }, voti)),
        salvaPagina(p)));
  };

  function domandaPerIA(p, testo) {
    return 'Sto leggendo del libro "' + p.libro.titolo + '" di ' + p.libro.autore + ' (' + p.libro.anno + ').\n' +
      'L\'idea: ' + p.titolo + '.\n\n' +
      'Voglio capire meglio questo paragrafo (è una spiegazione dell\'idea, non una citazione del libro):\n' + testo + '\n\n' +
      'Rispondi in italiano: spiegamelo in modo semplice, fammi un esempio concreto, dimmi dove l\'idea è debole o contestata e proponimi un esercizio. Se non sei sicuro di qualcosa sul libro, dillo.';
  }

  U.viste.approfondisci = function (p) {
    U.tinta(p.area);
    var a = p.approfondimento;
    var tutti = p.paragrafi.concat(a.paragrafi);
    var quale = h('select', { id: 'pg-quale' }, tutti.map(function (t, i) {
      return h('option', { value: String(i) }, (i + 1) + '. ' + t.slice(0, 60) + (t.length > 60 ? '...' : ''));
    }));
    var manuale = h('textarea', { hidden: true, readonly: true, rows: '8', 'aria-label': 'Domanda da copiare a mano' });

    var domande = a.domande.map(function (d, i) {
      var id = 'pg-risposta-' + i;
      var campo = h('textarea', { id: id, placeholder: 'La tua risposta resta su questo dispositivo', oninput: function (e) {
        var r = P.stato.risposte[p.id] || (P.stato.risposte[p.id] = {});
        r[i] = e.target.value;
        P.salva();
      } });
      campo.value = (P.stato.risposte[p.id] || {})[i] || '';
      return h('div', null, h('label', { for: id }, d), campo);
    });

    var altre = P.pagineDi(p.skill).filter(function (x) { return x.id !== p.id; });

    return h('article', { class: 'pg-foglio' },
      testata(p, p.titolo),
      h('div', { class: 'pg-corpo' },
        attrezzi(p, a.paragrafi.map(function (t, i) { return ['a' + i, t]; }).concat([['limiti', a.limiti]]), 'Ascolta l\'approfondimento'),
        U.mappa(p),
        h('h2', { style: 'margin-top:0' }, 'Più a fondo'),
        a.paragrafi.map(function (t, i) { return paragrafo(p, 'a', t, i); }),
        h('h2', null, 'Domande per te'), domande,
        h('h2', null, 'Dove l\'idea non regge'), h('div', { class: 'pg-par' }, U.voce.testo(p, 'limiti', a.limiti)),
        h('h2', null, 'Parlane con un\'IA'),
        h('label', { for: 'pg-quale' }, 'Paragrafo da approfondire'), quale,
        h('div', { class: 'pg-fila' }, h('button', {
          class: 'pg-btn pg-btn-pieno', type: 'button', onclick: function () {
            var testo = domandaPerIA(p, tutti[Number(quale.value)]);
            U.copia(testo).then(function () { U.avviso('Domanda copiata'); }, function () {
              manuale.hidden = false; manuale.value = testo; manuale.select();
              U.avviso('Copia il testo qui sotto');
            });
          }
        }, 'Copia domanda per un\'IA')),
        manuale,
        h('h2', null, 'Fonti'),
        h('ul', { class: 'pg-fonti' }, p.fonti.map(function (f) {
          var url = U.linkSicuro(f.url);
          return h('li', null, url ? h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, f.titolo) : f.titolo);
        })),
        altre.length ? [h('h2', null, 'Altre pagine di ' + P.skillMap.get(p.skill).nome),
          h('ul', { class: 'pg-fonti' }, altre.map(function (x) {
            return h('li', null, h('a', { href: '#/pagina/' + encodeURIComponent(x.id) }, x.titolo), ' (' + P.LIVELLI[x.livello] + (P.stato.lette[x.id] ? ', letta' : '') + ')');
          }))] : null,
        h('div', { class: 'pg-fila' }, h('a', { class: 'pg-btn', href: '#/pagina/' + encodeURIComponent(p.id) }, 'Torna alla pagina'))));
  };
})();
