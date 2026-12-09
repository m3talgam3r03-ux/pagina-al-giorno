/* Scelta delle skill e pagine di Oggi. */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var h = U.h;

  U.viste.avvio = function () {
    var primo = !P.skillScelte().length;
    var scelte = new Set(P.skillScelte());
    var quante = P.stato.perGiorno;
    var conta = h('p', { class: 'pg-tenue', role: 'status' });
    var inizia = h('button', { class: 'pg-btn pg-btn-pieno', type: 'button' }, primo ? 'Inizia a leggere' : 'Salva la scelta');
    var caselle = [];
    var tutte = [];

    function aggiorna() {
      caselle.forEach(function (c) { c.checked = scelte.has(c.value); });
      tutte.forEach(function (t) {
        var piena = t.area.skills.every(function (s) { return scelte.has(s.id); });
        t.bottone.setAttribute('aria-pressed', String(piena));
      });
      inizia.disabled = !scelte.size;
      conta.textContent = scelte.size === 0 ? 'Scegli almeno una skill.' : scelte.size === 1 ? '1 skill scelta' : scelte.size + ' skill scelte';
    }

    var aree = P.dati.aree.map(function (area) {
      var bottone = h('button', {
        class: 'pg-btn pg-btn-piccolo', type: 'button', onclick: function () {
          var piena = area.skills.every(function (s) { return scelte.has(s.id); });
          area.skills.forEach(function (s) { if (piena) scelte.delete(s.id); else scelte.add(s.id); });
          aggiorna();
        }
      }, 'Tutta l\'area');
      tutte.push({ area: area, bottone: bottone });
      var blocco = h('section', { class: 'pg-area' },
        h('div', { class: 'pg-area-testa' }, h('h2', null, area.nome), bottone),
        U.eSalute(area.id) ? U.notaSalute() : null,
        h('div', { class: 'pg-scelte' }, area.skills.map(function (s) {
          var c = h('input', { type: 'checkbox', value: s.id, onchange: function (e) {
            if (e.target.checked) scelte.add(s.id); else scelte.delete(s.id);
            aggiorna();
          } });
          caselle.push(c);
          return h('label', { class: 'pg-scelta' }, c, h('div', null, h('strong', null, s.nome), h('span', null, s.descrizione || '')));
        })));
      blocco.style.setProperty('--suo', U.colore(area.id));
      return blocco;
    });

    var ritmo = [1, 3, 5].map(function (n) {
      return h('button', {
        class: 'pg-btn', type: 'button', 'aria-pressed': String(n === quante), onclick: function (e) {
          quante = n;
          ritmo.forEach(function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); });
        }
      }, n === 1 ? '1 pagina' : n + ' pagine');
    });

    inizia.addEventListener('click', function () {
      P.impostaScelta(Array.from(scelte), quante);
      location.hash = '#/oggi';
    });
    aggiorna();

    return h('section', { class: 'pg-vista' },
      h('h1', null, primo ? 'In cosa vuoi crescere?' : 'Le tue skill'),
      h('p', { class: 'pg-intro' }, 'Ogni giorno trovi pagine intere, tratte dalle idee di un libro, per le capacità che scegli. Puoi cambiare quando vuoi.'),
      P.dati.aree.length ? aree : h('p', null, 'Non ci sono ancora pagine da leggere.'),
      h('div', { class: 'pg-area' }, h('h2', null, 'Quante pagine al giorno'), h('div', { class: 'pg-segmenti' }, ritmo)),
      h('div', { class: 'pg-conferma' }, inizia, conta));
  };

  function copertina(voce, i, totale) {
    var p = voce.pagina;
    var skill = P.skillMap.get(p.skill);
    var letta = P.stato.lette[p.id] === P.oggiStr() || (!voce.ripasso && P.stato.lette[p.id]);
    var a = h('a', { class: 'pg-copertina', href: '#/pagina/' + encodeURIComponent(p.id), 'data-pagina': p.id, 'data-area': p.area, 'aria-label': p.titolo + ', pagina ' + (i + 1) + ' di ' + totale },
      h('div', null,
        h('p', { class: 'pg-chi' }, skill.nome + ', livello ' + P.LIVELLI[p.livello]),
        voce.ripasso ? h('span', { class: 'pg-segno' }, 'Ripasso') : null,
        letta ? h('span', { class: 'pg-segno' }, 'Letta') : null),
      U.copertinaLibro(p.libro, 'grande', i > 1),
      h('h2', null, p.titolo),
      h('div', { class: 'pg-copertina-piede' },
        h('p', { class: 'pg-libro-di' }, p.libro.titolo + ', di ' + p.libro.autore),
        h('span', { class: 'pg-btn' }, letta ? 'Rileggi' : 'Leggi')));
    a.style.setProperty('--suo', U.colore(p.area));
    a.addEventListener('click', function () { a.style.viewTransitionName = 'copertina'; });
    return a;
  }

  U.viste.oggi = function () {
    var voci = P.pagineOggi();
    var lette = voci.filter(function (v) { return P.stato.lette[v.pagina.id] === P.oggiStr(); }).length;
    var ripassi = voci.filter(function (v) { return v.ripasso; }).length;

    var ancora = h('div', { class: 'pg-ancora' },
      h('h2', null, 'Hai ancora fame?'),
      h('button', {
        class: 'pg-btn pg-btn-pieno', type: 'button', 'data-fk': 'ancora', onclick: function () {
          if (P.ancoraUna()) window.App.ridisegna();
          else U.avviso('Hai già davanti tutte le pagine delle tue skill.');
        }
      }, 'Ancora una'));

    var mazzo = h('div', { class: 'pg-mazzo' }, voci.map(function (v, i) { return copertina(v, i, voci.length); }), voci.length ? ancora : null);

    // lo sfondo prende il colore della copertina che stai guardando
    mazzo.addEventListener('scroll', function () {
      var schede = Array.from(mazzo.querySelectorAll('.pg-copertina'));
      var sx = mazzo.getBoundingClientRect().left;
      var vicina = schede.sort(function (a, b) { return Math.abs(a.getBoundingClientRect().left - sx) - Math.abs(b.getBoundingClientRect().left - sx); })[0];
      if (vicina) U.tinta(vicina.dataset.area);
    }, { passive: true });

    if (voci.length) U.tinta(voci[0].pagina.area);

    return h('section', { class: 'pg-vista pg-larga' },
      h('h1', null, 'Oggi'),
      h('p', { class: 'pg-intro' }, U.dataLunga() + '. ' + (voci.length ? lette + ' di ' + voci.length + ' lette.' : '')),
      U.questionarioOfferta ? U.questionarioOfferta() : null,
      ripassi ? h('p', { class: 'pg-intro' }, 'Le pagine nuove delle tue skill sono finite: quelle segnate "Ripasso" le hai già lette.') : null,
      voci.length ? mazzo : h('div', { class: 'pg-vuoto' },
        h('p', null, 'Per le skill scelte non ci sono ancora pagine.'),
        h('a', { class: 'pg-btn pg-btn-pieno', href: '#/avvio' }, 'Scegli altre skill')),
      U.ripasso.pratica(),
      U.ripasso.blocco(),
      U.libroDelGiorno());
  };
})();
