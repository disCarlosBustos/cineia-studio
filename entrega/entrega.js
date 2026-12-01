/* Entrega · CineIA Studio. Ficha escrita, descargas y carpeta de entrega. */
(function () {
  'use strict';
  var CARPETA = 'https://drive.google.com/drive/folders/1KOp_EDqqzBoAgyT9W1vGxD3VljYH-TbO';   /* carpeta de Drive del taller: se cambia aquí */
  var CLAVE = 'cineia_entrega_v1', CLAVE_GUION = 'cineia_guion_v1';
  var $ = function (i) { return document.getElementById(i); };
  $('bCarpeta').href = CARPETA;

  function leer(k) { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } }
  function herramientas() { return [].filter.call(document.querySelectorAll('#herr input'), function (c) { return c.checked; }).map(function (c) { return c.value; }); }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify({ nombre: $('nombre').value, titulo: $('titulo').value, corregi: $('corregi').value, herr: herramientas(), c: [$('c1').checked, $('c2').checked, $('c3').checked] })); } catch (e) {}
  }
  function cargar() {
    var d = leer(CLAVE); $('nombre').value = d.nombre || ''; $('titulo').value = d.titulo || ''; $('corregi').value = d.corregi || '';
    [].forEach.call(document.querySelectorAll('#herr input'), function (c) { c.checked = (d.herr || []).indexOf(c.value) >= 0; });
    (d.c || []).forEach(function (v, i) { $('c' + (i + 1)).checked = !!v; });
    var g = leer(CLAVE_GUION);
    if (g.guion && g.guion.trim()) { $('d1').textContent = 'Tienes un guion guardado de ' + (g.guion.trim().match(/\S+/g) || []).length + ' palabras' + (g.resp && g.resp.trim() ? ' y una auditoría pegada.' : ', pero todavía no pegaste la auditoría que te respondió.') + ' Contestaste por escrito las preguntas de los huecos graves.'; }
  }
  function v(x, falta) { x = (x || '').trim(); return x || '[FALTA: ' + falta + ']'; }
  function ficha() {
    var h = herramientas(), t = $('titulo').value.trim(), n = $('nombre').value.trim();
    var usadas = h.length ? h.join(', ') : '[FALTA: herramientas de IA que usaste]';
    return [
      'ENTREGA · CineIA Studio',
      'Alumno: ' + v(n, 'tu nombre'),
      'Pieza: ' + v(t, 'título de tu pieza'),
      '',
      'Hueco que corregí a partir de la auditoría:',
      v($('corregi').value, 'qué hueco corregiste'),
      '',
      'Archivos que subo a la carpeta del taller: cómic en PDF; este .txt con mi guion y su auditoría.',
      '',
      'Nota de uso de inteligencia artificial: usé ' + usadas + ' para auditar mi guion y CineIA Studio para componer el cómic. Las decisiones de historia y de personajes son mías.',
      'Firma: ' + (n || '[FALTA: tu nombre]')
    ].join('\n');
  }
  function slug() { return (($('nombre').value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) || 'alumno'; }
  function pintar() {
    var f = ficha(); $('ficha').textContent = f; guardar();
    $('nomPdf').textContent = slug() + '-comic.pdf';
    var ok = [$('c1'), $('c2'), $('c3')].filter(function (c) { return c.checked; }).length;
    $('avanza').textContent = ok === 3 ? 'Todo listo. Sigue con la ficha y la entrega.' : (3 - ok) + ' por hacer. Puedes entregar cuando quieras, pero te conviene terminarlas primero.';
    var faltan = /\[FALTA/.test(f);
    if (!$('est').getAttribute('data-bloq')) { $('est').className = 'estado' + (faltan ? ' mal' : ''); $('est').textContent = faltan ? 'A la ficha le faltan datos (aparecen como [FALTA: ...]). Complétalos en el paso 2 antes de descargar.' : 'La ficha está completa.'; }
  }
  $('bBajar').onclick = function () {
    var g = leer(CLAVE_GUION);
    var txt = ficha() + '\n\n----------------------------------------\nMI GUION\n\n' + ((g.guion || '').trim() || '[FALTA: no hay guion guardado en este navegador; pégalo en Auditar mi guion]') +
      '\n\n----------------------------------------\nAUDITORÍA RECIBIDA\n\n' + ((g.resp || '').trim() || '[FALTA: pega la respuesta de la auditoría en Auditar mi guion]') + '\n';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = slug() + '-guion-y-auditoria.txt';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    $('c3').checked = true; $('est').setAttribute('data-bloq', '1'); pintar();
    $('est').className = 'estado' + (/\[FALTA/.test(txt) ? ' mal' : ''); $('est').textContent = /\[FALTA/.test(txt) ? 'Descargado, pero el archivo tiene datos por completar (aparecen como [FALTA: ...]).' : 'Descargado. Súbelo a la carpeta del taller junto con el PDF del cómic.';
  };
  cargar();
  ['nombre', 'titulo', 'corregi'].forEach(function (i) { $(i).addEventListener('input', pintar); });
  [].forEach.call(document.querySelectorAll('#herr input,#lista input'), function (c) { c.addEventListener('change', pintar); });
  pintar();
})();
