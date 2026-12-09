/* Movimento legato allo scorrimento, doppio tocco, copertina che si inclina. */
(function () {
  'use strict';
  var fermo = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* la scheda che esce si rimpicciolisce e si sfoca, quella che entra arriva a strati */
  function scorrimento(rullo) {
    var attesa = false;
    function passo() {
      attesa = false;
      var alto = rullo.clientHeight;
      if (!alto || fermo.matches) return;
      var qui = Math.round(rullo.scrollTop / alto);
      for (var i = Math.max(0, qui - 2); i <= qui + 2 && i < rullo.children.length; i += 1) {
        var el = rullo.children[i];
        var scena = el.querySelector('.pg-scena');
        if (!scena) continue;
        var d = Math.max(-1, Math.min(1, (el.offsetTop - rullo.scrollTop) / alto));
        var esce = d < -0.005 ? -d : 0;
        el.style.setProperty('--e', (d > 0.005 ? d : 0).toFixed(3));
        el.style.setProperty('--d', d.toFixed(3));
        scena.style.transform = esce ? 'translate3d(0,' + (esce * alto * 0.34).toFixed(1) + 'px,0) scale(' + (1 - esce * 0.16).toFixed(3) + ')' : '';
        scena.style.filter = esce ? 'blur(' + (esce * 12).toFixed(1) + 'px) brightness(' + (1 - esce * 0.45).toFixed(2) + ')' : '';
      }
    }
    rullo.addEventListener('scroll', function () {
      if (!attesa) { attesa = true; requestAnimationFrame(passo); }
    }, { passive: true });
    return passo;
  }

  function scoppio(slide, x, y) {
    if (fermo.matches) return;
    var box = document.createElement('div');
    box.className = 'pg-scoppio';
    box.setAttribute('aria-hidden', 'true');
    box.style.left = x + 'px';
    box.style.top = y + 'px';
    box.append(window.UI.icona('salvati'));
    for (var i = 0; i < 14; i += 1) {
      var punto = document.createElement('i');
      punto.style.setProperty('--g', (i * (360 / 14)) + 'deg');
      punto.style.setProperty('--l', (52 + (i % 3) * 22) + 'px');
      box.append(punto);
    }
    slide.append(box);
    setTimeout(function () { box.remove(); }, 900);
  }

  /* un tocco = pausa/play sui video; due tocchi = salva */
  function tocchi(rullo, salva) {
    var ultimo = null;
    rullo.addEventListener('click', function (e) {
      if (e.target.closest('a, button, summary, input, select')) return;
      var slide = e.target.closest('.pg-slide');
      if (!slide || !slide.dato) return;
      var adesso = Date.now();
      if (ultimo && ultimo.slide === slide && adesso - ultimo.quando < 320) {
        clearTimeout(ultimo.attesa);
        ultimo = null;
        var r = slide.getBoundingClientRect();
        salva(slide);
        scoppio(slide, e.clientX - r.left, e.clientY - r.top);
        return;
      }
      ultimo = { slide: slide, quando: adesso, attesa: setTimeout(function () {
        if (slide.querySelector('.pg-palco')) window.Filmati.tocco(slide);
      }, 330) };
    });
  }

  /* la copertina segue il dito, o il telefono dove non serve chiedere permessi */
  function inclina(slide, x, y) {
    var v = slide && slide.querySelector('.pg-volume');
    if (!v || fermo.matches) return;
    v.style.setProperty('--ry', (x * 26).toFixed(1) + 'deg');
    v.style.setProperty('--rx', (-y * 18).toFixed(1) + 'deg');
  }
  function copertine(rullo, attiva) {
    function dito(e) {
      var slide = e.target.closest('.pg-slide');
      if (!slide) return;
      var r = slide.getBoundingClientRect();
      inclina(slide, (e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
    }
    rullo.addEventListener('pointermove', dito, { passive: true });
    rullo.addEventListener('pointerdown', dito, { passive: true });
    var D = window.DeviceOrientationEvent;
    if (!D || typeof D.requestPermission === 'function') return;
    var giro = function (e) {
      if (!rullo.isConnected) { window.removeEventListener('deviceorientation', giro); return; }
      if (e.gamma === null || e.beta === null) return;
      inclina(attiva(), Math.max(-30, Math.min(30, e.gamma)) / 60, Math.max(-30, Math.min(30, e.beta - 45)) / 60);
    };
    window.addEventListener('deviceorientation', giro);
  }

  window.Moto = { scorrimento: scorrimento, tocchi: tocchi, copertine: copertine };
})();
