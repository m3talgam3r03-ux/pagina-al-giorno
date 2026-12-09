/* Evento di calendario (.ics) giornaliero con avviso. Logica pura: si prova con node. */
(function (radice) {
  'use strict';

  function due(n) { return String(n).padStart(2, '0'); }
  function stampa(d) {
    return d.getFullYear() + due(d.getMonth() + 1) + due(d.getDate()) + 'T' + due(d.getHours()) + due(d.getMinutes()) + '00';
  }
  function eOra(x) { return typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x); }

  function escapa(t) {
    return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }

  /* Righe lunghe al massimo 75 byte: la riga che continua inizia con uno spazio. */
  function piega(riga) {
    var byte = 0;
    var out = [];
    var corrente = '';
    Array.from(riga).forEach(function (c) {
      var n = unescape(encodeURIComponent(c)).length;
      if (byte + n > (out.length ? 74 : 75)) { out.push(corrente); corrente = ''; byte = 0; }
      corrente += c;
      byte += n;
    });
    out.push(corrente);
    return out.map(function (r, i) { return i ? ' ' + r : r; });
  }

  /* ora: "HH:MM"; indirizzo: pagina dell'app (può essere vuoto); adesso: Date. Ritorna il testo del file. */
  function ics(ora, indirizzo, adesso) {
    if (!eOra(ora)) throw new Error('ora');
    var m = ora.split(':').map(Number);
    var inizio = new Date(adesso.getTime());
    inizio.setHours(m[0], m[1], 0, 0);
    // il primo avviso è oggi se l'ora non è passata, altrimenti domani
    if (inizio.getTime() <= adesso.getTime()) inizio.setDate(inizio.getDate() + 1);
    var link = /^https?:\/\//i.test(indirizzo || '') ? indirizzo : '';
    var righe = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pagina//Promemoria quotidiano//IT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:promemoria-quotidiano@pagina',
      'DTSTAMP:' + adesso.getUTCFullYear() + due(adesso.getUTCMonth() + 1) + due(adesso.getUTCDate()) + 'T' + due(adesso.getUTCHours()) + due(adesso.getUTCMinutes()) + due(adesso.getUTCSeconds()) + 'Z',
      'DTSTART:' + stampa(inizio),
      'DURATION:PT15M',
      'RRULE:FREQ=DAILY',
      'SUMMARY:' + escapa('Leggi la tua pagina di oggi'),
      'DESCRIPTION:' + escapa('Pochi minuti per una pagina che ti fa crescere.' + (link ? ' Apri Pagina: ' + link : '')),
      link ? 'URL:' + link : null,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S', 'DESCRIPTION:' + escapa('Leggi la tua pagina di oggi'), 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ].filter(Boolean);
    return righe.map(piega).reduce(function (a, b) { return a.concat(b); }, []).join('\r\n') + '\r\n';
  }

  var Calendario = { ics: ics, eOra: eOra };
  if (typeof module !== 'undefined' && module.exports) module.exports = Calendario;
  else radice.Calendario = Calendario;
})(typeof window !== 'undefined' ? window : this);
