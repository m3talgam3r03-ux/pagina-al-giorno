/* Video del feed: un solo riquadro YouTube alla volta, parte muto, miniatura finché non va in onda. */
(function () {
  'use strict';
  var U = window.UI;
  var h = U.h;
  var YT = 'https://www.youtube-nocookie.com';
  var fermo = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ora = null; // {slide, cornice, attese, inPausa}

  function miniatura(id) { return 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; }
  function immagine(id, classe) {
    var img = h('img', { class: classe, src: miniatura(id), alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' });
    img.addEventListener('error', function () { img.hidden = true; });
    return img;
  }

  /* x: elemento del feed. Ritorna il palco (miniatura, grande tasto, avvisi). */
  function palco(x) {
    var schermo = h('div', { class: 'pg-schermo' }, immagine(x.video, 'pg-poster'));
    var box = h('div', { class: 'pg-palco' + (x.verticale ? ' verticale' : '') }, schermo,
      h('button', { class: 'pg-play', type: 'button', 'aria-label': 'Riproduci o metti in pausa ' + x.testo,
        onclick: function (e) { e.stopPropagation(); tocco(box.closest('.pg-slide')); } }, U.icona('play')),
      h('button', { class: 'pg-audio', type: 'button', hidden: true, onclick: function (e) { e.stopPropagation(); audio(box); } }, 'Tocca per l\'audio'));
    return box;
  }

  function comando(nome, argomenti) {
    if (!ora || !ora.cornice.contentWindow) return;
    ora.cornice.contentWindow.postMessage(JSON.stringify({ event: 'command', func: nome, args: argomenti || [] }), YT);
  }

  function messaggio(box, testo) {
    var vecchio = box.querySelector('.pg-fuori');
    if (vecchio) vecchio.remove();
    box.append(testo);
  }
  function apriFuori(x) {
    return h('a', { class: 'pg-fuori', href: x.url, target: '_blank', rel: 'noopener noreferrer' }, 'Apri su YouTube');
  }

  function accendi(slide) {
    var x = slide.dato;
    var box = slide.querySelector('.pg-palco');
    if (!box || (ora && ora.slide === slide)) return;
    spegni();
    if (navigator.onLine === false) {
      messaggio(box, h('p', { class: 'pg-fuori', role: 'status' }, 'Sei senza connessione: il video parte quando torni in rete.'));
      return;
    }
    // da file YouTube rifiuta il riquadro: si apre sul sito
    if (!/^https?:$/.test(location.protocol)) { messaggio(box, apriFuori(x)); return; }
    var cornice = h('iframe', {
      src: YT + '/embed/' + x.video + '?autoplay=1&mute=1&playsinline=1&loop=1&playlist=' + x.video +
        '&controls=0&rel=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin),
      title: x.testo, tabindex: '-1', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
      referrerpolicy: 'strict-origin-when-cross-origin'
    });
    ora = { slide: slide, cornice: cornice, attese: [], inPausa: false };
    var mio = ora;
    cornice.addEventListener('load', function () {
      if (ora !== mio) return;
      var ascolta = function () {
        if (ora !== mio || !cornice.contentWindow) return;
        cornice.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: x.video }), YT);
        comando('addEventListener', ['onError']);
      };
      ascolta();
      mio.attese.push(setTimeout(ascolta, 600));
      // se il lettore non risponde affatto, scopri comunque il riquadro
      mio.attese.push(setTimeout(function () { if (!mio.risposto) inOnda(mio); }, 4000));
      // se dopo un po' non è partito (autoplay bloccato) si può toccare il lettore di YouTube
      mio.attese.push(setTimeout(function () {
        if (ora !== mio || mio.partito) return;
        inOnda(mio);
        slide.querySelector('.pg-palco').classList.add('a-mano');
      }, 9000));
    });
    box.querySelector('.pg-schermo').append(cornice);
    box.querySelector('.pg-audio').hidden = false;
    box.classList.add('carica');
  }

  function inOnda(mio) {
    if (ora !== mio) return;
    var box = mio.slide.querySelector('.pg-palco');
    box.classList.remove('carica');
    box.classList.add('in-onda');
  }

  window.addEventListener('message', function (e) {
    if (!ora || e.origin !== YT || e.source !== ora.cornice.contentWindow) return;
    var d;
    try { d = JSON.parse(e.data); } catch (err) { return; }
    var box = ora.slide.querySelector('.pg-palco');
    ora.risposto = true;
    if (d.event === 'onError') {
      var x = ora.slide.dato;
      spegni();
      messaggio(box, apriFuori(x));
      return;
    }
    var stato = d.info && typeof d.info === 'object' ? d.info.playerState : d.event === 'onStateChange' ? d.info : undefined;
    if (stato === 1) { ora.partito = true; box.classList.remove('a-mano'); inOnda(ora); }
  });

  function audio(box) {
    comando('unMute');
    comando('setVolume', [100]);
    comando('playVideo');
    box.querySelector('.pg-audio').hidden = true;
  }

  /* un tocco: pausa o play (se il video non c'è ancora, lo avvia) */
  function tocco(slide) {
    if (!ora || ora.slide !== slide) { accendi(slide); return; }
    ora.inPausa = !ora.inPausa;
    comando(ora.inPausa ? 'pauseVideo' : 'playVideo');
    slide.querySelector('.pg-palco').classList.toggle('in-pausa', ora.inPausa);
  }

  function spegni() {
    if (!ora) return;
    ora.attese.forEach(clearTimeout);
    var box = ora.slide.querySelector('.pg-palco');
    ora.cornice.remove();
    box.classList.remove('carica', 'in-onda', 'in-pausa', 'a-mano');
    box.querySelector('.pg-audio').hidden = true;
    ora = null;
  }

  /* la scheda è diventata quella attiva */
  function attiva(slide) {
    if (ora && ora.slide !== slide) spegni();
    if (slide.querySelector('.pg-palco') && !fermo.matches) accendi(slide);
  }

  window.Filmati = { palco: palco, attiva: attiva, tocco: tocco, spegni: spegni, immagine: immagine, miniatura: miniatura };
})();
