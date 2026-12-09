/* Il questionario: una domanda per schermata, senza timer. Le regole stanno in questionario.js. */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var Q = window.Questionario;
  var h = U.h;

  var ETICHETTE = { business: 'Business e soldi', crescita: 'Crescita personale', salute: 'Salute', sport: 'Sport' };
  var GIRO = ['crescita', 'salute', 'business', 'sport'];
  var PARTENZE = [[1, 'Parto da zero'], [2, 'Qualcosa so già'], [3, 'Voglio andare a fondo']];
  var PARTENZA_TESTO = { 1: 'parti da zero', 2: 'qualcosa sai già', 3: 'vai a fondo' };
  var TEMPI = [[3, '3 minuti', '1 pagina al giorno'], [5, '5 minuti', '3 pagine al giorno'], [10, '10 minuti', '5 pagine al giorno']];
  var MODI = [['leggere', 'Leggere', 'Pagine e idee scritte'], ['ascoltare', 'Ascoltare', 'La voce legge per te'],
    ['video', 'Video e citazioni', 'Meno testo, più immagini'], ['misto', 'Un po\' di tutto', 'Un po\' di ogni cosa']];
  var FATICHE = [['si', 'Sì, aiutami', 'Lettere più grandi, più spazio'], ['poco', 'Un po\'', 'Lettura facile attiva'], ['no', 'No', '']];
  var BLOCCHI = [['tempo', 'Ho poco tempo'], ['costanza', 'Non sono costante'], ['inizio', 'Non so da dove iniziare'],
    ['distrazione', 'Mi distraggo'], ['scoraggio', 'Mi scoraggio']];
  var PROMEMORIA = [['mattina', 'Mattina', 'Alle 8:00'], ['pranzo', 'Pausa pranzo', 'Alle 13:00'], ['sera', 'Sera', 'Alle 20:00'], ['nessuno', 'Nessuno', '']];

  function etichetta(area) { return ETICHETTE[area.id] || area.nome; }
  function q() { return P.stato.questionario; }
  function r() { return q().risposte; }
  function salva() { P.salva(); }

  /* Un pulsante grande: casella (più scelte) o tondino (una sola scelta). */
  function opzione(s) {
    var campo = h('input', { type: s.tipo, name: s.nome, value: s.valore, onchange: s.cambia });
    campo.checked = !!s.scelta;
    var el = h('label', { class: 'pg-q-op' }, campo,
      h('span', { class: 'pg-q-op-testo' }, h('strong', null, s.titolo), s.sotto ? h('small', null, s.sotto) : null),
      h('span', { class: 'pg-q-segno', 'aria-hidden': 'true' }));
    el.style.setProperty('--i', String(s.i || 0));
    return el;
  }

  function elenco(figli, etichettaGruppo) {
    return h('div', { class: 'pg-q-opzioni', role: 'group', 'aria-label': etichettaGruppo || null }, figli);
  }

  /* Le schermate. Ognuna ritorna { titolo, aiuto, corpo, pronto(), extra }. */
  function schermata(passo, dati, aggiorna) {
    var risp = r();
    var aree = P.dati.aree;

    if (passo === 'aree') {
      var scelte = new Set(risp.aree);
      return {
        titolo: 'Cosa vuoi migliorare?', aiuto: 'Scegli una o più cose.',
        corpo: elenco(aree.map(function (a, i) {
          return opzione({
            tipo: 'checkbox', nome: 'area', valore: a.id, titolo: etichetta(a), sotto: Q.ESEMPI[a.id] || '', scelta: scelte.has(a.id), i: i,
            cambia: function (e) {
              if (e.target.checked) scelte.add(a.id); else scelte.delete(a.id);
              risp.aree = aree.map(function (x) { return x.id; }).filter(function (id) { return scelte.has(id); });
              salva();
              aggiorna();
            }
          });
        }), 'Aree'),
        pronto: function () { return risp.aree.length > 0; }
      };
    }

    if (passo.indexOf('obiettivi:') === 0) {
      var id = passo.slice(10);
      var area = aree.find(function (a) { return a.id === id; });
      var qui = new Set(risp.obiettivi[id] || []);
      var nota = h('p', { class: 'pg-q-nota', role: 'status' });
      var caselle = [];
      var ag = function () {
        var pieno = qui.size >= Q.MASSIMO_PER_AREA;
        caselle.forEach(function (c) { c.disabled = pieno && !c.checked; });
        nota.textContent = pieno ? 'Hai scelto il massimo: 3.' : '';
      };
      var lista = elenco(area.skills.map(function (s, i) {
        var o = opzione({
          tipo: 'checkbox', nome: 'obiettivo', valore: s.id, titolo: Q.obiettivoDi(s.id, s.nome), scelta: qui.has(s.id), i: i,
          cambia: function (e) {
            if (e.target.checked) qui.add(s.id); else qui.delete(s.id);
            risp.obiettivi[id] = area.skills.map(function (x) { return x.id; }).filter(function (k) { return qui.has(k); });
            salva();
            ag();
            aggiorna();
          }
        });
        caselle.push(o.querySelector('input'));
        return o;
      }), 'Obiettivi');
      ag();
      return {
        area: id, etichetta: etichetta(area),
        titolo: 'Cosa vuoi ottenere?', aiuto: 'Scegli fino a 3 frasi.',
        corpo: [lista, nota, U.eSalute(id) ? U.notaSalute() : null],
        pronto: function () { return qui.size > 0; }
      };
    }

    if (passo === 'partenza') {
      return {
        titolo: 'Da dove parti?', aiuto: 'Per ogni cosa che hai scelto.',
        corpo: dati.esplicite.map(function (id, k) {
          var a = aree.find(function (x) { return x.id === id; });
          var gruppo = h('fieldset', { class: 'pg-q-gruppo' }, h('legend', null, etichetta(a)),
            h('div', { class: 'pg-q-opzioni pg-q-fila' }, PARTENZE.map(function (p, i) {
              return opzione({
                tipo: 'radio', nome: 'partenza-' + id, valore: String(p[0]), titolo: p[1], scelta: risp.partenza[id] === p[0], i: k * 3 + i,
                cambia: function () { risp.partenza[id] = p[0]; salva(); }
              });
            })));
          gruppo.style.setProperty('--suo', U.colore(id));
          return gruppo;
        }),
        pronto: function () { return true; }
      };
    }

    function unaSola(titolo, aiuto, voci, campo, nome, riempi) {
      var box = h('div', { class: 'pg-q-box', 'aria-live': 'polite' });
      function rinfresca() { box.replaceChildren.apply(box, [riempi ? riempi() : null].filter(Boolean)); }
      rinfresca();
      return {
        titolo: titolo, aiuto: aiuto,
        corpo: [elenco(voci.map(function (v, i) {
          return opzione({
            tipo: 'radio', nome: nome, valore: String(v[0]), titolo: v[1], sotto: v[2] || '', scelta: risp[campo] === v[0], i: i,
            cambia: function () { risp[campo] = v[0]; salva(); rinfresca(); aggiorna(); }
          });
        }), titolo), box],
        pronto: function () { return !!risp[campo]; }
      };
    }

    if (passo === 'tempo') return unaSola('Quanto tempo hai al giorno?', 'Nessun timer: serve solo a scegliere quante pagine ti proponiamo.', TEMPI, 'tempo', 'tempo');
    if (passo === 'modo') {
      return unaSola('Come preferisci imparare?', '', MODI, 'modo', 'modo', function () {
        return risp.modo === 'ascoltare' ? h('p', { class: 'pg-q-nota' }, 'Ogni pagina ha il tasto Ascolta: la voce legge per te.') : null;
      });
    }
    if (passo === 'fatica') return unaSola('Leggere ti stanca?', 'Possiamo rendere le pagine più facili da leggere.', FATICHE, 'fatica', 'fatica');

    if (passo === 'blocchi') {
      var bloccati = new Set(risp.blocchi);
      return {
        titolo: 'Cosa ti blocca di più?', aiuto: 'Puoi scegliere più cose.',
        corpo: elenco(BLOCCHI.map(function (b, i) {
          return opzione({
            tipo: 'checkbox', nome: 'blocco', valore: b[0], titolo: b[1], scelta: bloccati.has(b[0]), i: i,
            cambia: function (e) {
              if (e.target.checked) bloccati.add(b[0]); else bloccati.delete(b[0]);
              risp.blocchi = BLOCCHI.map(function (x) { return x[0]; }).filter(function (k) { return bloccati.has(k); });
              salva();
              aggiorna();
            }
          });
        }), 'Cosa ti blocca'),
        pronto: function () { return risp.blocchi.length > 0; }
      };
    }

    if (passo === 'promemoria') {
      return unaSola('Quando vuoi il promemoria?', 'Ti prepariamo un evento per il calendario del telefono.', PROMEMORIA, 'promemoria', 'promemoria', function () {
        var ora = Q.ORE[risp.promemoria];
        if (!ora) return null;
        return h('div', { class: 'pg-q-extra' },
          h('button', { class: 'pg-btn', type: 'button', onclick: function () { U.scaricaPromemoria(ora); } }, 'Scarica l\'evento per il calendario'));
      });
    }

    if (passo === 'frase') {
      var testo = h('textarea', { id: 'pg-q-frase', maxlength: '200', rows: '3', autocomplete: 'off', placeholder: 'Per esempio: voglio dormire meglio' });
      testo.value = risp.frase || '';
      testo.addEventListener('input', function () { risp.frase = testo.value.slice(0, 200); salva(); });
      return {
        titolo: 'Il tuo obiettivo in una frase', aiuto: 'Se vuoi. Resta solo sul tuo telefono.',
        corpo: h('div', { class: 'pg-q-libero' }, h('label', { for: 'pg-q-frase' }, 'La tua frase'), testo),
        pronto: function () { return true; }, avanti: 'Avanti'
      };
    }
    return null;
  }

  /* L'ultima schermata: il percorso e il tasto Inizia. */
  function finale(x) {
    var primo = P.stato.primaPagina && P.perId.get(P.stato.primaPagina);
    var gruppi = P.dati.aree.map(function (a) {
      var suoi = x.skills.filter(function (s) { return a.skills.some(function (k) { return k.id === s; }); });
      if (!suoi.length) return null;
      var el = h('li', { class: 'pg-q-riga' },
        h('strong', null, etichetta(a)),
        h('span', null, suoi.map(function (s) { return P.skillMap.get(s).nome; }).join(', ') + ' (' + (PARTENZA_TESTO[x.livelli[suoi[0]]] || PARTENZA_TESTO[1]) + ')'));
      el.style.setProperty('--suo', U.colore(a.id));
      return el;
    });
    var pagine = P.stato.perGiorno;
    var voce = x.preferenza === 'ascoltare' && U.voce.disponibile();
    return h('div', { class: 'pg-q-finale' },
      h('ul', { class: 'pg-q-percorso' }, gruppi),
      h('p', { class: 'pg-q-quanto' }, pagine + (pagine === 1 ? ' pagina' : ' pagine') + ' al giorno, mescolate tra le tue aree.'),
      P.stato.obiettivo ? h('p', { class: 'pg-q-tuo' }, h('span', null, 'Il tuo obiettivo'), P.stato.obiettivo) : null,
      Q.consigli(r()).map(function (c) { return h('p', { class: 'pg-q-consiglio' }, c); }),
      voce ? h('div', { class: 'pg-q-voce' }, h('p', null, 'Scegli la voce che legge per te.'), U.voci.selettore()) : null,
      x.promemoria ? h('div', { class: 'pg-q-extra' }, h('button', { class: 'pg-btn', type: 'button', onclick: function () { U.scaricaPromemoria(x.promemoria); } }, 'Scarica il promemoria delle ' + x.promemoria.replace(/^0/, ''))) : null,
      primo ? h('p', { class: 'pg-q-prima' }, h('span', null, 'Si parte da'), primo.titolo) : null);
  }

  U.viste.questionario = function () {
    var dati = { esplicite: [] };
    var rif = { passo: '', dir: 1 };
    var radice = h('section', { class: 'pg-q' });
    var ha = P.skillScelte().length > 0;

    function passoValido() {
      var lista = Q.passi(r(), P.dati);
      var p = q().passo;
      return lista.indexOf(p) === -1 ? 'aree' : p;
    }

    function vaiA(passo, dir) {
      q().passo = passo;
      if (passo !== 'fine') q().fatto = false;
      salva();
      rif.dir = dir;
      disegna();
    }
    function avanti() {
      var prossimo = Q.successivo(r(), P.dati, rif.passo);
      if (prossimo === 'fine') {
        P.applicaQuestionario();
        window.App.preferenze();
      }
      vaiA(prossimo, 1);
    }
    function indietro() { vaiA(Q.precedente(r(), P.dati, rif.passo), -1); }

    function disegna() {
      var passo = rif.passo = q().fatto ? 'fine' : passoValido();
      var lista = Q.passi(r(), P.dati);
      var posto = lista.indexOf(passo);
      var ultimo = passo === 'fine';
      dati.esplicite = Q.areeEsplicite(r(), P.dati);
      var x = ultimo ? Q.applica(r(), P.dati) : null;
      var s = ultimo ? null : schermata(passo, dati, aggiornaPie);
      var tintaDi = s && s.area ? s.area : GIRO[posto % GIRO.length];
      U.tinta(ultimo ? 'crescita' : tintaDi);

      var titolo = h('h1', { class: 'pg-q-titolo', tabindex: '-1' }, ultimo ? 'Il tuo percorso' : s.titolo);
      var barra = h('i');
      var perc = Math.round((posto + 1) / lista.length * 100);
      barra.style.width = perc + '%';
      barra.style.setProperty('--da', (rif.perc || 0) + '%');
      rif.perc = perc;
      var testa = h('div', { class: 'pg-q-testa' },
        posto > 0 ? h('button', { class: 'pg-link', type: 'button', 'data-fk': 'q-indietro', onclick: indietro }, 'Indietro')
          : (ha ? h('a', { class: 'pg-link', href: '#/oggi' }, 'Esci') : h('span', null)),
        h('div', { class: 'pg-q-barra', role: 'progressbar', 'aria-label': 'Domanda ' + (posto + 1) + ' di ' + lista.length, 'aria-valuemin': '1', 'aria-valuemax': String(lista.length), 'aria-valuenow': String(posto + 1) }, barra),
        ultimo ? h('span', null) : h('button', { class: 'pg-link', type: 'button', 'data-fk': 'q-salta', onclick: avanti }, 'Salta'));

      var pulsante = h('button', { class: 'pg-btn pg-btn-pieno pg-q-avanti' + (ultimo ? ' pg-q-inizia' : ''), type: 'button', 'data-fk': 'q-avanti', onclick: ultimo ? function () {
        q().proposto = true;
        salva();
        location.hash = P.stato.primaPagina ? '#/pagina/' + encodeURIComponent(P.stato.primaPagina) : '#/oggi';
      } : avanti }, ultimo ? 'Inizia' : (s.avanti || 'Avanti'));
      var altro = ultimo ? h('a', { class: 'pg-link', href: '#/oggi' }, 'Vai a Oggi') : null;
      var privato = h('p', { class: 'pg-q-privato' }, 'Le risposte restano sul tuo telefono.');

      function aggiornaPie() { pulsante.disabled = !s.pronto(); }
      if (!ultimo) aggiornaPie();

      var passoEl = h('div', { class: 'pg-q-passo ' + (rif.dir > 0 ? 'avanti' : 'indietro'), 'data-passo': passo },
        s && s.etichetta ? h('p', { class: 'pg-q-area' }, s.etichetta) : null,
        titolo,
        ultimo ? null : (s.aiuto ? h('p', { class: 'pg-q-aiuto' }, s.aiuto) : null),
        ultimo ? finale(x) : s.corpo);
      passoEl.style.setProperty('--suo', U.colore(tintaDi));

      radice.replaceChildren(testa, passoEl, h('div', { class: 'pg-q-pie' }, pulsante, altro, privato));
      if (rif.mosso) titolo.focus({ preventScroll: true });
      rif.mosso = true;
      window.scrollTo(0, 0);
    }

    disegna();
    return radice;
  };

  /* In Oggi, una volta sola, per chi aveva già scelto le skill con la versione precedente. */
  U.questionarioOfferta = function () {
    if (!P.questionarioDaProporre()) return null;
    return h('div', { class: 'pg-blocco pg-q-offerta' },
      h('h2', null, 'Vuoi personalizzare Pagina?'),
      h('p', null, 'Poche domande per capire cosa vuoi migliorare. Le risposte restano sul tuo telefono.'),
      h('div', { class: 'pg-segmenti' },
        h('button', { class: 'pg-btn pg-btn-pieno', type: 'button', 'data-fk': 'q-offerta', onclick: function () { P.rifaiQuestionario(); location.hash = '#/questionario'; } }, 'Rifai il questionario'),
        h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'q-non-ora', onclick: function () { P.questionarioProposto(); window.App.ridisegna(); } }, 'Non ora')));
  };
})();
