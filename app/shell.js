/* Una sola navegación para CineIA Studio.
   Cada sección sigue siendo su propia página (el libro, la auditoría, el cómic); aquí solo se muestran
   una a la vez, bajo la misma barra, y se llevan los enlaces entre ellas a las pestañas. */
(function () {
  'use strict';
  var VISTAS = ['inicio', 'libro', 'guion', 'comic', 'entrega', 'piloto'];
  var ESPECIAL = ['inicio'];
  var $ = function (s, r) { return (r || document).querySelector(s); };

  function partir() { var h = location.hash.replace(/^#/, ''), i = h.indexOf('/'); return i < 0 ? { v: h, sub: '' } : { v: h.slice(0, i), sub: h.slice(i + 1) }; }
  function marco(v) { return document.getElementById('m-' + v); }

  function mostrar(v, sub) {
    if (VISTAS.indexOf(v) < 0) { v = 'inicio'; sub = ''; try { history.replaceState(null, '', '#inicio'); } catch (e) {} }
    VISTAS.forEach(function (x) {
      var f = marco(x), on = x === v;
      f.hidden = !on;
      if (on) {
        var base = f.getAttribute('data-src');
        var destino = base + (sub ? '#' + sub : '');
        if (!f.getAttribute('src')) f.setAttribute('src', destino);
        else if (sub) { try { f.contentWindow.location.hash = sub; } catch (e) { f.setAttribute('src', destino); } }
      }
    });
    [].forEach.call(document.querySelectorAll('#pestanas a'), function (a) {
      var on = a.getAttribute('data-v') === v;
      a.classList.toggle('actual', on);
      if (on) { a.setAttribute('aria-current', 'page'); try { a.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} } else a.removeAttribute('aria-current');
    });
    document.title = 'CineIA Studio · ' + ({ inicio: 'Inicio', libro: 'El libro', guion: 'Auditar mi guion', comic: 'Cómic', entrega: 'Entrega', piloto: 'Prueba piloto 01' }[v]);
  }
  function ir(v, sub) {
    var nuevo = '#' + v + (sub ? '/' + sub : '');
    if (location.hash === nuevo) mostrar(v, sub); else location.hash = nuevo;
  }
  window.addEventListener('hashchange', function () { var p = partir(); mostrar(p.v, p.sub); });

  /* Dentro de cada marco: quitar lo que repite la navegación y llevar los enlaces entre secciones a las pestañas */
  var OCULTAR = {
    inicio: 'header a[href="#inicio"],header a[href="../#libro"],header a[href="../#comic"],header a[href="../#guion"],header button[aria-label^="Cambiar idioma"]',
    comic: 'header .marca,header a[href="../studio/"],header a[href="../guion/"]',
    guion: 'header .marca,header .der',
    entrega: 'header .marca,header .der',
    libro: ''
  };
  function destinoDe(h) {
    var m;
    if (/^(\.\.\/)?studio\/piloto01\/?(#.*)?$/.test(h)) return ['piloto', ''];
    if ((m = h.match(/^(?:\.\.\/)?studio\/?(?:#(.*))?$/))) return ['libro', m[1] || ''];
    if (/^(\.\.\/)?comic\/?(#.*)?$/.test(h)) return ['comic', ''];
    if (/^(\.\.\/)?guion\/?(#.*)?$/.test(h)) return ['guion', ''];
    if (/^(\.\.\/)?entrega\/?(#.*)?$/.test(h)) return ['entrega', ''];
    if (h === '../' || h === '../index.html' || h === './' ) return ['inicio', ''];
    return null;
  }
  function adaptar(f) {
    var v = f.getAttribute('data-v');
    try {
      var d = f.contentDocument; if (!d || !d.head || d.__cia) return; d.__cia = 1;
      if (OCULTAR[v]) { var css = d.createElement('style'); css.textContent = OCULTAR[v] + '{display:none!important}'; d.head.appendChild(css); }
      d.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
        var h = a.getAttribute('href') || '';
        var t = a.getAttribute('target'); if (t && t !== '_top' && t !== '_self') return;
        var dst = destinoDe(h);
        if (dst) { e.preventDefault(); ir(dst[0], dst[1]); }
      }, true);
    } catch (e) { /* si el marco no es del mismo origen, se deja como está */ }
  }
  [].forEach.call(document.querySelectorAll('#marcos iframe'), function (f) { f.addEventListener('load', function () { adaptar(f); }); });

  var p = partir(); if (!p.v) { history.replaceState(null, '', '#inicio'); p = { v: 'inicio', sub: '' }; }
  mostrar(p.v, p.sub);
  window.CIAShell = { ir: ir };
})();
