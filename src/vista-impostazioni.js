/* Impostazioni: promemoria quotidiano (evento di calendario) e copia dei dati. */
(function () {
  'use strict';
  var P = window.Pagina;
  var U = window.UI;
  var h = U.h;

  function scarica(testo, tipo, nome) {
    var url = URL.createObjectURL(new Blob([testo], { type: tipo }));
    var a = h('a', { href: url, download: nome });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* Prepara il file .ics (ogni giorno a quell'ora) e lo scarica. */
  function scaricaPromemoria(ora) {
    var web = /^https?:$/.test(location.protocol);
    P.stato.promemoria = ora;
    P.salva();
    scarica(window.Calendario.ics(ora, web ? location.origin + location.pathname : '', new Date()), 'text/calendar', 'pagina-promemoria.ics');
    U.avviso('Evento preparato: aprilo con il calendario');
  }

  function promemoria() {
    var web = /^https?:$/.test(location.protocol);
    var ora = h('input', { type: 'time', id: 'pg-ora', required: true, onchange: function (e) {
      if (window.Calendario.eOra(e.target.value)) { P.stato.promemoria = e.target.value; P.salva(); }
    } });
    ora.value = P.stato.promemoria || '08:00';
    return h('div', { class: 'pg-blocco' }, h('h2', null, 'Promemoria quotidiano'),
      h('p', null, 'Un\'app senza server non può avvisarti a app chiusa: scarica un evento che si apre con il calendario del telefono e ti avvisa ogni giorno.'),
      h('label', { for: 'pg-ora' }, 'A che ora?', ora),
      h('div', { class: 'pg-segmenti' },
        h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'promemoria', onclick: function () {
          var v = window.Calendario.eOra(ora.value) ? ora.value : '';
          if (!v) { U.avviso('Scegli un\'ora valida.'); return; }
          scaricaPromemoria(v);
        } }, 'Scarica l\'evento per il calendario')),
      web ? null : h('p', { class: 'pg-tenue' }, 'Qui l\'app è aperta da un file, quindi nell\'evento non c\'è il link.'));
  }

  function copia() {
    var file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: function (e) {
      var f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (f.size > 5e6) { U.avviso('File troppo grande per essere una copia di Pagina. I tuoi dati non sono cambiati.'); return; }
      f.text().then(function (testo) {
        var esame;
        try { esame = P.esaminaCopia(testo); } catch (err) { U.avviso('Questo file non è una copia di Pagina. I tuoi dati non sono cambiati.'); return; }
        var r = esame.riepilogo;
        function n(q, uno, molti) { return q + ' ' + (q === 1 ? uno : molti); }
        var elenco = [n(r.skill, 'skill', 'skill'), n(r.letti, 'pagina letta', 'pagine lette'), n(r.salvati, 'salvato', 'salvati'), n(r.preferiti, 'preferito', 'preferiti'), n(r.ripasso, 'idea in ripasso', 'idee in ripasso')].join(', ');
        if (!window.confirm('La copia' + (r.creata ? ' del ' + r.creata : '') + ' contiene: ' + elenco + '.\n\nSostituisce i dati che hai ora su questo dispositivo. Continuare?')) return;
        P.applicaCopia(esame.dati);
        window.App.preferenze();
        window.App.ridisegna();
        U.avviso('Dati ripristinati');
      }, function () { U.avviso('Non sono riuscito a leggere il file. I tuoi dati non sono cambiati.'); });
    } });
    return h('div', { class: 'pg-blocco' }, h('h2', null, 'Cambio telefono e copia dei dati'),
      h('p', null, 'I tuoi dati stanno solo su questo dispositivo. Salva un file con skill, salvati, preferiti, pagine lette, ripasso e impostazioni; sul nuovo telefono ripristinalo da qui.'),
      h('div', { class: 'pg-segmenti' },
        h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'copia-salva', onclick: function () {
          scarica(P.esporta(), 'application/json', 'pagina-copia-dati-' + P.oggiStr() + '.json');
          U.avviso('Copia preparata');
        } }, 'Salva una copia dei miei dati'),
        h('button', { class: 'pg-btn', type: 'button', 'data-fk': 'copia-ripristina', onclick: function () { file.click(); } }, 'Ripristina da una copia')),
      file);
  }

  U.scaricaPromemoria = scaricaPromemoria;
  U.impostazioniExtra = function () { return [promemoria(), copia()]; };
})();
