/* Blocchi di Oggi: "Da ripassare" e "L'hai messo in pratica?"; il conto sta in Crescita. */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var h = U.h;

  /* l'idea da ricordare, in poche righe */
  function breve(t) {
    var frasi = U.frasi(t);
    var out = '';
    for (var i = 0; i < frasi.length; i += 1) {
      if (out && (out + ' ' + frasi[i]).length > 170) break;
      out = out ? out + ' ' + frasi[i] : frasi[i];
    }
    if (out.length > 190) out = out.slice(0, 187).replace(/\s+\S*$/, '') + '...';
    return out;
  }

  function dettagli(x) {
    var p = P.perId.get(x.pageId);
    if (x.zona) {
      var t = x.testo || (x.zona === 'p' && Number.isInteger(x.par) ? p.paragrafi[x.par] : '') || '';
      return { cue: 'Un paragrafo che hai salvato, dalla pagina "' + p.titolo + '".', idea: breve(t) };
    }
    return { cue: p.titolo, idea: breve(p.paragrafi[0] || p.azione) };
  }

  function giorni(n) { return n === 1 ? 'domani' : 'fra ' + n + ' giorni'; }

  /* Una scheda alla volta: prima provi a ricordare, poi tocchi per vedere. */
  function ripasso() {
    var box = h('section', { class: 'pg-blocco pg-ripasso', 'aria-labelledby': 'pg-ripasso-t' });
    var scoperta = false;
    function disegna(messaggio) {
      var dovuti = P.ripassoDovuto();
      if (!dovuti.length) {
        box.hidden = !messaggio;
        box.replaceChildren(h('h2', { id: 'pg-ripasso-t' }, 'Da ripassare'), h('p', { role: 'status' }, messaggio || ''));
        return;
      }
      box.hidden = false;
      var x = dovuti[0];
      var p = P.perId.get(x.pageId);
      var d = dettagli(x);
      var corpo = [h('h2', { id: 'pg-ripasso-t' }, 'Da ripassare'),
        h('p', { class: 'pg-tenue', role: 'status' }, (messaggio ? messaggio + ' ' : '') + (dovuti.length === 1 ? 'Ne resta una.' : 'Ne restano ' + dovuti.length + '.')),
        h('p', { class: 'pg-ripasso-cue' }, d.cue)];
      if (!scoperta) {
        corpo.push(h('p', { class: 'pg-tenue' }, 'Prova a ricordare l\'idea, poi tocca per vedere.'),
          h('button', { class: 'pg-btn pg-btn-pieno', type: 'button', 'data-fk': 'ripasso-vedi', onclick: function () { scoperta = true; disegna(''); } }, 'Tocca per vedere'));
      } else {
        corpo.push(h('p', { class: 'pg-ripasso-idea' }, d.idea),
          h('div', { class: 'pg-segmenti' },
            h('button', { class: 'pg-btn pg-btn-pieno', type: 'button', 'data-fk': 'ripasso-si', onclick: function () {
              var r = P.ripassoRicordo(x.id);
              scoperta = false;
              disegna(r && r.imparato ? 'Imparata: non tornerà più.' : 'Bene, torna ' + giorni(r ? r.giorni : 1) + '.');
            } }, 'La ricordo'),
            h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'ripasso-no', onclick: function () {
              P.ripassoScordato(x.id);
              scoperta = false;
              disegna('Niente di male: la rivedi domani.');
            } }, 'Non la ricordo')),
          h('a', { class: 'pg-link', href: '#/pagina/' + encodeURIComponent(p.id) }, 'Rileggi la pagina'));
      }
      box.replaceChildren.apply(box, corpo);
      var fk = scoperta ? 'ripasso-si' : 'ripasso-vedi';
      var f = box.querySelector('[data-fk="' + fk + '"]');
      if (f && messaggio !== undefined && document.activeElement && box.contains(document.activeElement) === false && box.dataset.vivo) f.focus({ preventScroll: true });
    }
    disegna();
    box.dataset.vivo = '1';
    return box;
  }

  /* L'azione della pagina letta ieri. */
  function pratica() {
    var box = h('section', { class: 'pg-blocco pg-pratica', 'aria-labelledby': 'pg-pratica-t' });
    function disegna(messaggio) {
      var ids = P.praticaDaChiedere();
      if (!ids.length) {
        box.hidden = !messaggio;
        box.replaceChildren(h('h2', { id: 'pg-pratica-t' }, 'L\'hai messo in pratica?'), h('p', { role: 'status' }, messaggio || ''));
        return;
      }
      box.hidden = false;
      var p = P.perId.get(ids[0]);
      box.replaceChildren(
        h('h2', { id: 'pg-pratica-t' }, 'L\'hai messo in pratica?'),
        messaggio ? h('p', { class: 'pg-tenue', role: 'status' }, messaggio) : '',
        h('p', { class: 'pg-tenue' }, 'Dalla pagina "' + p.titolo + '", che hai letto da poco.'),
        h('p', { class: 'pg-ripasso-idea' }, p.azione),
        h('div', { class: 'pg-segmenti' },
          h('button', { class: 'pg-btn pg-btn-pieno', type: 'button', 'data-fk': 'pratica-si', onclick: function () { P.praticaRispondi(ids[0], 'si'); disegna('Ottimo, è nel tuo conto.'); } }, 'Sì'),
          h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'pratica-no', onclick: function () { P.praticaRispondi(ids[0], 'no'); disegna('Va bene: te lo richiedo domani.'); } }, 'Non ancora')));
    }
    disegna();
    return box;
  }

  /* Per Crescita. */
  function conto() {
    var fatte = window.Ripasso.messeInPratica(P.stato.pratica);
    var dovuti = P.ripassoDovuto().length;
    var n = P.stato.ripasso.length;
    return h('div', { class: 'pg-blocco' },
      h('h2', null, 'Ripasso e pratica'),
      h('p', null, h('b', null, String(fatte)), fatte === 1 ? ' azione messa in pratica' : ' azioni messe in pratica'),
      h('p', { class: 'pg-tenue' }, n + (n === 1 ? ' idea in ripasso' : ' idee in ripasso') + (dovuti ? ', ' + dovuti + (dovuti === 1 ? ' da ripassare oggi' : ' da ripassare oggi') : '') +
        (P.stato.imparate ? '. Imparate: ' + P.stato.imparate : '') + '.'),
      dovuti ? h('a', { class: 'pg-btn', href: '#/oggi' }, 'Vai al ripasso') : null);
  }

  U.ripasso = { blocco: ripasso, pratica: pratica, conto: conto };
})();
