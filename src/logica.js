/* Dati del lettore e regole: nessun accesso al DOM qui. */
(function () {
  'use strict';

  var CHIAVE = 'pagina.v1';
  var LIVELLI = { 1: 'base', 2: 'intermedio', 3: 'avanzato' };
  var VIETATE = ['__proto__', 'constructor', 'prototype'];

  var dati = window.PAGINE_DATI || { aree: [], pagine: [] };
  var perId = new Map(dati.pagine.map(function (p) { return [p.id, p]; }));
  var skillMap = new Map();
  dati.aree.forEach(function (a) {
    a.skills.forEach(function (s) { skillMap.set(s.id, { id: s.id, nome: s.nome, descrizione: s.descrizione, area: a.id }); });
  });

  function vuoto() {
    return {
      v: 1, skills: [], perGiorno: 1, livelli: {}, salite: {}, lette: {}, feedback: {}, giorni: [],
      oggi: null, salvati: [], risposte: {}, daLeggere: [], testo: 1, tema: 'carta',
      facile: true, concentrazione: false, velocita: 1, mappaChiusa: false, voce: '', preferiti: [], seme: '', visti: [], esclusi: [], interessi: {},
      ripasso: [], pratica: {}, imparate: 0, promemoria: '',
      questionario: window.Questionario.pulisci(null), obiettivo: '', preferenza: 'misto', blocchi: [], primaPagina: ''
    };
  }

  /* Ripulisce qualsiasi oggetto venga da fuori (memoria o file importato). */
  function str(x, max) { return typeof x === 'string' ? x.slice(0, max || 4000) : ''; }
  function giorno(x) { return typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : ''; }
  function lista(x, max) { return Array.isArray(x) ? x.slice(0, max || 5000) : []; }
  function intero(x, min, max, def) { return Number.isInteger(x) && x >= min && x <= max ? x : def; }
  function mappa(x, f) {
    var out = {};
    if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
    Object.keys(x).slice(0, 5000).forEach(function (k) {
      if (VIETATE.indexOf(k) !== -1) return;
      var v = f(x[k]);
      if (v !== undefined) out[k] = v;
    });
    return out;
  }
  function testi(x) { return lista(x).map(function (s) { return str(s, 200); }).filter(Boolean); }

  function pulisci(grezzo) {
    var s = vuoto();
    if (!grezzo || typeof grezzo !== 'object') return s;
    s.skills = testi(grezzo.skills);
    s.perGiorno = [1, 3, 5].indexOf(grezzo.perGiorno) !== -1 ? grezzo.perGiorno : 1;
    s.livelli = mappa(grezzo.livelli, function (v) { return intero(v, 1, 3, undefined); });
    s.salite = mappa(grezzo.salite, function (v) { return v === 1 ? 1 : undefined; });
    s.lette = mappa(grezzo.lette, function (v) { return giorno(v) || undefined; });
    s.feedback = mappa(grezzo.feedback, function (v) {
      if (!v || ['facile', 'giusta', 'difficile'].indexOf(v.v) === -1) return undefined;
      return { v: v.v, spinta: intero(v.spinta, -1, 1, 0) };
    });
    s.giorni = lista(grezzo.giorni).map(giorno).filter(Boolean);
    if (grezzo.oggi && giorno(grezzo.oggi.data)) {
      s.oggi = {
        data: grezzo.oggi.data, ids: testi(grezzo.oggi.ids), ripasso: testi(grezzo.oggi.ripasso),
        extra: intero(grezzo.oggi.extra, 0, 5000, 0)
      };
    }
    s.salvati = lista(grezzo.salvati).filter(function (x) { return x && typeof x === 'object' && str(x.pageId); }).map(function (x) {
      return {
        pageId: str(x.pageId, 200),
        zona: x.zona === 'p' || x.zona === 'a' ? x.zona : null,
        par: intero(x.par, 0, 500, null),
        testo: str(x.testo, 6000), titolo: str(x.titolo, 300), skill: str(x.skill, 100),
        nota: str(x.nota, 6000), data: giorno(x.data)
      };
    });
    s.risposte = mappa(grezzo.risposte, function (v) { return mappa(v, function (t) { return str(t, 6000) || undefined; }); });
    s.daLeggere = lista(grezzo.daLeggere, 1000).filter(function (x) { return x && typeof x === 'object' && str(x.key); }).map(function (x) {
      return {
        key: str(x.key, 100), titolo: str(x.titolo, 300), autore: str(x.autore, 300),
        anno: intero(x.anno, -3000, 3000, null), cover: intero(x.cover, 1, 1e12, null), skill: str(x.skill, 100)
      };
    });
    s.testo = typeof grezzo.testo === 'number' && grezzo.testo >= 0.85 && grezzo.testo <= 1.5 ? grezzo.testo : 1;
    s.tema = grezzo.tema === 'notte' ? 'notte' : 'carta';
    s.facile = grezzo.facile !== false;
    s.concentrazione = grezzo.concentrazione === true;
    s.velocita = [0.7, 0.85, 1, 1.2].indexOf(grezzo.velocita) !== -1 ? grezzo.velocita : 1;
    s.mappaChiusa = grezzo.mappaChiusa === true;
    s.voce = str(grezzo.voce, 300);
    s.seme = str(grezzo.seme, 40);
    s.visti = lista(grezzo.visti, 6000).filter(function (x) { return typeof x === 'string' && x.length <= 12; });
    s.esclusi = lista(grezzo.esclusi, 3000).filter(function (x) { return typeof x === 'string' && x.length <= 12; });
    s.interessi = mappa(grezzo.interessi, function (v) { return Number.isFinite(v) ? Math.min(12, Math.max(-6, v)) : undefined; });
    s.preferiti = lista(grezzo.preferiti, 2000).filter(function (x) {
      return x && typeof x === 'object' && str(x.k) && ['citazione', 'video', 'idea'].indexOf(x.tipo) !== -1;
    }).map(function (x) {
      return {
        k: str(x.k, 200), tipo: x.tipo, testo: str(x.testo, 2000), originale: str(x.originale, 2000),
        autore: str(x.autore, 300), url: /^https?:\/\//i.test(str(x.url, 600)) ? str(x.url, 600) : '',
        video: /^[\w-]{11}$/.test(str(x.video)) ? x.video : '', pageId: str(x.pageId, 200),
        area: str(x.area, 60), skill: str(x.skill, 100), verticale: x.verticale === true
      };
    });
    s.ripasso = window.Ripasso.pulisciRegistro(grezzo.ripasso);
    s.pratica = window.Ripasso.pulisciPratica(grezzo.pratica);
    s.imparate = intero(grezzo.imparate, 0, 100000, 0);
    s.promemoria = window.Calendario.eOra(grezzo.promemoria) ? grezzo.promemoria : '';
    s.questionario = window.Questionario.pulisci(grezzo.questionario);
    s.obiettivo = window.Questionario.frase(grezzo.obiettivo);
    s.preferenza = window.Questionario.MODI.indexOf(grezzo.preferenza) !== -1 ? grezzo.preferenza : 'misto';
    s.blocchi = lista(grezzo.blocchi, 5).filter(function (b, i, a) { return window.Questionario.BLOCCHI.indexOf(b) !== -1 && a.indexOf(b) === i; });
    s.primaPagina = perId.has(grezzo.primaPagina) ? grezzo.primaPagina : '';
    return s;
  }

  var memoriaOk = true;
  function carica() {
    try { return pulisci(JSON.parse(localStorage.getItem(CHIAVE))); }
    catch (e) { memoriaOk = false; return vuoto(); }
  }
  var stato = carica();

  /* Un numero a caso per dispositivo: stesse skill, ordine diverso. */
  function semina() {
    if (stato.seme) return;
    var n = new Uint32Array(2);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(n);
    else n[0] = Math.floor(Math.random() * 4294967296);
    stato.seme = n[0].toString(36) + n[1].toString(36);
    salva();
  }

  function salva() {
    try { localStorage.setItem(CHIAVE, JSON.stringify(stato)); memoriaOk = true; }
    catch (e) { memoriaOk = false; }
    return memoriaOk;
  }

  function dataDi(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function oggiStr() { return dataDi(new Date()); }

  function skillScelte() { return stato.skills.filter(function (id) { return skillMap.has(id); }); }
  function livello(skill) { return stato.livelli[skill] || 1; }
  function pagineDi(skill) { return dati.pagine.filter(function (p) { return p.skill === skill; }); }

  /* Prima le non lette al livello del lettore, altrimenti il livello più vicino. */
  function miglioreNonLetta(skill, esclusi) {
    var l = livello(skill);
    var c = pagineDi(skill).filter(function (p) { return !stato.lette[p.id] && !esclusi.has(p.id); });
    c.sort(function (a, b) { return Math.abs(a.livello - l) - Math.abs(b.livello - l) || a.livello - b.livello; });
    return c[0] || null;
  }

  /* Una skill per area a giro, così le pagine di uno stesso giorno variano. */
  function alternate(skills) {
    var gruppi = new Map();
    skills.forEach(function (id) {
      var area = skillMap.get(id).area;
      if (!gruppi.has(area)) gruppi.set(area, []);
      gruppi.get(area).push(id);
    });
    var out = [];
    for (var i = 0; out.length < skills.length; i += 1) {
      gruppi.forEach(function (g) { if (g[i]) out.push(g[i]); });
    }
    return out;
  }

  function scegli(quante, presenti) {
    var scelte = alternate(skillScelte());
    var esclusi = new Set(presenti);
    var nuove = [];
    var ripasso = [];
    if (!scelte.length) return { ids: nuove, ripasso: ripasso };
    var inizio = Math.floor(Date.parse(oggiStr()) / 86400000) + presenti.length;
    var vuoti = 0;
    var i = 0;
    while (nuove.length < quante && vuoti < scelte.length) {
      var p = miglioreNonLetta(scelte[(inizio + i) % scelte.length], esclusi);
      i += 1;
      if (!p) { vuoti += 1; continue; }
      vuoti = 0;
      nuove.push(p.id);
      esclusi.add(p.id);
    }
    if (nuove.length < quante) {
      dati.pagine
        .filter(function (p) { return scelte.indexOf(p.skill) !== -1 && stato.lette[p.id] && !esclusi.has(p.id); })
        .sort(function (a, b) { return stato.lette[a.id].localeCompare(stato.lette[b.id]); })
        .slice(0, quante - nuove.length)
        .forEach(function (p) { nuove.push(p.id); ripasso.push(p.id); });
    }
    return { ids: nuove, ripasso: ripasso };
  }

  /* Le pagine di oggi restano le stesse fino a domani. */
  function pagineOggi() {
    var data = oggiStr();
    if (!stato.oggi || stato.oggi.data !== data) stato.oggi = { data: data, ids: [], ripasso: [], extra: 0 };
    var o = stato.oggi;
    var scelte = skillScelte();
    o.ids = o.ids.filter(function (id) { return perId.has(id) && scelte.indexOf(perId.get(id).skill) !== -1; });
    var voluto = stato.perGiorno + o.extra;
    if (o.ids.length < voluto) {
      var r = scegli(voluto - o.ids.length, o.ids);
      o.ids = o.ids.concat(r.ids);
      o.ripasso = o.ripasso.concat(r.ripasso);
    }
    salva();
    return o.ids.map(function (id) { return { pagina: perId.get(id), ripasso: o.ripasso.indexOf(id) !== -1 }; });
  }

  function ancoraUna() {
    pagineOggi();
    var r = scegli(1, stato.oggi.ids);
    if (!r.ids.length) return null;
    stato.oggi.extra = Math.max(0, stato.oggi.ids.length + 1 - stato.perGiorno);
    stato.oggi.ids.push(r.ids[0]);
    stato.oggi.ripasso = stato.oggi.ripasso.concat(r.ripasso);
    salva();
    return r.ids[0];
  }

  function impostaScelta(skills, perGiorno) {
    stato.skills = skills;
    stato.perGiorno = perGiorno;
    if (stato.oggi) {
      // tengo ciò che hai già letto oggi, il resto si ricalcola
      stato.oggi.ids = stato.oggi.ids.filter(function (id) { return stato.lette[id] === oggiStr(); });
      stato.oggi.ripasso = stato.oggi.ripasso.filter(function (id) { return stato.oggi.ids.indexOf(id) !== -1; });
      stato.oggi.extra = 0;
    }
    salva();
  }

  /* Il questionario: le risposte restano qui, sul dispositivo. Alla fine diventano le impostazioni. */
  function applicaQuestionario() {
    var Q = window.Questionario;
    var q = stato.questionario;
    // chi rifà il questionario e salta le aree tiene le skill, i livelli e il ritmo che ha già
    var tengo = skillScelte().length > 0 && !q.risposte.aree.length;
    var livelliPrima = Object.assign({}, stato.livelli);
    if (tengo) {
      var rr = q.risposte;
      skillScelte().forEach(function (s) {
        var area = skillMap.get(s).area;
        if (rr.aree.indexOf(area) === -1) rr.aree.push(area);
        rr.obiettivi[area] = (rr.obiettivi[area] || []).concat(s);
        rr.partenza[area] = livello(s);
      });
      if (!rr.tempo) rr.tempo = { 1: 3, 3: 5, 5: 10 }[stato.perGiorno] || 0;
      if (!rr.modo) rr.modo = stato.preferenza;
    }
    var x = Q.applica(q.risposte, dati);
    impostaScelta(x.skills, x.perGiorno);
    Object.keys(x.livelli).forEach(function (s) { stato.livelli[s] = tengo && livelliPrima[s] ? livelliPrima[s] : x.livelli[s]; });
    stato.preferenza = x.preferenza;
    stato.blocchi = x.blocchi;
    stato.obiettivo = x.obiettivo;
    if (x.facile) stato.facile = true;
    if (x.concentrazione) stato.concentrazione = true;
    if (x.testoMinimo && stato.testo < x.testoMinimo) stato.testo = x.testoMinimo;
    if (x.promemoria) stato.promemoria = x.promemoria;
    stato.primaPagina = Q.primaPagina(q.risposte, dati, stato.lette);
    // la prima pagina consigliata apre l'elenco di oggi
    var o = stato.oggi && stato.oggi.data === oggiStr() ? stato.oggi : (stato.oggi = { data: oggiStr(), ids: [], ripasso: [], extra: 0 });
    if (stato.primaPagina && o.ids.indexOf(stato.primaPagina) === -1 && o.ids.length < stato.perGiorno) o.ids.unshift(stato.primaPagina);
    q.fatto = true;
    q.passo = 'fine';
    q.proposto = true;
    salva();
    return x;
  }
  function rifaiQuestionario() {
    stato.questionario = window.Questionario.pulisci(null);
    stato.questionario.proposto = true;
    salva();
  }
  function questionarioDaProporre() { return skillScelte().length > 0 && !stato.questionario.fatto && !stato.questionario.proposto; }
  function questionarioProposto() { stato.questionario.proposto = true; salva(); }

  /* Ritorna il nuovo livello se la lettura lo ha fatto salire. */
  function segnaLetta(p) {
    var data = oggiStr();
    stato.lette[p.id] = data;
    window.Ripasso.aggiungi(stato.ripasso, { id: 'p:' + p.id, pageId: p.id }, data);
    if (stato.giorni.indexOf(data) === -1) stato.giorni.push(data);
    var l = livello(p.skill);
    var tutte = pagineDi(p.skill);
    var delLivello = tutte.filter(function (x) { return x.livello === l; });
    var sale = l < 3 && p.livello === l && delLivello.every(function (x) { return stato.lette[x.id]; }) &&
      tutte.some(function (x) { return x.livello > l; });
    if (sale) { stato.livelli[p.skill] = l + 1; stato.salite[p.id] = 1; }
    salva();
    return sale ? l + 1 : null;
  }

  function daFeedback(p, voto) {
    var prima = stato.feedback[p.id];
    var base = Math.min(3, Math.max(1, livello(p.skill) - (prima ? prima.spinta : 0)));
    // se leggere questa pagina ti ha già fatto salire, "troppo facile" non aggiunge un secondo scatto
    var giaSalito = !prima && stato.salite[p.id];
    var delta = voto === 'facile' ? (giaSalito ? 0 : 1) : voto === 'difficile' ? -1 : 0;
    delete stato.salite[p.id];
    var nuovo = Math.min(3, Math.max(1, base + delta));
    stato.livelli[p.skill] = nuovo;
    stato.feedback[p.id] = { v: voto, spinta: nuovo - base };
    salva();
    return nuovo;
  }

  function trovaSalvato(pageId, zona, par) {
    return stato.salvati.find(function (s) { return s.pageId === pageId && s.zona === zona && s.par === par; }) || null;
  }
  function commutaSalvato(p, zona, par, testo) {
    var c = trovaSalvato(p.id, zona, par);
    if (c) { rimuoviSalvato(c); return null; }
    var nuovo = {
      pageId: p.id, zona: zona, par: par, testo: testo || '', titolo: p.titolo,
      skill: p.skill, nota: '', data: oggiStr()
    };
    stato.salvati.unshift(nuovo);
    ripassaSalvato(nuovo);
    salva();
    return nuovo;
  }
  function idRipasso(voce) { return voce.zona ? 'q:' + voce.pageId + ':' + voce.zona + (voce.par === null ? '' : voce.par) : 'p:' + voce.pageId; }
  function ripassaSalvato(voce) {
    window.Ripasso.aggiungi(stato.ripasso, { id: idRipasso(voce), pageId: voce.pageId, zona: voce.zona, par: voce.par, testo: voce.zona ? voce.testo : '' }, oggiStr());
  }
  function rimuoviSalvato(voce) {
    var i = stato.salvati.indexOf(voce);
    if (i !== -1) stato.salvati.splice(i, 1);
    // la pagina letta resta in ripasso anche se non è più salvata
    if (voce.zona || !stato.lette[voce.pageId]) window.Ripasso.togli(stato.ripasso, idRipasso(voce));
    salva();
    return i;
  }
  function ripristinaSalvato(voce, i) { stato.salvati.splice(i, 0, voce); ripassaSalvato(voce); salva(); }

  function ripassoDovuto() {
    return window.Ripasso.dovuti(stato.ripasso, oggiStr()).filter(function (x) { return perId.has(x.pageId); });
  }
  function ripassoRicordo(id) {
    var r = window.Ripasso.ricordo(stato.ripasso, id, oggiStr());
    if (r && r.imparato) stato.imparate += 1;
    salva();
    return r;
  }
  function ripassoScordato(id) {
    var r = window.Ripasso.scordato(stato.ripasso, id, oggiStr());
    salva();
    return r;
  }
  function praticaDaChiedere() {
    return window.Ripasso.daPraticare(stato.lette, stato.pratica, oggiStr()).filter(function (id) { return perId.has(id); });
  }
  function praticaRispondi(id, esito) {
    window.Ripasso.rispondi(stato.pratica, id, esito, oggiStr());
    salva();
  }

  function giorniDiFila() {
    var set = new Set(stato.giorni);
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    if (!set.has(dataDi(d))) d.setDate(d.getDate() - 1);
    var n = 0;
    while (set.has(dataDi(d))) { n += 1; d.setDate(d.getDate() - 1); }
    return n;
  }

  function esporta() {
    return JSON.stringify({ app: 'pagina', creato: new Date().toISOString(), dati: stato }, null, 2);
  }
  /* Controlla una copia prima di toccare i dati: se qualcosa non va lancia un errore e non cambia nulla. */
  function esaminaCopia(testo) {
    var o;
    try { o = JSON.parse(testo); } catch (e) { throw new Error('json'); }
    if (!o || typeof o !== 'object' || o.app !== 'pagina' || !o.dati || typeof o.dati !== 'object' || o.dati.v !== 1) throw new Error('formato');
    var note = ['skills', 'lette', 'salvati', 'preferiti', 'ripasso', 'giorni', 'livelli'];
    if (!note.some(function (k) { return k in o.dati; })) throw new Error('vuota');
    var s = pulisci(o.dati);
    return {
      dati: s,
      riepilogo: {
        skill: s.skills.length, letti: Object.keys(s.lette).length, salvati: s.salvati.length, preferiti: s.preferiti.length,
        ripasso: s.ripasso.length, creata: typeof o.creato === 'string' && /^\d{4}-\d{2}-\d{2}/.test(o.creato) ? o.creato.slice(0, 10) : ''
      }
    };
  }
  function applicaCopia(dati) {
    var seme = stato.seme;
    stato = dati;
    stato.seme = seme;   // il seme resta quello di questo dispositivo
    salva();
  }
  function importa(testo) { applicaCopia(esaminaCopia(testo).dati); }

  window.Pagina = {
    dati: dati, perId: perId, skillMap: skillMap, LIVELLI: LIVELLI, CHIAVE: CHIAVE,
    get stato() { return stato; },
    get memoriaOk() { return memoriaOk; },
    salva: salva, oggiStr: oggiStr, skillScelte: skillScelte, livello: livello, pagineDi: pagineDi,
    pagineOggi: pagineOggi, ancoraUna: ancoraUna, impostaScelta: impostaScelta, segnaLetta: segnaLetta,
    daFeedback: daFeedback, trovaSalvato: trovaSalvato, commutaSalvato: commutaSalvato,
    rimuoviSalvato: rimuoviSalvato, ripristinaSalvato: ripristinaSalvato, giorniDiFila: giorniDiFila,
    esporta: esporta, importa: importa, esaminaCopia: esaminaCopia, applicaCopia: applicaCopia,
    ripassoDovuto: ripassoDovuto, ripassoRicordo: ripassoRicordo, ripassoScordato: ripassoScordato,
    praticaDaChiedere: praticaDaChiedere, praticaRispondi: praticaRispondi,
    applicaQuestionario: applicaQuestionario, rifaiQuestionario: rifaiQuestionario,
    questionarioDaProporre: questionarioDaProporre, questionarioProposto: questionarioProposto
  };
  semina();
})();
