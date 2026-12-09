/* Fondi vivi su canvas, uno per area. Si muove solo quello della scheda attiva. */
(function () {
  'use strict';
  var PALETTE = {
    business: { a: '#ffc247', b: '#e0760f', f: '#170e02' },
    crescita: { a: '#b096ff', b: '#4a3ad6', f: '#0c0822' },
    salute: { a: '#52e6c6', b: '#0b8f94', f: '#02181a' },
    sport: { a: '#ff5d4a', b: '#ff9a1f', f: '#1d0604' }
  };
  var giro = 0;

  function palette(area) { return PALETTE[area] || PALETTE.crescita; }

  /* numeri fissi per ogni punto: lo stesso disegno a ogni fotogramma */
  function caso(i, n) { var x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }

  function alone(c, x, y, r, colore, forza) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colore);
    g.addColorStop(1, 'transparent');
    c.globalAlpha = forza;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  var DISEGNI = {
    // aurora: cortine di luce che ondeggiano
    crescita: function (c, w, h, t, p) {
      for (var i = 0; i < 7; i += 1) {
        var x = w * (i / 6) + Math.sin(t * 0.35 + i * 1.7) * w * 0.16;
        c.save();
        c.translate(x, h * (0.32 + 0.1 * Math.sin(t * 0.23 + i)));
        c.scale(0.34, 1.5);
        alone(c, 0, 0, w * 0.62, i % 2 ? p.a : p.b, 0.55);
        c.restore();
      }
    },
    // polvere d'oro che sale
    business: function (c, w, h, t, p) {
      alone(c, w * (0.5 + 0.25 * Math.sin(t * 0.2)), h * 0.25, w, p.b, 0.55);
      for (var i = 0; i < 70; i += 1) {
        var v = 0.02 + caso(i, 2) * 0.05;
        var y = h * (1 - ((caso(i, 3) + t * v) % 1));
        var x = w * caso(i, 1) + Math.sin(t * 0.6 + i) * 14;
        var r = 1 + caso(i, 4) * 3.5;
        c.globalAlpha = 0.25 + 0.7 * caso(i, 5);
        c.fillStyle = i % 4 ? p.a : '#fff3d0';
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fill();
      }
    },
    // onde lente
    salute: function (c, w, h, t, p) {
      alone(c, w * 0.7, h * 0.18, w * 0.9, p.a, 0.35);
      for (var i = 0; i < 5; i += 1) {
        var base = h * (0.46 + i * 0.11);
        c.globalAlpha = 0.36 + i * 0.08;
        c.fillStyle = i % 2 ? p.a : p.b;
        c.beginPath();
        c.moveTo(0, h);
        for (var x = 0; x <= w + 8; x += 8) {
          c.lineTo(x, base + Math.sin(x / (70 + i * 18) + t * (0.7 + i * 0.14) + i) * (16 + i * 4));
        }
        c.lineTo(w, h);
        c.fill();
      }
    },
    // scie di velocità in diagonale
    sport: function (c, w, h, t, p) {
      alone(c, w * 0.2, h * 0.75, w, p.a, 0.5);
      alone(c, w * 0.85, h * 0.22, w * 0.95, p.b, 0.6);
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate(-0.42);
      var d = Math.sqrt(w * w + h * h);
      c.lineCap = 'round';
      for (var i = 0; i < 34; i += 1) {
        var lungo = 70 + caso(i, 1) * 240;
        var x = ((caso(i, 2) + t * (0.12 + caso(i, 3) * 0.3)) % 1) * (d + lungo) - d / 2 - lungo;
        var y = (caso(i, 4) - 0.5) * d;
        c.globalAlpha = 0.4 + caso(i, 5) * 0.55;
        c.strokeStyle = i % 3 ? p.a : p.b;
        c.lineWidth = 3 + caso(i, 6) * 11;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + lungo, y);
        c.stroke();
      }
      c.restore();
    }
  };

  function disegna(tela, t) {
    var w = tela.clientWidth;
    var h = tela.clientHeight;
    if (!w || !h) return;
    var k = Math.min(window.devicePixelRatio || 1, 1.5);
    if (tela.width !== Math.round(w * k)) { tela.width = Math.round(w * k); tela.height = Math.round(h * k); }
    var c = tela.getContext('2d');
    if (!c) return;
    var p = palette(tela.dataset.area);
    c.setTransform(k, 0, 0, k, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.fillStyle = p.f;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    (DISEGNI[tela.dataset.area] || DISEGNI.crescita)(c, w, h, t, p);
  }

  function ferma() { cancelAnimationFrame(giro); giro = 0; }
  function avvia(tela) {
    ferma();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { disegna(tela, 3); return; }
    (function passo(ora) {
      if (!tela.isConnected) return;
      disegna(tela, (ora || performance.now()) / 1000);
      giro = requestAnimationFrame(passo);
    })();
  }

  window.Fondi = { palette: palette, disegna: disegna, avvia: avvia, ferma: ferma };
})();
