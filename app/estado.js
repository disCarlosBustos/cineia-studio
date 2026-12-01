/* estado.js · proyecto único de CineIA Studio (una sola fuente de verdad para los tres niveles) */
(function () {
  'use strict';
  var CLAVE = 'cineia_proyecto_v2';
  function base() {
    return { version: 2, titulo: '', etapa: 0, paso: 'inicio', q: 0, resp: {}, prop: {}, acciones: [], aq: {}, log: [],
      texto: null, analisis: null, auditorias: {}, traza: [], imagenes: [], creado: new Date().toISOString() };
  }
  var S = base();
  var oyentes = [];
  function cargar() { try { var r = localStorage.getItem(CLAVE); if (r) S = Object.assign(base(), JSON.parse(r)); } catch (e) {} return S; }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch (e) {} oyentes.forEach(function (f) { try { f(S); } catch (e) {} }); }
  function reg(etapa, evento, detalle) { S.traza.push({ t: new Date().toISOString(), etapa: etapa, evento: evento, detalle: String(detalle || '').slice(0, 600) }); guardar(); }
  function nuevo() { S = base(); guardar(); return S; }
  function exportar() { return JSON.stringify({ app: 'CineIA Studio', formato: 'cineia-proyecto', proyecto: S }, null, 1); }
  function importar(txt) {
    var o = JSON.parse(txt);
    if (!o || o.formato !== 'cineia-proyecto' || !o.proyecto) throw new Error('El archivo no es un proyecto de CineIA Studio.');
    S = Object.assign(base(), o.proyecto); guardar(); return S;
  }
  /* Imágenes grandes en IndexedDB; en el estado solo quedan los datos de cada una */
  function bd() {
    return new Promise(function (ok, no) {
      var r = indexedDB.open('cineia-app', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('img'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
    });
  }
  function ponerImg(id, url) { return bd().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('img', 'readwrite'); t.objectStore('img').put(url, id); t.oncomplete = ok; t.onerror = function () { no(t.error); }; }); }); }
  function darImg(id) { return bd().then(function (d) { return new Promise(function (ok) { var q = d.transaction('img').objectStore('img').get(id); q.onsuccess = function () { ok(q.result || ''); }; q.onerror = function () { ok(''); }; }); }); }
  window.CIA = window.CIA || {};
  CIA.estado = { get: function () { return S; }, cargar: cargar, guardar: guardar, reg: reg, nuevo: nuevo, exportar: exportar, importar: importar, ponerImg: ponerImg, darImg: darImg,
    alCambiar: function (f) { oyentes.push(f); } };
})();
