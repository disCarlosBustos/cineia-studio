/* shell.js · una sola navegación para todo CineIA Studio */
(function () {
  'use strict';
  var ES = CIA.estado, vistas = ['entrevista', 'comic', 'libro', 'niveles', 'acerca'];
  function ir(v) {
    if (vistas.indexOf(v) < 0) v = 'entrevista';
    CIA.voz.callar();
    vistas.forEach(function (x) {
      var s = document.getElementById('v-' + x); s.hidden = x !== v;
      var f = s.querySelector('iframe'); if (x === v && f && !f.getAttribute('src')) f.setAttribute('src', f.getAttribute('data-src'));
    });
    [].forEach.call(document.querySelectorAll('#pestanas [data-v]'), function (b) { var on = b.getAttribute('data-v') === v; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.classList.toggle('actual', on); });
    document.body.setAttribute('data-vista', v);
    try { history.replaceState(null, '', '#' + v); } catch (e) {}
  }
  CIA.ir = ir;
  [].forEach.call(document.querySelectorAll('#pestanas [data-v]'), function (b) { b.onclick = function () { ir(b.getAttribute('data-v')); }; });

  /* Dentro de los marcos: quitar lo que duplica la navegación y llevar los enlaces a las pestañas */
  function adaptar(f) {
    try {
      var d = f.contentDocument; if (!d || !d.head || d.__cia) return; d.__cia = 1;
      var css = d.createElement('style');
      css.textContent = 'header .marca,header a[href="../studio/"],header a[href="../"]{display:none!important}';
      d.head.appendChild(css);
      var ba = d.getElementById('btnAbrir'), bg = d.getElementById('btnGuardar');
      if (ba) ba.textContent = 'Abrir cómic'; if (bg) bg.textContent = 'Guardar cómic';
      d.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
        var h = a.getAttribute('href') || '';
        if (/(^|\/)studio\/|#libro$/.test(h)) { e.preventDefault(); ir('libro'); }
        else if (/(^|\/)comic\/|#comic$/.test(h)) { e.preventDefault(); ir('comic'); }
        else if (h === '../' || h === '../index.html') { e.preventDefault(); ir('entrevista'); }
      }, true);
    } catch (e) {}
  }
  [].forEach.call(document.querySelectorAll('iframe'), function (f) { f.addEventListener('load', function () { adaptar(f); }); });

  /* Proyecto: guardar y abrir */
  document.getElementById('bGuardar').onclick = function () {
    var b = new Blob([ES.exportar()], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'mi-obra.cineia.json'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(a.href); }, 800);
  };
  document.getElementById('bAbrir').onclick = function () { document.getElementById('fProyecto').click(); };
  document.getElementById('fProyecto').onchange = function (e) {
    var f = e.target.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { try { ES.importar(String(r.result)); CIA.ent.render(); CIA.nivel2.pintarPanel(); ir('entrevista'); } catch (x) { alert(x.message || 'No pude abrir ese archivo.'); } };
    r.readAsText(f); e.target.value = '';
  };
  window.addEventListener('hashchange', function () { ir(location.hash.slice(1)); });
  window.addEventListener('DOMContentLoaded', function () { ir(location.hash.slice(1) || 'entrevista'); });
})();
