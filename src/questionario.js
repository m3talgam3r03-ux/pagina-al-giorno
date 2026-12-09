/* Il questionario della prima apertura: dalle risposte alle impostazioni. Logica pura, si prova con node.
   dati: {aree: [{id, nome, skills: [{id, nome}]}], pagine: [{id, skill, livello, paragrafi}]} */
(function (radice) {
  'use strict';

  var MASSIMO_PER_AREA = 3;
  var MINUTI = { 3: 1, 5: 3, 10: 5 };           // minuti al giorno -> pagine al giorno
  var MODI = ['leggere', 'ascoltare', 'video', 'misto'];
  var FATICHE = ['si', 'poco', 'no'];
  var BLOCCHI = ['tempo', 'costanza', 'inizio', 'distrazione', 'scoraggio'];
  var ORE = { mattina: '08:00', pranzo: '13:00', sera: '20:00' };
  var VIETATE = ['__proto__', 'constructor', 'prototype'];

  var ESEMPI = {
    business: 'Risparmiare, vendere, trattare un prezzo',
    crescita: 'Abitudini, concentrazione, emozioni',
    salute: 'Dormire, mangiare, ridurre lo stress',
    sport: 'Forza, recupero, testa da atleta'
  };

  var OBIETTIVI = {
    'finanza-personale': 'Vorrei gestire meglio i miei soldi',
    marketing: 'Vorrei farmi conoscere e scegliere di più',
    negoziazione: 'Vorrei ottenere accordi migliori',
    vendita: 'Vorrei vendere di più',
    abitudini: 'Vorrei mantenere le abitudini',
    comunicazione: 'Vorrei parlare e ascoltare meglio',
    concentrazione: 'Vorrei concentrarmi di più',
    'gestione-emozioni': 'Vorrei gestire meglio le emozioni',
    alimentazione: 'Vorrei mangiare meglio',
    longevita: 'Vorrei stare bene a lungo',
    sonno: 'Vorrei dormire meglio',
    stress: 'Vorrei gestire meglio lo stress',
    forza: 'Vorrei diventare più forte',
    'mentalita-atleta': 'Vorrei avere la testa da atleta',
    recupero: 'Vorrei recuperare meglio dopo l\'allenamento',
    resistenza: 'Vorrei avere più fiato e resistenza'
  };

  var CONSIGLI = {
    tempo: 'Anche pochi minuti contano. Una pagina al giorno basta.',
    costanza: 'Meglio poco ogni giorno che tanto ogni tanto. Usa il promemoria.',
    inizio: 'Parti dalla pagina facile che ti proponiamo. Poi si sale piano.',
    distrazione: 'Tocca "Concentrazione" mentre leggi: i blocchi che non leggi si attenuano.',
    scoraggio: 'Ogni pagina è piccola. Salva solo quello che ti serve.'
  };
  // il blocco indica da dove cominciare, se quella skill è tra le scelte
  var BLOCCO_SKILL = { costanza: 'abitudini', distrazione: 'concentrazione', scoraggio: 'gestione-emozioni' };

  function obiettivoDi(skill, nome) { return OBIETTIVI[skill] || 'Vorrei migliorare in ' + (nome || skill); }

  function vuote() { return { aree: [], obiettivi: {}, partenza: {}, tempo: 0, modo: '', fatica: '', blocchi: [], promemoria: '', frase: '' }; }

  function areaDi(dati, id) { return dati.aree.find(function (a) { return a.id === id; }) || null; }
  /* Le aree scelte davvero, nell'ordine dei dati. */
  function areeEsplicite(r, dati) {
    var voluto = (r.aree || []).filter(function (id) { return areaDi(dati, id); });
    return dati.aree.filter(function (a) { return voluto.indexOf(a.id) !== -1; }).map(function (a) { return a.id; });
  }
  /* Per costruire le impostazioni: se non ne hai scelta nessuna, tutte (con poche skill ciascuna). */
  function areeScelte(r, dati) {
    var e = areeEsplicite(r, dati);
    return e.length ? e : dati.aree.map(function (a) { return a.id; });
  }

  /* L'elenco delle schermate, che dipende dalle aree scelte. */
  function passi(r, dati) {
    var out = ['aree'];
    var aree = areeEsplicite(r, dati);
    aree.forEach(function (a) { out.push('obiettivi:' + a); });
    if (aree.length) out.push('partenza');
    return out.concat(['tempo', 'modo', 'fatica', 'blocchi', 'promemoria', 'frase', 'fine']);
  }
  function indice(r, dati, passo) { var i = passi(r, dati).indexOf(passo); return i === -1 ? 0 : i; }
  function successivo(r, dati, passo) { var p = passi(r, dati); return p[Math.min(p.length - 1, indice(r, dati, passo) + 1)]; }
  function precedente(r, dati, passo) { var p = passi(r, dati); return p[Math.max(0, indice(r, dati, passo) - 1)]; }

  function frase(t) {
    return String(t || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
  }

  /* Dalle risposte (anche incomplete o saltate) alle impostazioni. */
  function applica(r, dati) {
    var esplicite = areeEsplicite(r, dati);
    var aree = areeScelte(r, dati);
    var skills = [];
    var livelli = {};
    aree.forEach(function (id) {
      var area = areaDi(dati, id);
      var validi = area.skills.map(function (s) { return s.id; });
      var scelte = ((r.obiettivi || {})[id] || []).filter(function (s) { return validi.indexOf(s) !== -1; }).slice(0, MASSIMO_PER_AREA);
      if (!scelte.length) scelte = validi.slice(0, esplicite.length ? 2 : 1);
      var liv = [1, 2, 3].indexOf((r.partenza || {})[id]) !== -1 ? r.partenza[id] : 1;
      scelte.forEach(function (s) { skills.push(s); livelli[s] = liv; });
    });
    var fatica = FATICHE.indexOf(r.fatica) !== -1 ? r.fatica : 'no';
    var modo = MODI.indexOf(r.modo) !== -1 ? r.modo : 'misto';
    return {
      aree: aree, skills: skills, livelli: livelli,
      perGiorno: MINUTI[r.tempo] || 1,
      preferenza: modo,
      ascolto: modo === 'ascoltare',
      // "no" non cambia nulla: la lettura facile resta com'è
      facile: fatica === 'no' ? null : true,
      concentrazione: fatica === 'si' ? true : null,
      testoMinimo: fatica === 'si' ? 1.25 : fatica === 'poco' ? 1.1 : 0,
      promemoria: ORE[r.promemoria] || '',
      obiettivo: frase(r.frase),
      blocchi: (r.blocchi || []).filter(function (b) { return BLOCCHI.indexOf(b) !== -1; })
    };
  }

  function parole(p) { return (p.paragrafi || []).join(' ').split(/\s+/).length; }

  /* La prima pagina: parte da dove dice il blocco, al livello più facile se serve. */
  function primaPagina(r, dati, lette) {
    var x = applica(r, dati);
    lette = lette || {};
    var ordine = [];
    x.blocchi.forEach(function (b) { if (BLOCCO_SKILL[b] && x.skills.indexOf(BLOCCO_SKILL[b]) !== -1) ordine.push(BLOCCO_SKILL[b]); });
    x.skills.forEach(function (s) { if (ordine.indexOf(s) === -1) ordine.push(s); });
    var facile = x.blocchi.some(function (b) { return ['costanza', 'inizio', 'scoraggio', 'tempo'].indexOf(b) !== -1; });
    var breve = x.blocchi.indexOf('tempo') !== -1;
    for (var i = 0; i < ordine.length; i += 1) {
      var skill = ordine[i];
      var voluto = facile ? 1 : x.livelli[skill];
      var cand = dati.pagine.filter(function (p) { return p.skill === skill && !lette[p.id]; });
      if (!cand.length) continue;
      cand.sort(function (a, b) {
        return Math.abs(a.livello - voluto) - Math.abs(b.livello - voluto) || a.livello - b.livello || (breve ? parole(a) - parole(b) : 0);
      });
      return cand[0].id;
    }
    return dati.pagine.length ? dati.pagine[0].id : '';
  }

  function consigli(r) {
    var elenco = (r.blocchi || []).filter(function (b) { return CONSIGLI[b]; }).slice(0, 2).map(function (b) { return CONSIGLI[b]; });
    return elenco.length ? elenco : [CONSIGLI.tempo];
  }

  /* Ripulisce ciò che arriva dalla memoria o da una copia importata. */
  function elencoDi(x, ammessi, max) {
    return (Array.isArray(x) ? x : []).filter(function (v) { return typeof v === 'string' && (!ammessi || ammessi.indexOf(v) !== -1); }).slice(0, max || 20)
      .filter(function (v, i, a) { return a.indexOf(v) === i; });
  }
  function pulisciRisposte(g) {
    var r = vuote();
    if (!g || typeof g !== 'object') return r;
    r.aree = elencoDi(g.aree, null, 8).map(function (v) { return v.slice(0, 40); });
    [['obiettivi', function (v) { return elencoDi(v, null, 8).map(function (s) { return s.slice(0, 60); }); }],
      ['partenza', function (v) { return [1, 2, 3].indexOf(v) !== -1 ? v : undefined; }]].forEach(function (c) {
      var da = g[c[0]];
      if (!da || typeof da !== 'object' || Array.isArray(da)) return;
      Object.keys(da).slice(0, 12).forEach(function (k) {
        if (VIETATE.indexOf(k) !== -1) return;
        var v = c[1](da[k]);
        if (v !== undefined) r[c[0]][k.slice(0, 40)] = v;
      });
    });
    r.tempo = MINUTI[g.tempo] ? g.tempo : 0;
    r.modo = MODI.indexOf(g.modo) !== -1 ? g.modo : '';
    r.fatica = FATICHE.indexOf(g.fatica) !== -1 ? g.fatica : '';
    r.blocchi = elencoDi(g.blocchi, BLOCCHI, 5);
    r.promemoria = ORE[g.promemoria] || g.promemoria === 'nessuno' ? g.promemoria : '';
    r.frase = frase(g.frase);
    return r;
  }
  function pulisci(g) {
    var q = { passo: '', risposte: pulisciRisposte(g && g.risposte), fatto: false, proposto: false };
    if (!g || typeof g !== 'object') return q;
    q.passo = typeof g.passo === 'string' && /^[a-z]+(:[a-z0-9-]+)?$/.test(g.passo) ? g.passo.slice(0, 60) : '';
    q.fatto = g.fatto === true;
    q.proposto = g.proposto === true;
    return q;
  }

  var Questionario = {
    ESEMPI: ESEMPI, OBIETTIVI: OBIETTIVI, CONSIGLI: CONSIGLI, MINUTI: MINUTI, ORE: ORE, MASSIMO_PER_AREA: MASSIMO_PER_AREA,
    MODI: MODI, FATICHE: FATICHE, BLOCCHI: BLOCCHI, vuote: vuote, obiettivoDi: obiettivoDi, areeScelte: areeScelte, areeEsplicite: areeEsplicite, passi: passi, indice: indice, successivo: successivo, precedente: precedente,
    applica: applica, primaPagina: primaPagina, consigli: consigli, frase: frase, pulisci: pulisci, pulisciRisposte: pulisciRisposte
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Questionario;
  else radice.Questionario = Questionario;
})(typeof window !== 'undefined' ? window : this);
