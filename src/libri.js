/* Libri nuovi da Open Library. Si inviano solo il soggetto e il numero di pagina. */
(function () {
  'use strict';

  var SOGGETTI = {
    'vendita': 'subject:"sales" subject:"business"',
    'negoziazione': 'subject:"negotiation"',
    'marketing': 'subject_key:marketing',
    'finanza-personale': 'subject:"personal finance"',
    'abitudini': 'subject:"habit"',
    'concentrazione': 'subject:"attention" -subject:"fiction"',
    'comunicazione': 'subject:"interpersonal communication"',
    'gestione-emozioni': 'subject:"emotional intelligence"',
    'sonno': 'subject:"sleep" subject:"health"',
    'alimentazione': 'subject_key:nutrition',
    'stress': 'subject:"stress management"',
    'longevita': 'subject:"longevity"',
    'forza': 'subject:"weight training"',
    'resistenza': 'subject_key:running subject:training',
    'mentalita-atleta': 'subject:"sports psychology"',
    'recupero': 'subject:"sports injuries"'
  };
  var PER_PAGINA = 12;

  // la ricerca resta com'era quando torni sulla sezione
  var ricerca = { skill: '', ordine: 'readinglog', italiano: false, pagina: 0, libri: [], totale: 0, stato: 'ferma', giro: 0 };

  function interroga(skill, soggetto) {
    var q = SOGGETTI[skill] || 'subject:"' + soggetto.replace(/"/g, '') + '"';
    if (ricerca.italiano) q += ' language:ita';
    return 'https://openlibrary.org/search.json?' + new URLSearchParams({
      q: q, sort: ricerca.ordine, page: String(ricerca.pagina + 1), limit: String(PER_PAGINA),
      fields: 'key,title,author_name,first_publish_year,cover_i'
    });
  }

  function pulito(d) {
    if (!d || typeof d.title !== 'string' || !/^\/works\/OL\w+$/.test(d.key || '')) return null;
    return {
      key: d.key,
      titolo: d.title.slice(0, 300),
      autore: Array.isArray(d.author_name) ? d.author_name.slice(0, 2).join(', ').slice(0, 300) : '',
      anno: Number.isInteger(d.first_publish_year) ? d.first_publish_year : null,
      cover: Number.isInteger(d.cover_i) && d.cover_i > 0 ? d.cover_i : null
    };
  }

  function vista(ui) {
    var P = window.Pagina;
    var h = ui.h;
    var scelte = P.skillScelte();
    if (scelte.indexOf(ricerca.skill) === -1) {
      ricerca.skill = scelte[0] || '';
      ricerca.pagina = 0; ricerca.libri = []; ricerca.stato = 'ferma'; ricerca.giro += 1;
    }

    var griglia = h('ul', { class: 'pg-libri' });
    var messaggio = h('div', { class: 'pg-stato', role: 'status' });
    var altri = h('button', { class: 'pg-btn pg-btn-pieno', type: 'button', onclick: function () { cerca(); } }, 'Altri libri');
    var daLeggere = h('div', { class: 'pg-daleggere' });

    function inLista(key) { return P.stato.daLeggere.findIndex(function (x) { return x.key === key; }); }

    function copertina(l) {
      var box = h('div', { class: 'pg-cover' }, h('span', null, l.titolo));
      if (l.cover) {
        var img = h('img', { src: 'https://covers.openlibrary.org/b/id/' + l.cover + '-M.jpg', alt: '', loading: 'lazy', width: '120', height: '180', referrerpolicy: 'no-referrer' });
        img.addEventListener('error', function () { img.remove(); });
        box.append(img);
      }
      return box;
    }

    function scheda(l) {
      var bottone = h('button', { class: 'pg-btn pg-btn-piccolo', type: 'button' });
      function aggiorna() {
        var si = inLista(l.key) !== -1;
        bottone.textContent = si ? 'Nella lista' : 'Da leggere';
        bottone.setAttribute('aria-pressed', String(si));
      }
      bottone.addEventListener('click', function () {
        var i = inLista(l.key);
        if (i === -1) P.stato.daLeggere.unshift(Object.assign({ skill: ricerca.skill }, l));
        else P.stato.daLeggere.splice(i, 1);
        P.salva();
        aggiorna();
        disegnaLista();
      });
      aggiorna();
      return h('li', { class: 'pg-libro' },
        copertina(l),
        h('h3', null, l.titolo),
        h('p', null, [l.autore, l.anno].filter(Boolean).join(', ')),
        h('a', { href: 'https://openlibrary.org' + l.key, target: '_blank', rel: 'noopener noreferrer' }, 'Scheda del libro'),
        bottone);
    }

    function disegnaLista() {
      daLeggere.replaceChildren(h('h2', null, 'Da leggere'));
      if (!P.stato.daLeggere.length) {
        daLeggere.append(h('p', { class: 'pg-tenue' }, 'La lista è vuota. Aggiungi un libro dalla ricerca.'));
        return;
      }
      var ul = h('ul', { class: 'pg-righe' });
      P.stato.daLeggere.forEach(function (l) {
        ul.append(h('li', null,
          h('div', null,
            /^\/works\/OL\w+$/.test(l.key)
              ? h('a', { href: 'https://openlibrary.org' + l.key, target: '_blank', rel: 'noopener noreferrer' }, l.titolo)
              : h('strong', null, l.titolo),
            h('span', { class: 'pg-tenue' }, [l.autore, l.anno].filter(Boolean).join(', '))),
          h('button', {
            class: 'pg-link', type: 'button', onclick: function () {
              var i = inLista(l.key);
              if (i !== -1) P.stato.daLeggere.splice(i, 1);
              P.salva();
              disegna();
            }
          }, 'Togli')));
      });
      daLeggere.append(ul);
    }

    function disegna() {
      griglia.replaceChildren.apply(griglia, ricerca.libri.map(scheda));
      messaggio.replaceChildren();
      if (ricerca.stato === 'carico') messaggio.append(h('p', null, 'Cerco su Open Library...'));
      if (ricerca.stato === 'errore') {
        messaggio.append(
          h('p', null, navigator.onLine === false
            ? 'Sei senza connessione. Le tue pagine funzionano lo stesso, i libri nuovi tornano quando sei in rete.'
            : 'Open Library non ha risposto.'),
          h('button', { class: 'pg-btn', type: 'button', onclick: function () { cerca(); } }, 'Riprova'));
      }
      if (ricerca.stato === 'ok' && !ricerca.libri.length) messaggio.append(h('p', null, 'Nessun libro trovato. Prova a togliere il filtro in italiano.'));
      altri.hidden = !(ricerca.stato === 'ok' && ricerca.libri.length && ricerca.pagina * PER_PAGINA < ricerca.totale);
      disegnaLista();
    }

    function cerca(daCapo) {
      if (!ricerca.skill) return;
      if (daCapo) { ricerca.pagina = 0; ricerca.libri = []; ricerca.totale = 0; }
      var giro = ++ricerca.giro;
      ricerca.stato = 'carico';
      disegna();
      var stop = new AbortController();
      var timer = setTimeout(function () { stop.abort(); }, 15000);
      fetch(interroga(ricerca.skill, P.skillMap.get(ricerca.skill).nome), { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) {
          if (giro !== ricerca.giro) return;
          var visti = new Set(ricerca.libri.map(function (l) { return l.key; }));
          (Array.isArray(d.docs) ? d.docs : []).map(pulito).forEach(function (l) {
            if (l && !visti.has(l.key)) ricerca.libri.push(l);
          });
          ricerca.totale = Number(d.numFound) || 0;
          ricerca.pagina += 1;
          ricerca.stato = 'ok';
          disegna();
        })
        .catch(function () {
          if (giro !== ricerca.giro) return;
          ricerca.stato = 'errore';
          disegna();
        })
        .finally(function () { clearTimeout(timer); });
    }

    var scelta = h('select', { id: 'pg-libri-skill', onchange: function (e) { ricerca.skill = e.target.value; ui.tinta(P.skillMap.get(ricerca.skill).area); cerca(true); } },
      scelte.map(function (id) { return h('option', { value: id }, P.skillMap.get(id).nome); }));
    scelta.value = ricerca.skill;
    var ordine = h('select', { id: 'pg-libri-ordine', onchange: function (e) { ricerca.ordine = e.target.value; cerca(true); } },
      h('option', { value: 'readinglog' }, 'Più letti'),
      h('option', { value: 'new' }, 'Più recenti'));
    ordine.value = ricerca.ordine;
    var ita = h('input', { type: 'checkbox', onchange: function (e) { ricerca.italiano = e.target.checked; cerca(true); } });
    ita.checked = ricerca.italiano;

    var el = h('section', { class: 'pg-vista pg-larga' },
      h('h1', null, 'Libri nuovi'),
      h('p', { class: 'pg-intro' }, 'Dal catalogo aperto di Open Library, per la capacità che scegli.'),
      h('div', { class: 'pg-filtri' },
        h('label', null, 'Skill', scelta),
        h('label', null, 'Ordine', ordine),
        h('label', { class: 'pg-spunta' }, ita, 'Solo con edizione in italiano')),
      griglia, messaggio, altri, daLeggere);

    if (ricerca.stato === 'ferma' || ricerca.stato === 'errore') cerca(true);
    else if (ricerca.stato === 'carico') cerca(ricerca.pagina === 0);
    else disegna();
    return el;
  }

  window.Libri = {
    vista: vista,
    skillCorrente: function () { return ricerca.skill; },
    SOGGETTI: SOGGETTI
  };
})();
