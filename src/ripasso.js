/* Logica pura del ripasso a intervalli e dell'"L'hai messo in pratica?". Niente DOM: si prova con node.
   Un giorno è una stringa AAAA-MM-GG. */
(function (radice) {
  'use strict';
  var PASSI = [1, 3, 7, 14, 30];
  var MASSIMO = 3000;
  var TENTATIVI = 2;

  function piu(giorno, n) {
    var p = giorno.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }
  function eGiorno(x) { return typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x); }

  /* Mette un elemento in ripasso (prima volta tra 1 giorno). Se c'è già non lo azzera.
     voce: {id, pageId, zona?, par?, testo?} */
  function aggiungi(registro, voce, oggi) {
    if (!voce || !voce.id || registro.some(function (x) { return x.id === voce.id; })) return false;
    registro.push({ id: voce.id, pageId: voce.pageId, zona: voce.zona || null, par: Number.isInteger(voce.par) ? voce.par : null,
      testo: voce.testo || '', passo: 0, prossimo: piu(oggi, PASSI[0]), fatti: 0 });
    if (registro.length > MASSIMO) registro.shift();
    return true;
  }

  function togli(registro, id) {
    var i = registro.findIndex(function (x) { return x.id === id; });
    if (i !== -1) registro.splice(i, 1);
    return i !== -1;
  }

  /* Da ripassare oggi: scaduti o in scadenza, i più vecchi prima. */
  function dovuti(registro, oggi) {
    return registro.filter(function (x) { return x.prossimo <= oggi; })
      .sort(function (a, b) { return a.prossimo < b.prossimo ? -1 : a.prossimo > b.prossimo ? 1 : 0; });
  }

  /* "La ricordo": avanza di un passo. Dopo l'ultimo (30 giorni) l'elemento è imparato e esce. */
  function ricordo(registro, id, oggi) {
    var x = registro.find(function (y) { return y.id === id; });
    if (!x) return null;
    x.fatti += 1;
    if (x.passo >= PASSI.length - 1) { togli(registro, id); return { imparato: true, giorni: 0 }; }
    x.passo += 1;
    x.prossimo = piu(oggi, PASSI[x.passo]);
    return { imparato: false, giorni: PASSI[x.passo] };
  }

  /* "Non la ricordo": ricomincia da 1 giorno. */
  function scordato(registro, id, oggi) {
    var x = registro.find(function (y) { return y.id === id; });
    if (!x) return null;
    x.passo = 0;
    x.prossimo = piu(oggi, PASSI[0]);
    return { giorni: PASSI[0] };
  }

  /* Pagine lette tra ieri e tre giorni fa, senza risposta (o con "non ancora" da riproporre). */
  function daPraticare(lette, pratica, oggi) {
    var ieri = piu(oggi, -1);
    var limite = piu(oggi, -3);
    return Object.keys(lette).filter(function (id) {
      var q = lette[id];
      if (!eGiorno(q) || q > ieri || q < limite) return false;
      var r = pratica[id];
      return !r || (r.esito === 'no' && r.tentativi < TENTATIVI && r.prossimo <= oggi);
    }).sort(function (a, b) { return lette[b].localeCompare(lette[a]); });
  }

  function rispondi(pratica, id, esito, oggi) {
    var prima = pratica[id] || { tentativi: 0 };
    pratica[id] = { esito: esito === 'si' ? 'si' : 'no', data: oggi, tentativi: prima.tentativi + 1, prossimo: piu(oggi, 1) };
    return pratica[id];
  }

  function messeInPratica(pratica) {
    return Object.keys(pratica).filter(function (id) { return pratica[id].esito === 'si'; }).length;
  }

  /* Ripulisce quello che arriva da fuori (memoria o copia importata). */
  function pulisciRegistro(grezzo) {
    if (!Array.isArray(grezzo)) return [];
    return grezzo.slice(0, MASSIMO).filter(function (x) {
      return x && typeof x === 'object' && typeof x.id === 'string' && x.id && typeof x.pageId === 'string' && eGiorno(x.prossimo);
    }).map(function (x) {
      return { id: x.id.slice(0, 200), pageId: x.pageId.slice(0, 200), zona: x.zona === 'p' || x.zona === 'a' ? x.zona : null,
        par: Number.isInteger(x.par) && x.par >= 0 && x.par < 500 ? x.par : null,
        testo: typeof x.testo === 'string' ? x.testo.slice(0, 2000) : '',
        passo: Number.isInteger(x.passo) ? Math.min(PASSI.length - 1, Math.max(0, x.passo)) : 0,
        prossimo: x.prossimo, fatti: Number.isInteger(x.fatti) && x.fatti >= 0 ? Math.min(x.fatti, 1000) : 0 };
    });
  }
  function pulisciPratica(grezzo) {
    var out = {};
    if (!grezzo || typeof grezzo !== 'object' || Array.isArray(grezzo)) return out;
    Object.keys(grezzo).slice(0, 5000).forEach(function (id) {
      var r = grezzo[id];
      if (['__proto__', 'constructor', 'prototype'].indexOf(id) !== -1 || !r || typeof r !== 'object') return;
      if (r.esito !== 'si' && r.esito !== 'no') return;
      out[id] = { esito: r.esito, data: eGiorno(r.data) ? r.data : '', tentativi: Number.isInteger(r.tentativi) ? Math.min(r.tentativi, 9) : 1,
        prossimo: eGiorno(r.prossimo) ? r.prossimo : '2000-01-01' };
    });
    return out;
  }

  var Ripasso = {
    PASSI: PASSI, piu: piu, aggiungi: aggiungi, togli: togli, dovuti: dovuti, ricordo: ricordo, scordato: scordato,
    daPraticare: daPraticare, rispondi: rispondi, messeInPratica: messeInPratica,
    pulisciRegistro: pulisciRegistro, pulisciPratica: pulisciPratica
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Ripasso;
  else radice.Ripasso = Ripasso;
})(typeof window !== 'undefined' ? window : this);
