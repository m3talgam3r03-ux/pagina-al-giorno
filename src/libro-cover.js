/* Copertina del libro: disegnata subito con titolo e autore, coperta dalla foto vera quando arriva. */
(function () {
  'use strict';
  var U = window.UI;
  var h = U.h;

  /* taglia: 'grande' (Oggi e testata) o 'piccola' (liste) */
  U.copertinaLibro = function (libro, taglia, pigra) {
    var grande = taglia === 'grande';
    var box = h('div', { class: 'pg-vol pg-vol-' + (grande ? 'grande' : 'piccola'), role: 'img', 'aria-label': 'Copertina di ' + libro.titolo + ', di ' + libro.autore },
      h('div', { class: 'pg-vol-disegno', 'aria-hidden': 'true' },
        h('strong', null, libro.titolo),
        h('span', null, libro.autore)));
    if (Number.isInteger(libro.cover) && libro.cover > 0) {
      var img = h('img', {
        alt: '', width: grande ? '160' : '56', height: grande ? '240' : '84',
        loading: pigra ? 'lazy' : 'eager', decoding: 'async', referrerpolicy: 'no-referrer'
      });
      img.addEventListener('error', function () { img.remove(); });
      // default=false: se la copertina non esiste arriva un errore, non un'immagine vuota
      img.src = 'https://covers.openlibrary.org/b/id/' + libro.cover + (grande ? '-L' : '-M') + '.jpg?default=false';
      box.append(img);
    }
    return box;
  };
})();
