/* voz.js · Web Speech API del navegador: sin servidor y sin llave */
(function () {
  'use strict';
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var activa = true;
  try { activa = localStorage.getItem('cineia_voz') !== 'no'; } catch (e) {}
  var voz = null;
  function elegir() {
    if (!('speechSynthesis' in window)) return;
    var vs = speechSynthesis.getVoices(); if (!vs.length) return;
    voz = vs.filter(function (v) { return /^es[-_]MX/i.test(v.lang); })[0] || vs.filter(function (v) { return /^es/i.test(v.lang); })[0] || null;
  }
  if ('speechSynthesis' in window) { elegir(); speechSynthesis.onvoiceschanged = elegir; }
  function soporte() { return { habla: 'speechSynthesis' in window, escucha: !!SR }; }
  function trozos(t) { return String(t).replace(/\s+/g, ' ').match(/[^.!?;:]+[.!?;:]*/g) || [String(t)]; }
  var cola = 0;
  function hablar(texto) {
    if (!activa || !soporte().habla) return Promise.resolve(true);
    callar();
    var partes = trozos(texto).map(function (s) { return s.trim(); }).filter(Boolean);
    var mia = ++cola;
    return new Promise(function (ok) {
      var i = 0;
      function sigue() {
        if (mia !== cola) return ok(false);
        if (i >= partes.length) return ok(true);
        var frase = partes[i++], u = new SpeechSynthesisUtterance(frase), hecho = false, t;
        function fin() { if (hecho) return; hecho = true; clearTimeout(t); sigue(); }
        u.lang = voz ? voz.lang : 'es-MX'; if (voz) u.voice = voz; u.rate = 1;
        u.onend = fin; u.onerror = fin;
        t = setTimeout(fin, frase.length * 95 + 2500); /* red de seguridad: algunos navegadores no avisan el final */
        speechSynthesis.speak(u);
      }
      sigue();
    });
  }
  function callar() { cola++; try { speechSynthesis.cancel(); } catch (e) {} }
  /* escuchar: devuelve { promesa, parar }. La promesa da { texto } o { error } */
  function escuchar(onParcial) {
    var rec, parado = false;
    var promesa = new Promise(function (ok) {
      if (!SR) return ok({ error: 'sin-soporte' });
      rec = new SR(); rec.lang = 'es-MX'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
      var final = '', parcial = '';
      rec.onresult = function (e) {
        parcial = '';
        for (var i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) final += e.results[i][0].transcript + ' '; else parcial += e.results[i][0].transcript; }
        if (onParcial) onParcial((final + parcial).trim());
      };
      rec.onerror = function (e) { ok({ error: e.error || 'error', texto: (final + parcial).trim() }); };
      rec.onend = function () { ok({ texto: (final + parcial).trim() }); };
      try { rec.start(); } catch (e) { ok({ error: 'no-inicia' }); }
    });
    return { promesa: promesa, parar: function () { parado = true; try { rec && rec.stop(); } catch (e) {} } };
  }
  function ponerActiva(v) { activa = !!v; try { localStorage.setItem('cineia_voz', v ? 'si' : 'no'); } catch (e) {} if (!v) callar(); }
  window.CIA = window.CIA || {};
  CIA.voz = { soporte: soporte, hablar: hablar, callar: callar, escuchar: escuchar, ponerActiva: ponerActiva, activa: function () { return activa; } };
})();
