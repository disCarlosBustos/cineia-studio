/* Auditoría del guion · CineIA Studio
   Sin cuentas ni llaves. Arma el texto de la auditoría y lo lleva a la herramienta que el alumno use. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var CLAVE = 'cineia_guion_v1';
  var DESTINOS = {
    gemini: { nombre: 'Gemini', url: 'https://gemini.google.com/app' },
    chatgpt: { nombre: 'ChatGPT', url: 'https://chatgpt.com/' },
    claude: { nombre: 'Claude', url: 'https://claude.ai/new' }
  };
  var MIN = 40, LARGO = 9000;

  /* ---------- guardar lo escrito, solo en este navegador ---------- */
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify({ guion: $('guion').value, tipo: $('tipo').value, sentir: $('sentir').value, duda: $('duda').value, resp: $('resp').value })); } catch (e) {}
  }
  function cargar() {
    try { var d = JSON.parse(localStorage.getItem(CLAVE) || 'null'); if (!d) return; $('guion').value = d.guion || ''; $('tipo').value = d.tipo || ''; $('sentir').value = d.sentir || ''; $('duda').value = d.duda || ''; $('resp').value = d.resp || ''; } catch (e) {}
  }

  /* ---------- el texto ---------- */
  function numerar(t) {
    var n = 0;
    return t.replace(/\r/g, '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { n++; return '[P' + n + '] ' + l; }).join('\n');
  }
  function dato(v) { v = (v || '').trim(); return v || 'sin dato (no lo supongas: márcalo como información que falta)'; }
  function auditoria() {
    var g = $('guion').value;
    return [
      'ROL',
      'Eres un lector de guion con oficio de dramaturgo y de producción audiovisual. Vas a auditar el guion de un estudiante de la Escuela de Diseño del Instituto Nacional de Bellas Artes (México), que lo convertirá en una pieza audiovisual con inteligencia artificial generativa. Tu trabajo es encontrar los huecos, no escribir el guion por él.',
      '',
      'DATOS DEL AUTOR',
      '- Pieza y duración: ' + dato($('tipo').value),
      '- Lo que quiere que sienta quien la vea: ' + dato($('sentir').value),
      '- Dónde siente que se le cae el guion: ' + dato($('duda').value),
      '',
      'CÓMO REVISAR',
      'Lee el guion completo antes de contestar. Cita siempre el párrafo por su número, por ejemplo [P3]. Si algo no está escrito en el guion, para ti no existe: no inventes escenas, personajes ni intenciones. Cuando dudes de qué quiso decir el autor, dilo y marca la duda. Si no alcanzas a leer todo el guion, dilo al principio y di hasta dónde llegaste.',
      '',
      'Revisa estas seis cosas, en este orden:',
      '1. Estructura. ¿Hay un inicio que plantea quién es el protagonista y qué quiere, un conflicto que cambia la situación, un punto de mayor tensión y un desenlace? ¿Qué se le pide entender al espectador en el primer minuto? ¿Dónde la historia se detiene, se repite o se pasa de largo?',
      '2. Motivación de los personajes. Para cada personaje que hace algo importante: qué quiere, qué se lo impide, por qué actúa justo ahora y qué le cuesta. Señala acciones sin razón y cambios de ánimo que nadie provoca.',
      '3. Información que falta. Lo que el autor sabe y el espectador no puede saber: quién es quién, dónde y cuándo ocurre, qué se perdió o qué está en juego, las reglas del mundo y quién sabe qué en cada momento.',
      '4. Lo que se resuelve por conveniencia. Casualidades que salvan al protagonista, personajes que cambian de actitud para que la trama avance, soluciones que aparecen sin haberse preparado antes, obstáculos que desaparecen. Distingue la casualidad que mete al protagonista en problemas (aceptable) de la que lo saca de ellos (sospechosa).',
      '5. Continuidad. Objetos, heridas, hora del día, clima, lugares, ropa, quién está en cada escena, qué sabe cada personaje y el orden del tiempo. Marca lo que cambia sin explicación.',
      '6. Lo que no se ve en pantalla. Pensamientos, recuerdos, sentimientos, intenciones y frases como «se da cuenta de», «recuerda» o «siente», que solo caben en narración. Para cada uno, di si el guion trae una acción, un gesto, un objeto o un sonido que lo muestre. Si no, es un hueco. Esto pesa más cuando la pieza no tiene diálogo.',
      '',
      'FORMATO DE TU RESPUESTA',
      'Empieza con tres líneas: (a) de qué trata la pieza según lo que está escrito, para que el autor vea si se entendió lo que quería; (b) lo más fuerte del guion, en una frase; (c) el hueco más grave.',
      'Después, una sección por cada una de las seis revisiones, con entre 0 y 5 hallazgos, del más grave al menos grave. Cada hallazgo lleva:',
      '- Dónde: el número de párrafo y una cita corta del guion.',
      '- Qué pasa: una o dos frases.',
      '- Por qué importa: qué entiende o deja de entender quien lo ve.',
      '- Pregunta para el autor: una pregunta que lo obligue a decidir. No des la solución ni reescribas la escena.',
      '- Gravedad: Alta, Media o Baja.',
      'Si una revisión no tiene problemas, escribe «Sin hallazgos» y una frase que diga por qué. No rellenes.',
      'Cierra con una tabla de tres columnas: los cinco huecos más graves, la pregunta que el autor debe contestar y el párrafo donde ocurre.',
      '',
      'REGLAS',
      '- No elogies por cortesía y no exageres: si algo funciona, dilo en una frase y sigue.',
      '- No reescribas el guion ni propongas escenas nuevas.',
      '- Un solo hallazgo por problema, aunque aparezca varias veces: indica todos los párrafos.',
      '- Escribe en español claro. Si usas un término de guion, explícalo en una frase.',
      '- Si el guion es muy corto o está incompleto, dilo al principio y revisa lo que haya.',
      '',
      'GUION (numerado por párrafos)',
      numerar(g)
    ].join('\n');
  }

  /* ---------- pintar ---------- */
  function palabras(t) { return (t.trim().match(/\S+/g) || []).length; }
  function pintar() {
    var g = $('guion').value, n = palabras(g), listo = g.trim().length >= MIN;
    var c = $('cuenta');
    if (!g.trim()) c.textContent = '';
    else if (!listo) c.textContent = n + ' palabras. Falta un poco más de texto para poder auditar.';
    else if (n > LARGO) c.textContent = n + ' palabras. Es largo: las herramientas gratuitas pueden cortarlo. Recomiendo auditar un acto a la vez.';
    else c.textContent = n + ' palabras, ' + g.replace(/\r/g, '').split(/\n+/).filter(function (l) { return l.trim(); }).length + ' párrafos.';
    $('salida').hidden = !listo; $('vacio').hidden = listo; $('despues').hidden = !listo;
    if (listo) $('verPrompt').textContent = auditoria();
    guardar();
  }

  /* ---------- copiar y abrir ---------- */
  function copiarSync(t) {
    var ok = false, ta = document.createElement('textarea');
    ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function copiar(t) {
    var ok = copiarSync(t);
    var p = (navigator.clipboard && navigator.clipboard.writeText) ? navigator.clipboard.writeText(t).then(function () { return true; }, function () { return ok; }) : Promise.resolve(ok);
    return p;
  }
  function abrir(url) {
    var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }
  function aviso(html, mal) { var e = $('estCopia'); e.className = 'estado' + (mal ? ' mal' : ''); e.innerHTML = html; }
  function llevar(clave) {
    var d = DESTINOS[clave], t = auditoria();
    var p = copiar(t);            /* primero copiar: la otra pestaña le quita el foco a esta */
    abrir(d.url);                 /* y abrir dentro del mismo clic, para que no lo bloquee el navegador */
    p.then(function (ok) {
      if (ok) aviso('Copié la auditoría (' + palabras(t) + ' palabras). En la pestaña de ' + d.nombre + ', pega con Ctrl+V y envía. Si no se abrió, <a href="' + d.url + '" target="_blank" rel="noopener">ábrela aquí</a>.');
      else { mostrarManual(); aviso('No pude copiar solo. El texto quedó seleccionado abajo: cópialo con Ctrl+C (en celular, mantén pulsado y elige Copiar) y pégalo en <a href="' + d.url + '" target="_blank" rel="noopener">' + d.nombre + '</a>.', true); }
    });
  }
  function mostrarManual() {
    var det = document.querySelector('details'); det.open = true;
    var v = $('verPrompt'); v.focus();
    var r = document.createRange(); r.selectNodeContents(v); var s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }
  function soloCopiar() {
    var t = auditoria();
    copiar(t).then(function (ok) {
      if (ok) aviso('Copié la auditoría (' + palabras(t) + ' palabras). Pégala en la herramienta que uses.');
      else { mostrarManual(); aviso('No pude copiar solo. El texto quedó seleccionado: cópialo con Ctrl+C.', true); }
    });
  }

  /* ---------- descargar ---------- */
  function bajar(nombre, txt) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = nombre;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  /* ---------- archivos ---------- */
  function est(t, mal) { var e = $('estArchivo'); e.className = 'estado' + (mal ? ' mal' : ''); e.textContent = t; }
  function poner(t, nombre) { $('guion').value = t.trim(); est('Leí «' + nombre + '». Revisa que el texto se vea completo.'); pintar(); }
  function leerArchivo(f) {
    if (/\.docx$/i.test(f.name)) f.arrayBuffer().then(leerDocx).then(function (t) { poner(t, f.name); }).catch(function () { est('No pude leer ese .docx. Ábrelo en Word, guárdalo como texto (.txt) o copia y pega el contenido.', true); });
    else if (/\.pdf$/i.test(f.name)) est('No leo PDF. Abre el PDF, selecciona el texto, cópialo y pégalo en el cuadro.', true);
    else { var r = new FileReader(); r.onload = function () { poner(String(r.result), f.name); }; r.onerror = function () { est('No pude leer ese archivo. Copia y pega el texto.', true); }; r.readAsText(f); }
  }
  function leerDocx(buf) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf), i = u8.length - 22;
    while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) throw new Error('zip');
    var n = dv.getUint16(i + 10, true), off = dv.getUint32(i + 16, true), dec = new TextDecoder();
    for (var k = 0; k < n; k++) {
      var metodo = dv.getUint16(off + 10, true), cs = dv.getUint32(off + 20, true), nl = dv.getUint16(off + 28, true), el = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true), lho = dv.getUint32(off + 42, true);
      var nombre = dec.decode(u8.slice(off + 46, off + 46 + nl));
      if (nombre === 'word/document.xml') {
        var ln = dv.getUint16(lho + 26, true), le = dv.getUint16(lho + 28, true), datos = u8.slice(lho + 30 + ln + le, lho + 30 + ln + le + cs);
        var p = metodo === 0 ? Promise.resolve(datos.buffer) : new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
        return p.then(function (b) { return dec.decode(b).replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, ' ').replace(/<w:br[^>]*\/>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'"); });
      }
      off += 46 + nl + el + cl;
    }
    throw new Error('sin document.xml');
  }

  /* ---------- eventos ---------- */
  cargar();
  ['guion', 'tipo', 'sentir', 'duda'].forEach(function (i) { $(i).addEventListener('input', pintar); });
  $('resp').addEventListener('input', guardar);
  $('archivo').addEventListener('change', function () { if (this.files[0]) leerArchivo(this.files[0]); this.value = ''; });
  var z = $('zona');
  ['dragenter', 'dragover'].forEach(function (ev) { document.addEventListener(ev, function (e) { e.preventDefault(); z.classList.add('sobre'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { document.addEventListener(ev, function (e) { e.preventDefault(); z.classList.remove('sobre'); }); });
  document.addEventListener('drop', function (e) {
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) leerArchivo(f);
  });
  $('bGemini').onclick = function () { llevar('gemini'); };
  $('bChatgpt').onclick = function () { llevar('chatgpt'); };
  $('bClaude').onclick = function () { llevar('claude'); };
  $('bCopiar').onclick = soloCopiar;
  $('bBajar').onclick = function () { bajar('auditoria-del-guion.txt', auditoria()); };
  $('bBajarTodo').onclick = function () {
    bajar('mi-guion-con-auditoria.txt', 'MI GUION\n\n' + $('guion').value.trim() + '\n\n----------------------------------------\nAUDITORÍA RECIBIDA\n\n' + ($('resp').value.trim() || '(sin pegar todavía)') + '\n');
  };
  pintar();
  window.CIAGuion = { auditoria: auditoria, numerar: numerar };
})();
