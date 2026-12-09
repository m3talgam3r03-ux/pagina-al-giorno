/* Logica pura del feed: niente DOM e niente memoria del browser, si prova con node.
   Un elemento è {k, tipo, skill, quando?}. */
(function (radice) {
  'use strict';
  var MASSIMO_VISTI = 6000;
  var MASSIMO_ESCLUSI = 3000;
  var GIORNI_NUOVO = 7;
  var SPINTE = { salvato: 3, tolto: -3, lungo: 1, saltato: -0.5, no: -3, annulla: 3 };

  /* Impronta corta e stabile (FNV-1a). */
  function impronta(testo) {
    var x = 2166136261;
    for (var i = 0; i < testo.length; i += 1) {
      x ^= testo.charCodeAt(i);
      x = Math.imul(x, 16777619);
    }
    return (x >>> 0).toString(36);
  }

  /* Numero tra 0 e 1 che dipende da dispositivo, giorno ed elemento. */
  function sorte(seme, giorno, id) {
    var x = parseInt(impronta(seme + '|' + giorno + '|' + id), 36) + 0x6D2B79F5;
    x = Math.imul(x ^ (x >>> 15), 1 | x);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return (((x ^ (x >>> 14)) >>> 0) + 1) / 4294967297;
  }

  function peso(interessi, skill) { return Math.exp(((interessi && interessi[skill]) || 0) / 4); }

  function eNuovo(x, adesso) {
    var q = Date.parse(x.quando || '');
    return Number.isFinite(q) && adesso - q < GIORNI_NUOVO * 86400000;
  }

  /* Estrazione pesata (le skill preferite escono prima) e poi un tipo per volta. */
  function ordina(lista, o) {
    var perTipo = new Map();
    lista.forEach(function (x) {
      if (!perTipo.has(x.tipo)) perTipo.set(x.tipo, []);
      perTipo.get(x.tipo).push({ x: x, voto: Math.log(sorte(o.seme, o.giorno, x.id)) / peso(o.interessi, x.skill) });
    });
    var mazzi = Array.from(perTipo.values()).map(function (m) {
      return m.sort(function (a, b) { return b.voto - a.voto; });
    });
    var out = [];
    for (var i = 0; out.length < lista.length; i += 1) {
      mazzi.forEach(function (m) { if (m[i]) out.push(m[i].x); });
    }
    return out;
  }

  /* o: {elementi, visti, esclusi, interessi, seme, giorno, adesso}
     Ritorna prossimo(): {x, nuovo} | {fine: true} | null. */
  function crea(o) {
    var quando = new Map((o.visti || []).map(function (id, i) { return [id, i]; }));
    var no = new Set(o.esclusi || []);
    var presi = new Set();
    var buoni = [];
    o.elementi.forEach(function (e) {
      var id = impronta(e.k);
      if (no.has(id) || presi.has(id)) return;
      presi.add(id);
      buoni.push({ id: id, tipo: e.tipo, skill: e.skill, quando: e.quando, dato: e });
    });
    var inediti = buoni.filter(function (x) { return !quando.has(x.id); });
    var nuovi = inediti.filter(function (x) { return eNuovo(x, o.adesso); });
    var altri = inediti.filter(function (x) { return !eNuovo(x, o.adesso); });
    var coda = ordina(nuovi, o).map(function (x) { return { x: x.dato, nuovo: true }; })
      .concat(ordina(altri, o).map(function (x) { return { x: x.dato, nuovo: false }; }));
    // solo quando gli inediti finiscono: avviso e poi i visti da più tempo
    var vecchi = buoni.filter(function (x) { return quando.has(x.id); })
      .sort(function (a, b) { return quando.get(a.id) - quando.get(b.id); })
      .map(function (x) { return { x: x.dato, nuovo: false }; });
    var finito = false;
    var giro = 0;
    return function prossimo() {
      if (coda.length) return coda.shift();
      if (!buoni.length) return null;
      if (!finito) { finito = true; return { fine: true }; }
      if (!vecchi.length) {
        vecchi = ordina(buoni, { seme: o.seme, giorno: o.giorno + '-' + (giro += 1), interessi: o.interessi })
          .map(function (x) { return { x: x.dato, nuovo: false }; });
      }
      return vecchi.shift();
    };
  }

  /* Un video una scheda sì e una no, a partire dalla prima; nelle altre due citazioni e un'idea.
     Ogni tipo ha il suo mazzo (mai visti prima). I video visti tornano, i più vecchi, quando quelli
     nuovi finiscono, perché il ritmo resti; l'avviso esce quando è finito tutto. */
  var RITMI = {
    misto: ['video', 'citazione', 'video', 'idea', 'video', 'citazione'],
    video: ['video', 'citazione', 'video', 'citazione', 'video', 'idea', 'video', 'citazione'],
    leggere: ['video', 'idea', 'citazione', 'idea', 'video', 'idea', 'idea', 'citazione']
  };
  RITMI.ascoltare = RITMI.leggere;
  function alterna(o) {
    var gia = new Set((o.visti || []).concat(o.esclusi || []));
    var mazzi = ['video', 'citazione', 'idea'].map(function (tipo) {
      var suoi = o.elementi.filter(function (x) { return x.tipo === tipo; });
      var mai = new Set(suoi.map(function (x) { return impronta(x.k); }).filter(function (id) { return !gia.has(id); }));
      return { tipo: tipo, n: suoi.length, prossimo: crea(Object.assign({}, o, { elementi: suoi })), restano: mai.size };
    });
    var turno = 0;
    var detto = false;
    function pesca(m) {
      var x = m.prossimo();
      if (x && x.fine) x = m.prossimo();
      if (x && m.restano) m.restano -= 1;
      return x;
    }
    return function prossimo() {
      if (!detto && o.elementi.length && mazzi.every(function (m) { return !m.restano; })) { detto = true; return { fine: true }; }
      var ritmo = RITMI[o.preferenza] || RITMI.misto;
      var tipo = ritmo[turno % ritmo.length];
      turno += 1;
      // fuori dai video si ripete solo quando non resta nulla di mai visto
      function vicino(m) {
        if (tipo === 'video') return m.tipo === 'video' ? (m.n ? 0 : 9) : (m.restano ? 1 : 3);
        if (m.tipo === 'video') return 5;
        return (m.restano ? 0 : 2) + (m.tipo === tipo ? 0 : 1);
      }
      var ordine = mazzi.slice().sort(function (a, b) { return vicino(a) - vicino(b); });
      var x = null;
      for (var i = 0; !x && i < ordine.length; i += 1) x = pesca(ordine[i]);
      return x;
    };
  }

  /* Sposta in fondo (visto adesso) e limita la lunghezza. */
  function segnaVisto(visti, k) {
    var id = impronta(k);
    var i = visti.indexOf(id);
    if (i !== -1) visti.splice(i, 1);
    visti.push(id);
    if (visti.length > MASSIMO_VISTI) visti.splice(0, visti.length - MASSIMO_VISTI);
    return visti;
  }

  function reagisci(interessi, skill, evento) {
    if (!skill || !(evento in SPINTE)) return interessi;
    interessi[skill] = Math.min(12, Math.max(-6, (interessi[skill] || 0) + SPINTE[evento]));
    return interessi;
  }

  var Feed = {
    crea: crea, alterna: alterna, impronta: impronta, segnaVisto: segnaVisto, reagisci: reagisci, peso: peso, eNuovo: eNuovo,
    MASSIMO_VISTI: MASSIMO_VISTI, MASSIMO_ESCLUSI: MASSIMO_ESCLUSI
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Feed;
  else radice.Feed = Feed;
})(typeof window !== 'undefined' ? window : this);
