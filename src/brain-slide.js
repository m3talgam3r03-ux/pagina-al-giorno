/* Composizioni delle schede: cinque per le citazioni, video, idee dai libri. Solo testo, mai HTML. */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var h = U.h;
  var GIRO = ['ritratto', 'gigante', 'parole', 'vivo', 'carta'];
  var VUOTE = /^(che|chi|con|per|una|uno|gli|nel|nella|dei|del|della|delle|degli|non|piu|più|sono|come|quando|anche|solo|ogni|questo|questa|quello|quella|essere|suo|sua|tutto|tutti|quale|dove|perche|perché|alla|allo|dalla|sulla|loro|molto|sempre|ancora|senza|sono|siamo|hanno|aveva)$/i;
  var citazione = 0;
  var ripiego = 0;

  function ricomincia() { citazione = 0; ripiego = 0; }

  function parole(testo, classe) {
    var q = h('blockquote', { class: classe });
    testo.split(/\s+/).forEach(function (p, i) {
      var dentro = h('span', { class: 'pg-p' }, p);
      dentro.style.setProperty('--i', String(Math.min(i, 40)));
      q.append(h('span', { class: 'pg-m' }, dentro), ' ');
    });
    return q;
  }

  /* la parola che conta: la più lunga tra quelle non di servizio */
  function chiave(testo) {
    var tutte = testo.match(/[A-Za-zÀ-ÿ]+/g) || [''];
    var buone = tutte.filter(function (p) { return p.length > 3 && !VUOTE.test(p); });
    // corta = può essere enorme
    var corte = buone.filter(function (p) { return p.length < 9; });
    if (corte.length) buone = corte;
    return (buone.length ? buone : tutte).reduce(function (a, b) { return b.length > a.length ? b : a; }, '');
  }

  function taglia(t) { return t.length > 170 ? 'xs' : t.length > 110 ? 's' : t.length > 60 ? 'm' : 'l'; }

  function firma(x) {
    return h('footer', { class: 'pg-firma' },
      h('p', { class: 'pg-autore' }, x.autore),
      x.url ? h('a', { class: 'pg-fonte', href: x.url, target: '_blank', rel: 'noopener noreferrer' }, 'Fonte') : null);
  }

  function testa(x, nuovo) {
    var skill = P.skillMap.get(x.skill);
    var area = P.dati.aree.find(function (a) { return a.id === x.area; });
    return h('p', { class: 'pg-testa-slide' },
      nuovo ? h('span', { class: 'pg-nuovo' }, 'Nuovo') : null,
      h('span', { class: 'pg-slide-skill' }, skill ? skill.nome : area ? area.nome : ''));
  }

  function tela(area) { return h('canvas', { class: 'pg-tela', 'aria-hidden': 'true', 'data-area': area }); }

  function componi(el, x, comp) {
    var fondo = el.querySelector('.pg-fondo');
    var corpo = el.querySelector('.pg-corpo-slide');
    var vecchi = corpo.querySelectorAll(':scope > :not(.pg-testa-slide):not(.pg-nota-salute)');
    vecchi.forEach(function (n) { n.remove(); });
    fondo.replaceChildren();
    el.dataset.comp = comp;
    var pezzi = [];
    if (comp === 'gigante') {
      var k = chiave(x.testo);
      var eco = h('div', { class: 'pg-eco', 'aria-hidden': 'true' });
      for (var i = 0; i < 3; i += 1) eco.append(h('span', null, k + ' ' + k + ' ' + k));
      fondo.append(eco);
      var grande = h('p', { class: 'pg-chiave', 'aria-hidden': 'true' }, k);
      grande.style.setProperty('--n', String(Math.max(k.length, 4)));
      pezzi = [grande, h('blockquote', { class: taglia(x.testo) }, x.testo), firma(x)];
    } else if (comp === 'parole') {
      fondo.append(h('i', { class: 'pg-globo uno' }), h('i', { class: 'pg-globo due' }));
      pezzi = [parole(x.testo, taglia(x.testo)), firma(x)];
    } else if (comp === 'vivo') {
      fondo.append(tela(x.area), h('i', { class: 'pg-anello uno' }), h('i', { class: 'pg-anello due' }));
      pezzi = [h('blockquote', { class: taglia(x.testo) }, x.testo), firma(x)];
    } else if (comp === 'carta') {
      fondo.append(h('i', { class: 'pg-macchia' }));
      pezzi = [h('span', { class: 'pg-virgolette', 'aria-hidden': 'true' }, '“'), h('blockquote', { class: taglia(x.testo) }, x.testo), firma(x)];
    } else {
      fondo.append(h('div', { class: 'pg-iniziale', 'aria-hidden': 'true' }, (x.autore || 'P').slice(0, 1)));
      pezzi = [h('blockquote', { class: taglia(x.testo) }, x.testo), firma(x)];
    }
    var nota = corpo.querySelector('.pg-nota-salute');
    pezzi.forEach(function (n) { corpo.insertBefore(n, nota); });
  }

  /* prova il ritratto: se non c'è, la scheda cambia composizione */
  function ritratto(el, x) {
    var alt = ripiego++ % 2 ? 'vivo' : 'parole';
    function senza() { componi(el, x, alt); if (el.dopoRitratto) el.dopoRitratto(); }
    window.Ritratto(x.autore).then(function (r) {
      if (!r) { senza(); return; }
      var img = h('img', { class: 'pg-foto', alt: '', referrerpolicy: 'no-referrer', decoding: 'async' });
      var seconda = false;
      img.addEventListener('error', function () {
        if (!seconda && r.riserva) { seconda = true; img.src = r.riserva; } else senza();
      });
      img.addEventListener('load', function () {
        el.classList.add('con-foto');
        el.sfondo = img.src;
        if (el.dopoRitratto) el.dopoRitratto();
      });
      img.src = r.src;
      el.querySelector('.pg-fondo').replaceChildren(img, h('i', { class: 'pg-tinta-foto' }));
      el.querySelector('.pg-corpo-slide .pg-firma').append(
        h('a', { class: 'pg-credito', href: r.pagina, target: '_blank', rel: 'noopener noreferrer' }, 'Foto: Wikipedia'));
    });
  }

  function idea(el, x) {
    var p = P.perId.get(x.pageId);
    var fondo = el.querySelector('.pg-fondo');
    var corpo = el.querySelector('.pg-corpo-slide');
    var libro = p ? p.libro : { titolo: x.originale, autore: x.autore };
    if (Number.isInteger(libro.cover) && libro.cover > 0) {
      var url = 'https://covers.openlibrary.org/b/id/' + libro.cover + '-M.jpg?default=false';
      var sfocata = h('img', { class: 'pg-sfocata', alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', src: url });
      sfocata.addEventListener('error', function () { sfocata.remove(); });
      fondo.append(sfocata);
      el.sfondo = url;
    }
    var volume = h('div', { class: 'pg-volume' }, U.copertinaLibro(libro, 'grande', true));
    corpo.append(h('div', { class: 'pg-teca' }, volume), h('h2', null, x.originale), h('p', { class: 'pg-idea' }, x.testo),
      h('p', { class: 'pg-autore' }, x.autore),
      p ? h('a', { class: 'pg-btn pg-leggi', href: '#/pagina/' + encodeURIComponent(p.id) }, 'Leggi la pagina') : null);
  }

  /* x: elemento del feed. Ritorna l'articolo senza i tasti laterali. */
  function crea(x, nuovo) {
    var colori = window.Fondi.palette(x.area);
    var corpo = h('div', { class: 'pg-corpo-slide' }, testa(x, nuovo));
    var el = h('article', { class: 'pg-slide', 'data-tipo': x.tipo, 'data-area': x.area },
      h('div', { class: 'pg-scena' },
        h('div', { class: 'pg-fondo', 'aria-hidden': 'true' }),
        h('div', { class: 'pg-velo', 'aria-hidden': 'true' }),
        corpo));
    el.style.setProperty('--a', colori.a);
    el.style.setProperty('--b', colori.b);
    el.style.setProperty('--f', colori.f);
    el.dato = x;
    if (U.eSalute(x.area)) corpo.append(U.notaSalute());
    var nota = corpo.querySelector('.pg-nota-salute');

    if (x.tipo === 'video') {
      el.dataset.comp = x.verticale ? 'corto' : 'video';
      el.sfondo = window.Filmati.miniatura(x.video);
      el.querySelector('.pg-fondo').append(window.Filmati.immagine(x.video, 'pg-sfocata'));
      el.querySelector('.pg-scena').insertBefore(window.Filmati.palco(x), corpo);
      [h('h2', null, x.testo), h('p', { class: 'pg-autore' }, x.autore),
        h('a', { class: 'pg-fonte', href: x.url, target: '_blank', rel: 'noopener noreferrer' }, 'Apri su YouTube')
      ].forEach(function (n) { corpo.insertBefore(n, nota); });
    } else if (x.tipo === 'idea') {
      el.dataset.comp = 'libro';
      idea(el, x);
      if (nota) corpo.append(nota);
    } else {
      var comp = GIRO[citazione++ % GIRO.length];
      componi(el, x, comp);
      if (comp === 'ritratto') ritratto(el, x);
    }
    return el;
  }

  /* rimpicciolisce il testo finché la scheda sta nello schermo */
  function adatta(el) {
    var corpo = el.querySelector('.pg-corpo-slide');
    var k = el.querySelector('.pg-chiave');
    if (k && k.clientWidth) {
      k.style.fontSize = '';
      var s = parseFloat(getComputedStyle(k).fontSize);
      for (var j = 0; j < 20 && k.scrollWidth > k.clientWidth + 1; j += 1) k.style.fontSize = (s *= 0.94) + 'px';
    }
    var q = el.querySelector('blockquote, .pg-idea');
    if (!corpo || !q || !corpo.clientHeight) return;
    q.style.fontSize = '';
    var px = parseFloat(getComputedStyle(q).fontSize);
    for (var i = 0; i < 12 && corpo.scrollHeight > corpo.clientHeight + 2 && px > 17; i += 1) {
      px -= 1.5;
      q.style.fontSize = px + 'px';
    }
  }

  window.Schede = { crea: crea, adatta: adatta, ricomincia: ricomincia };
})();
