/* Biblioteca (catalogo in biblioteca.js, facoltativo), schede della sezione Libri, libro del giorno. */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var h = U.h;
  var PASSO = 30;
  var OL = /^\/works\/OL\w+$/;

  function semplice(t) {
    return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function chiaveTitolo(t) { return semplice(String(t || '').split(':')[0]).replace(/^the /, ''); }

  var conPagina = new Map();
  P.dati.pagine.forEach(function (p) { conPagina.set(chiaveTitolo(p.libro.titolo), p); });

  function paginaDi(titolo, autore) {
    var p = conPagina.get(chiaveTitolo(titolo));
    if (!p) return null;
    var suoi = semplice(autore).split(' ');
    return semplice(p.libro.autore).split(' ').some(function (n) { return n.length > 2 && suoi.indexOf(n) !== -1; }) ? p : null;
  }

  var catalogo = (Array.isArray(window.BIBLIOTECA) ? window.BIBLIOTECA : []).filter(function (l) {
    return l && typeof l.titolo === 'string' && l.titolo;
  }).map(function (l) {
    var autore = typeof l.autore === 'string' ? l.autore : '';
    var ol = OL.test(l.ol || '') ? l.ol : '';
    return {
      titolo: l.titolo, autore: autore, anno: Number.isInteger(l.anno) ? l.anno : null,
      area: String(l.area || ''), skill: String(l.skill || ''),
      livello: [1, 2, 3].indexOf(l.livello) !== -1 ? l.livello : null,
      famoso: l.famoso === true, nota: typeof l.nota === 'string' ? l.nota : '',
      ol: ol, cover: Number.isInteger(l.cover) && l.cover > 0 ? l.cover : null,
      key: ol || ('cat:' + l.titolo + ' ' + autore).toLowerCase().slice(0, 100),
      cerca: null
    };
  });

  var filtro = { testo: '', area: '', skill: 'mie', tipo: '', livello: '' };
  var scheda = 'biblioteca';
  var visibili = PASSO;

  function inLista(key) { return P.stato.daLeggere.findIndex(function (x) { return x.key === key; }); }

  function copertina(l) {
    var box = h('div', { class: 'pg-cover', 'aria-hidden': 'true' }, h('span', null, l.titolo.slice(0, 1)));
    if (l.cover) {
      var img = h('img', { alt: '', loading: 'lazy', width: '84', height: '126', referrerpolicy: 'no-referrer' });
      img.addEventListener('error', function () { img.remove(); });
      img.src = 'https://covers.openlibrary.org/b/id/' + l.cover + '-M.jpg';
      box.append(img);
    }
    return box;
  }

  function bottoneLista(l, dopo) {
    var b = h('button', { class: 'pg-btn pg-btn-piccolo', type: 'button' });
    function aggiorna() {
      var si = inLista(l.key) !== -1;
      b.textContent = si ? 'Nella lista' : 'Da leggere';
      b.setAttribute('aria-pressed', String(si));
    }
    b.addEventListener('click', function () {
      var i = inLista(l.key);
      if (i === -1) P.stato.daLeggere.unshift({ key: l.key, titolo: l.titolo, autore: l.autore, anno: l.anno, cover: l.cover, skill: l.skill });
      else P.stato.daLeggere.splice(i, 1);
      P.salva();
      aggiorna();
      if (dopo) dopo();
    });
    aggiorna();
    return b;
  }

  function voce(l, dopo, tag) {
    var skill = P.skillMap.get(l.skill);
    // calcolata solo per i libri mostrati
    var pagina = paginaDi(l.titolo, l.autore);
    var el = h(tag || 'li', { class: 'pg-tomo' },
      copertina(l),
      h('div', null,
        h('h3', null, l.titolo),
        h('p', null, [l.autore, l.anno].filter(Boolean).join(', ')),
        h('p', { class: 'pg-tenue' }, [skill ? skill.nome : '', l.livello ? 'livello ' + P.LIVELLI[l.livello] : '', l.famoso ? 'famoso' : 'da scoprire'].filter(Boolean).join(', ')),
        l.nota ? h('p', null, l.nota) : null,
        pagina ? h('a', { class: 'pg-distintivo', href: '#/pagina/' + encodeURIComponent(pagina.id) }, 'Ha una pagina: leggila') : null,
        h('div', { class: 'pg-fila' }, bottoneLista(l, dopo),
          l.ol ? h('a', { href: 'https://openlibrary.org' + l.ol, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Scheda del libro ' + l.titolo }, 'Scheda del libro') : null)));
    el.style.setProperty('--suo', U.colore(l.area));
    return el;
  }

  /* Alterna famosi e meno noti, così l'elenco non mostra solo i soliti. */
  function alterna(libri) {
    var a = libri.filter(function (l) { return l.famoso; });
    var b = libri.filter(function (l) { return !l.famoso; });
    var out = [];
    for (var i = 0; i < Math.max(a.length, b.length); i += 1) {
      if (a[i]) out.push(a[i]);
      if (b[i]) out.push(b[i]);
    }
    return out;
  }

  function filtrati() {
    var parole = semplice(filtro.testo).split(' ').filter(Boolean);
    var mie = P.skillScelte();
    return alterna(catalogo.filter(function (l) {
      if (filtro.area && l.area !== filtro.area) return false;
      if (filtro.skill === 'mie' ? mie.indexOf(l.skill) === -1 : filtro.skill && l.skill !== filtro.skill) return false;
      if (filtro.tipo && l.famoso !== (filtro.tipo === 'famosi')) return false;
      if (filtro.livello && String(l.livello) !== filtro.livello) return false;
      if (!parole.length) return true;
      if (l.cerca === null) l.cerca = semplice(l.titolo + ' ' + l.autore);
      return parole.every(function (x) { return l.cerca.indexOf(x) !== -1; });
    }));
  }

  function biblioteca() {
    var elenco = h('ul', { class: 'pg-catalogo' });
    var conta = h('p', { class: 'pg-tenue', role: 'status' });
    var altri = h('button', { class: 'pg-btn pg-btn-pieno', type: 'button' }, 'Mostra altri libri');
    var lista = h('details', { class: 'pg-lista' });
    var trovati = [];
    var mostrati = 0;
    var attesa = null;

    function disegnaLista() {
      var ul = h('ul', { class: 'pg-righe' }, P.stato.daLeggere.map(function (l) {
        return h('li', null,
          h('div', null,
            OL.test(l.key) ? h('a', { href: 'https://openlibrary.org' + l.key, target: '_blank', rel: 'noopener noreferrer' }, l.titolo) : h('strong', null, l.titolo),
            h('span', { class: 'pg-tenue' }, [l.autore, l.anno].filter(Boolean).join(', '))),
          h('button', { class: 'pg-link', type: 'button', onclick: function () {
            var i = inLista(l.key);
            if (i !== -1) P.stato.daLeggere.splice(i, 1);
            P.salva();
            window.App.ridisegna();
          } }, 'Togli'));
      }));
      lista.replaceChildren(h('summary', null, 'La tua lista da leggere (' + P.stato.daLeggere.length + ')'), ul);
      lista.hidden = !P.stato.daLeggere.length;
    }

    function aggiungi() {
      trovati.slice(mostrati, visibili).forEach(function (l) { elenco.append(voce(l, disegnaLista)); });
      mostrati = Math.min(visibili, trovati.length);
      altri.hidden = mostrati >= trovati.length;
      conta.textContent = trovati.length ? trovati.length + (trovati.length === 1 ? ' libro' : ' libri') + ', ne vedi ' + mostrati
        : 'Nessun libro con questi filtri. Prova con "Tutte le skill".';
    }
    function rifai(daCapo) {
      if (daCapo) visibili = PASSO;
      trovati = filtrati();
      mostrati = 0;
      elenco.replaceChildren();
      aggiungi();
    }
    altri.addEventListener('click', function () { visibili += PASSO; aggiungi(); });

    function scelta(nome, voci, dopo) {
      var s = h('select', { name: nome, onchange: function (e) { filtro[nome] = e.target.value; if (dopo) dopo(); rifai(true); } },
        voci.map(function (v) { return h('option', { value: v[0] }, v[1]); }));
      s.value = filtro[nome];
      return s;
    }
    var area = scelta('area', [['', 'Tutte le aree']].concat(P.dati.aree.map(function (a) { return [a.id, a.nome]; })), function () { filtro.skill = ''; skill.value = ''; });
    var skill = scelta('skill', [['mie', 'Le mie skill'], ['', 'Tutte le skill']].concat(Array.from(P.skillMap.values()).map(function (s) { return [s.id, s.nome]; })), function () { filtro.area = ''; area.value = ''; });
    var cerca = h('input', { type: 'search', placeholder: 'Titolo o autore', oninput: function (e) {
      filtro.testo = e.target.value;
      clearTimeout(attesa);
      attesa = setTimeout(function () { rifai(true); }, catalogo.length > 5000 ? 200 : 0);
    } });
    cerca.value = filtro.testo;

    disegnaLista();
    rifai(false);

    return h('section', { class: 'pg-vista pg-larga' },
      h('h1', null, 'Biblioteca'),
      h('p', { class: 'pg-intro' }, catalogo.length + ' libri, famosi e da scoprire.'),
      lista,
      h('div', { class: 'pg-filtri' },
        h('label', null, 'Cerca', cerca),
        h('label', null, 'Area', area),
        h('label', null, 'Skill', skill),
        h('label', null, 'Notorietà', scelta('tipo', [['', 'Tutti'], ['famosi', 'Famosi'], ['scoprire', 'Da scoprire']])),
        h('label', null, 'Livello', scelta('livello', [['', 'Tutti i livelli'], ['1', 'Base'], ['2', 'Intermedio'], ['3', 'Avanzato']]))),
      conta, elenco, h('div', { class: 'pg-stato' }, altri));
  }

  U.viste.libri = function () {
    if (!catalogo.length) {
      U.tinta(null);
      var solo = window.Libri.vista(U);
      var s0 = P.skillMap.get(window.Libri.skillCorrente());
      if (s0) U.tinta(s0.area);
      return solo;
    }
    var bottoni = [['biblioteca', 'Biblioteca'], ['fuori', 'Cerca fuori']].map(function (v) {
      return h('button', { class: 'pg-btn pg-btn-piccolo', type: 'button', 'aria-pressed': String(scheda === v[0]), 'data-fk': 'scheda-' + v[0],
        onclick: function () { scheda = v[0]; window.App.ridisegna(); } }, v[1]);
    });
    U.tinta(null);
    var dentro = scheda === 'fuori' ? window.Libri.vista(U) : biblioteca();
    var s = scheda === 'fuori' && P.skillMap.get(window.Libri.skillCorrente());
    if (s) U.tinta(s.area);
    return h('div', null, h('div', { class: 'pg-vista pg-larga pg-schede', role: 'group', 'aria-label': 'Libri' }, bottoni), dentro);
  };

  /* Uno al giorno, dalle tue skill: un giorno famoso, il giorno dopo uno meno noto. */
  U.libroDelGiorno = function () {
    var mie = P.skillScelte();
    var suoi = catalogo.filter(function (l) { return mie.indexOf(l.skill) !== -1; });
    if (!suoi.length) return null;
    var giorno = Math.floor(Date.parse(P.oggiStr()) / 86400000);
    var turno = suoi.filter(function (l) { return l.famoso === (giorno % 2 === 0); });
    var da = turno.length ? turno : suoi;
    return h('section', { class: 'pg-delgiorno' }, h('h2', null, 'Libro del giorno'),
      voce(da[(Math.floor(giorno / 2) * 37) % da.length], null, 'div'));
  };
})();
