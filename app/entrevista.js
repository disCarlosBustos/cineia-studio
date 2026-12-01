/* entrevista.js · nivel 1: el entrevistador por voz, las propuestas y las compuertas */
(function () {
  'use strict';
  var M = CIA.motor, G = CIA.guion, V = CIA.voz, ES = CIA.estado;
  var norm = M.norm, tiene = M.tiene, cap = G.cap;
  var raiz, chat, widget, gz, entrada, txt, chips, escuchando = null, modo = 'texto';
  var ETQ = { historia: 'La historia', sentir: 'Lo que quiero que sienta', forma: 'La forma', minutos: 'Los minutos', lugares: 'Los lugares', casa: 'El lado de la casa', amenaza: 'Lo que llega', epoca: 'La época', nombre: 'El protagonista', rasgos: 'Los rasgos', marca: 'La marca', nopuede: 'Lo que no puede hacer', crece: 'El cambio de tamaño', horas: 'Las horas', temperamento: 'La luz por temperamento', oye: 'Lo que se oye', calla: 'Lo que deja de oírse' };
  var ACUERDO = /^(si|ok|vale|de acuerdo|estoy de acuerdo|adelante|esta bien|correcto|perfecto|listo|continua|continuemos|sigamos|dale|acepto|me parece bien|conforme)\b/;
  var URLS = { Gemini: 'https://gemini.google.com/app', ChatGPT: 'https://chatgpt.com/', Claude: 'https://claude.ai/new' };
  function st() { return ES.get(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(s, r) { return (r || raiz).querySelector(s); }

  /* ---------- estructura ---------- */
  function montar() {
    raiz = document.getElementById('v-entrevista');
    raiz.innerHTML = '<div class="ent"><nav id="etapas" aria-label="Etapas de la entrevista"></nav>' +
      '<div class="centro"><div id="chat" aria-live="polite"></div><div id="widget"></div><div id="gateZona"></div>' +
      '<div id="entrada"><div id="chips" class="chips"></div>' +
      '<textarea id="txt" rows="2" placeholder="Escribe tu respuesta o pulsa Hablar" aria-label="Tu respuesta"></textarea>' +
      '<div class="fila"><button type="button" id="bHablar" class="oro">Hablar</button><button type="button" id="bEnviar">Enviar</button>' +
      '<button type="button" id="bAtras" class="mini">Corregir mi última respuesta</button><button type="button" id="bRepetir" class="mini">Repetir la pregunta</button>' +
      '<button type="button" id="bVoz" class="mini"></button><label class="mini boton-archivo">Analizar un texto<input type="file" id="fTexto" accept=".txt,.md,.srt,.csv,.json,.docx" hidden></label></div>' +
      '<p class="chico gris" id="avisoVoz"></p></div></div></div>';
    chat = $('#chat'); widget = $('#widget'); gz = $('#gateZona'); entrada = $('#entrada'); txt = $('#txt'); chips = $('#chips');
    $('#bEnviar').onclick = function () { enviar(); };
    txt.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(); } });
    $('#bHablar').onclick = hablarMic;
    $('#bAtras').onclick = atras;
    $('#bRepetir').onclick = function () { var q = preguntaActual(); if (q) decir(q.texto, true, true); };
    $('#bVoz').onclick = function () { V.ponerActiva(!V.activa()); pintarVoz(); };
    $('#fTexto').onchange = function (e) { if (e.target.files[0]) leerArchivo(e.target.files[0]); e.target.value = ''; };
    ['dragover', 'dragenter'].forEach(function (ev) { raiz.addEventListener(ev, function (e) { e.preventDefault(); raiz.classList.add('suelta'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { raiz.addEventListener(ev, function (e) { e.preventDefault(); raiz.classList.remove('suelta'); }); });
    raiz.addEventListener('drop', function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) leerArchivo(f); else { var t = e.dataTransfer && e.dataTransfer.getData('text/plain'); if (t) analizar(t, 'texto arrastrado'); }
    });
    pintarVoz(); derivar(); render();
  }
  function pintarVoz() {
    var s = V.soporte(), b = $('#bVoz'), a = $('#avisoVoz');
    b.textContent = V.activa() ? 'Voz de la guía: sí' : 'Voz de la guía: no'; b.disabled = !s.habla;
    $('#bHablar').disabled = !s.escucha;
    a.textContent = !s.escucha ? 'Este navegador no entiende la voz. Usa Chrome, Edge o Safari para hablar; aquí puedes escribir.' : '';
  }

  /* ---------- recalcular lo derivado al volver a abrir ---------- */
  function derivar() {
    var S = st(), E = G.ETAPAS;
    ['mundo', 'personajes', 'luz'].forEach(function (id) {
      var i = E.map(function (e) { return e.id; }).indexOf(id), e = E[i];
      if (S.prop[id] && e.proponer) { try { e.proponer(S); } catch (x) {} }
    });
  }

  /* ---------- registro de la conversación ---------- */
  function burbuja(q, t) { var d = document.createElement('div'); d.className = 'b ' + q; d.textContent = t; chat.appendChild(d); chat.scrollTop = chat.scrollHeight; return d; }
  function decir(t, hablar, noGuardar, escuchar) {
    var S = st(); if (!noGuardar) { S.log.push({ q: 'guia', t: t }); ES.guardar(); }
    burbuja('guia', t);
    if (!hablar) return Promise.resolve(false);
    return V.hablar(t).then(function (fin) { if (fin !== false && escuchar && modo === 'voz' && autoEscuchar() && !escuchando) hablarMic(); return fin; });
  }
  function tu(t) { var S = st(); S.log.push({ q: 'tu', t: t }); ES.guardar(); burbuja('tu', t); }
  function autoEscuchar() { var S = st(); return V.soporte().escucha && (S.paso === 'preg' || S.paso === 'gate' || S.paso === 'cambio' || S.paso === 'otra'); }

  /* ---------- pintar todo desde el estado ---------- */
  function render() {
    var S = st(); chat.innerHTML = ''; widget.innerHTML = ''; gz.innerHTML = ''; widget.scrollTop = 0; chips.innerHTML = '';
    S.log.forEach(function (m) { burbuja(m.q, m.t); }); chat.scrollTop = chat.scrollHeight;
    pintarEtapas();
    entrada.style.display = (S.paso === 'inicio' || S.paso === 'fin') ? 'none' : '';
    if (S.paso === 'inicio') return pintarInicio();
    if (S.paso === 'preg') return pintarChips();
    if (S.paso === 'gate' || S.paso === 'cambio') { pintarPropuesta(); return pintarGate(); }
    if (S.paso === 'otra') { pintarPropuesta(); return pintarOtra(); }
    if (S.paso === 'fin') return pintarFin();
  }
  function pintarEtapas() {
    var S = st(), h = '';
    G.ETAPAS.forEach(function (e, i) {
      var c = i < S.etapa || S.paso === 'fin' ? 'hecha' : i === S.etapa && S.paso !== 'inicio' ? 'actual' : '';
      h += '<div class="etapa ' + c + '"><span class="punto"></span><span>' + (i + 1) + '. ' + esc(e.nombre) + '</span></div>';
    });
    h += '<div class="etapa ' + (S.etapa >= G.ETAPAS.length ? (S.paso === 'fin' ? 'hecha' : 'actual') : '') + '"><span class="punto"></span><span>' + (G.ETAPAS.length + 1) + '. Cierre</span></div>';
    $('#etapas').innerHTML = '<p class="ojo">Etapas</p>' + h + '<p class="chico gris">Una etapa no avanza hasta que resuelves su compuerta.</p>';
  }

  /* ---------- inicio ---------- */
  function pintarInicio() {
    var S = st(), s = V.soporte();
    var h = '<div class="tarjeta"><h2 class="serif">Cuéntame tu historia y la vamos armando juntos</h2>' +
      '<p>Te hago preguntas, una por una. Con tus respuestas propongo encuadre, plano, duración, luz, escenario y prompts. Cada propuesta termina en una pregunta: ¿estás de acuerdo o le cambias algo? No pasamos a la etapa siguiente hasta resolverla.</p>' +
      '<p class="chico gris">Todo ocurre en tu navegador: sin servidor y sin llave. Tus respuestas no salen de este equipo.</p>' +
      '<div class="suelta-aqui" id="zona">Arrastra aquí un texto que ya trabajaste (.txt, .md, .docx) y lo analizo antes de empezar, o <label class="enlace">elígelo<input type="file" id="fTexto2" accept=".txt,.md,.srt,.csv,.json,.docx" hidden></label>.</div>' +
      '<div id="analisis">' + (S.analisis ? htmlAnalisis(S.analisis) : '') + '</div>' +
      '<div class="fila"><button type="button" class="oro" id="empVoz"' + (s.escucha ? '' : ' disabled') + '>Empezar hablando</button><button type="button" id="empTxt">Empezar escribiendo</button>' +
      (S.log.length ? '<button type="button" id="empNuevo" class="mini">Borrar y empezar de cero</button>' : '') + '</div>' +
      (s.escucha ? '' : '<p class="chico gris">Este navegador no entiende la voz; usa Chrome, Edge o Safari para hablar. Puedes empezar escribiendo.</p>') + '</div>';
    widget.innerHTML = h;
    $('#fTexto2').onchange = function (e) { if (e.target.files[0]) leerArchivo(e.target.files[0]); };
    $('#empVoz').onclick = function () { empezar('voz'); }; $('#empTxt').onclick = function () { empezar('texto'); };
    if ($('#empNuevo')) $('#empNuevo').onclick = function () { ES.nuevo(); render(); };
    enlazarAnalisis();
  }
  function empezar(m) {
    modo = m; var S = st(); if (m === 'voz') V.ponerActiva(true); pintarVoz();
    S.paso = 'preg'; S.etapa = 0; S.q = 0; ES.reg('inicio', 'empieza', m); ES.guardar();
    render();
    decir('Hola. Soy la guía de CineIA Studio. ' + G.ETAPAS[0].intro, true).then(function (f) { if (f !== false) preguntar(); });
  }

  /* ---------- análisis de un texto arrastrado ---------- */
  function leerArchivo(f) {
    if (/\.docx$/i.test(f.name)) { f.arrayBuffer().then(leerDocx).then(function (t) { analizar(t, f.name); }).catch(function () { aviso('No pude leer ese .docx. Guárdalo como texto (.txt) o pega el contenido.'); }); }
    else { var r = new FileReader(); r.onload = function () { analizar(String(r.result), f.name); }; r.readAsText(f); }
  }
  function aviso(t) { burbuja('guia', t); }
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
        return p.then(function (b) { return dec.decode(b).replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'"); });
      }
      off += 46 + nl + el + cl;
    }
    throw new Error('sin document.xml');
  }
  function analizar(t, nombre) {
    var S = st(); S.texto = { nombre: nombre, largo: t.length, muestra: t.slice(0, 20000) };
    var a = G.analizarTexto(t); a.nombre = nombre; S.analisis = a;
    S.sugeridas = { historia: a.primeras, lugares: a.lugares.join(', '), nombre: a.personajes[0] || '', horas: a.horas.join(', ') };
    ES.reg('texto', 'analiza', nombre + ' · ' + a.palabras + ' palabras'); ES.guardar();
    if (S.paso === 'inicio') { var z = $('#analisis'); if (z) { z.innerHTML = htmlAnalisis(a); enlazarAnalisis(); } }
    else { burbuja('guia', 'Analicé «' + nombre + '». Lo que encontré aparece abajo; úsalo cuando quieras con el botón «Usar lo que encontré».'); pintarChips(); }
  }
  function htmlAnalisis(a) {
    return '<div class="caja"><h4>Lo que encontré en «' + esc(a.nombre) + '»</h4><ul class="chico"><li>' + a.palabras + ' palabras, ' + a.frases + ' frases.</li>' +
      '<li>Deseo del personaje: ' + (a.deseo ? 'aparece' : 'no lo encontré; recomiendo decir qué quiere') + '.</li>' +
      '<li>Conflicto u obstáculo: ' + (a.conflicto ? 'aparece' : 'no lo encontré; recomiendo decir qué se lo impide') + '.</li>' +
      '<li>Desenlace: ' + (a.desenlace ? 'aparece' : 'no lo encontré; recomiendo decir cómo termina') + '.</li>' +
      '<li>Personajes que se repiten: ' + (a.personajes.join(', ') || 'ninguno claro') + '. Lugares: ' + (a.lugares.join(', ') || 'ninguno claro') + '. Horas: ' + (a.horas.join(', ') || 'ninguna clara') + '.</li>' +
      '<li>' + (a.dialogos ? 'Hay ' + a.dialogos + ' líneas de diálogo.' : 'No vi líneas de diálogo: parece una obra sin palabras.') + '</li></ul>' +
      '<p class="chico gris">Estas sugerencias se ofrecen como respuesta en las preguntas correspondientes; tú decides si las usas.</p></div>';
  }
  function enlazarAnalisis() { var z = $('#zona'); if (!z) return; }

  /* ---------- preguntas ---------- */
  function etapa() { return G.ETAPAS[st().etapa]; }
  function preguntaActual() {
    var S = st(), e = etapa(); if (!e || S.paso !== 'preg') return null;
    if (e.accion) return preguntasDeAccion()[S.q] || null;
    return e.preguntas[S.q] || null;
  }
  function preguntasDeAccion() {
    var S = st(), a = S.aq || {}, qs = G.PREGUNTAS_ACCION.filter(function (q) { return !q.solo || a.tipo === q.solo; });
    return qs.map(function (q) {
      if (q.desde === 'lugares') return { id: q.id, texto: q.texto, opciones: (S.lugares || []).map(function (l) { return { v: l.nombre, et: cap(l.nombre), pal: [l.nombre.replace(/^(el|la|los|las)\s+/i, '')] }; }) };
      if (q.desde === 'horas') return { id: q.id, texto: q.texto, opciones: (S.horas || []).map(function (id) { var h = M.HORAS.filter(function (x) { return x.id === id; })[0]; return { v: h.id, et: cap(h.nombre), pal: h.pal }; }) };
      return q;
    });
  }
  function preguntar() {
    var S = st(), e = etapa(), q = preguntaActual();
    if (!q) return; S.paso = 'preg'; ES.guardar();
    var prefijo = '';
    if (e.accion && S.q === 0) prefijo = 'Acción ' + ((S.acciones.length) + 1) + '. ';
    decir(prefijo + q.texto + (q.opciones ? ' Opciones: ' + q.opciones.map(function (o) { return o.et; }).join(', ') + '.' : ''), true, false, true);
    pintarChips();
  }
  function pintarChips() {
    var S = st(), q = preguntaActual(), h = ''; chips.innerHTML = '';
    if (!q) return;
    if (q.opciones) q.opciones.forEach(function (o) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = o.et; b.onclick = function () { aplicarRespuesta(o.et); }; chips.appendChild(b); });
    var sug = S.sugeridas && S.sugeridas[q.id];
    if (sug) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip sug'; b.textContent = 'Usar lo que encontré en tu texto'; b.title = sug; b.onclick = function () { txt.value = sug; txt.focus(); }; chips.appendChild(b); }
    $('#bAtras').style.display = (S.q > 0) ? '' : 'none'; $('#bRepetir').style.display = '';
  }
  function emparejar(t, ops) {
    var n = norm(t);
    var hit = ops.filter(function (o) { return tiene(t, o.pal) || n.indexOf(norm(o.et)) >= 0; });
    return hit.length ? hit[0] : null;
  }
  function enviar() { var t = txt.value.trim(); if (!t) return; txt.value = ''; V.callar(); recibir(t); }
  function recibir(t) {
    var S = st(); tu(t);
    if (S.paso === 'preg') return aplicarRespuesta(t, true);
    if (S.paso === 'gate') return enGate(t);
    if (S.paso === 'cambio') return enCambio(t);
    if (S.paso === 'otra') return enOtra(t);
  }
  function aplicarRespuesta(t, yaPintada) {
    var S = st(), e = etapa(), q = preguntaActual(); if (!q) return;
    if (!yaPintada) tu(t);
    var valor = t;
    if (q.opciones) {
      var o = emparejar(t, q.opciones);
      if (!o) { decir('No reconocí esa opción. Elige una de las que aparecen abajo, o dila de otra forma.', true); return; }
      valor = o.v;
    }
    if (q.num) { var nn = String(t).match(/\d+([.,]\d+)?/); if (!nn) { decir('Necesito un número, por ejemplo 3.', true); return; } valor = nn[0]; }
    if (e.accion) guardarAccion(q, valor, t); else S.resp[q.id] = valor;
    ES.reg(e.id, 'responde', q.id + ': ' + t);
    S.q++; ES.guardar();
    var sig = preguntaActual();
    if (e.accion && S.q >= preguntasDeAccion().length) return proponerAccion();
    if (sig) return preguntar();
    return proponerEtapa();
  }
  function guardarAccion(q, valor, t) {
    var S = st(), a = S.aq;
    if (q.id === 'estado') {
      var m = String(t).match(/empiez[ao]\s+(.*?)[,;.]?\s+(?:y\s+)?termin[ao]\s+(.*)/i);
      if (m) { a.ini = m[1]; a.fin = m[2]; } else { a.fin = t; }
      return;
    }
    a[q.id] = valor;
    if (q.id === 'texto') a.texto = t;
  }
  function atras() {
    var S = st(); if (S.paso !== 'preg' || S.q === 0) return; S.q--; ES.reg(etapa().id, 'corrige', 'vuelve a la pregunta ' + S.q); ES.guardar();
    decir('Volvamos a la pregunta anterior.', false); preguntar();
  }

  /* ---------- propuestas por etapa ---------- */
  function proponerEtapa() {
    var S = st(), e = etapa();
    if (!e) return proponerCierre();
    var p = e.proponer(S); S.prop[e.id] = { nombre: p.nombre || e.nombre, secciones: p.secciones, cjd: p.cjd, titulo: p.titulo, notas: (S.prop[e.id] && S.prop[e.id].notas) || [] };
    S.paso = 'gate'; ES.reg(e.id, 'propone', p.titulo); ES.guardar();
    decir('Esta es mi propuesta para «' + e.nombre + '». ' + resumenHablado(p) + ' ¿Estás de acuerdo o le cambias algo?', true, false, true);
    render();
  }
  function resumenHablado(p) { var s = p.secciones[0]; return s.t ? String(s.t).split(/\n/)[0] : ''; }
  function proponerAccion() {
    var S = st(), a = S.aq;
    a.planos = M.ajustarDuraciones(M.planear(a, S), a); numerar(S, a);
    a.partes = M.partir(a.texto).length;
    S.paso = 'gate'; ES.reg('acciones', 'propone', 'acción ' + a.id + ' → ' + a.planos.length + ' plano(s)'); ES.guardar();
    var tot = a.planos.map(function (p) { return p.escala + ', ' + p.pantalla[0] + ' a ' + p.pantalla[1] + ' segundos'; }).join('; ');
    decir('Propongo ' + a.planos.length + (a.planos.length === 1 ? ' plano' : ' planos') + ' para esta acción: ' + tot + '. ¿Estás de acuerdo o le cambias algo?', true);
    render();
  }
  function numerar(S, a) {
    var base = 0; S.acciones.forEach(function (x) { if (x.id !== a.id) base += x.planos.length; });
    a.planos.forEach(function (p, i) { p.n = base + i + 1; });
  }

  /* ---------- tarjeta de propuesta ---------- */
  function htmlTabla(f) { return '<table class="tab">' + f.map(function (r, i) { return '<tr>' + r.map(function (c) { return (i === 0 ? '<th>' : '<td>') + esc(c) + (i === 0 ? '</th>' : '</td>'); }).join('') + '</tr>'; }).join('') + '</table>'; }
  function htmlCjd(c) {
    if (!c) return '';
    return '<details class="cjd" open><summary>Calidad de Justificación de Decisiones (CJD)</summary><dl><dt>Función</dt><dd>' + esc(c.funcion) + '</dd><dt>Alternativas consideradas</dt><dd>' + esc(c.alternativas) + '</dd><dt>Evidencia</dt><dd>' + esc(c.evidencia) + '</dd><dt>Incertidumbre residual</dt><dd>' + esc(c.incertidumbre) + '</dd></dl></details>';
  }
  function htmlPlano(p) {
    var n2 = CIA.nivel2 && CIA.nivel2.activo();
    return '<div class="plano"><h4>Plano ' + p.n + ' · ' + esc(p.escala) + '</h4><p class="chico gris">' + esc(cap(p.lugar || '')) + ' · ' + esc(p.hora) + ' · en pantalla ' + p.pantalla[0] + ' a ' + p.pantalla[1] + ' s · se genera ' + (p.generar ? p.generar + ' s' : 'no se genera (se monta)') + '</p>' +
      '<p>' + esc(p.texto) + '</p><ul class="chico"><li><b>Encuadre:</b> ' + esc(p.colocacion) + '</li><li><b>Marco:</b> ' + esc(p.marco) + '</li><li><b>Luz:</b> ' + esc(p.luz) + '</li><li><b>Empieza:</b> ' + esc(p.estadoIni) + '. <b>Termina:</b> ' + esc(p.estadoFin) + '.</li><li><b>Cámara:</b> fija.</li></ul>' +
      (p.generar ? '<details><summary>Prompt para el generador (inglés)</summary><pre>' + esc(p.prompt) + '</pre><div class="fila"><button type="button" class="mini" data-copia="' + esc(p.prompt).replace(/\n/g, '&#10;') + '">Copiar prompt</button>' + (n2 ? '<button type="button" class="mini oro" data-img="' + p.n + '">Generar lámina de este plano</button>' : '') + '</div></details>' : '') + '</div>';
  }
  function pintarPropuesta() {
    var S = st(), h, e = etapa(), tarjeta = document.createElement('div'); tarjeta.className = 'tarjeta';
    if (e && e.accion) {
      var a = S.aq; h = '<h3 class="serif">Acción ' + a.id + ': propuesta</h3>' + (a.partes > 1 ? '<p class="chico aviso">Contaste ' + a.partes + ' cosas en una acción. Una sola acción por plano se lee mejor, así que la partí en planos separados.</p>' : '') + a.planos.map(htmlPlano).join('') +
        htmlCjd(cjdAccion(a)) + (a.nota ? '<p class="chico">Nota del autor en el prompt: ' + esc(a.nota) + '</p>' : '');
    } else if (e) {
      var p = S.prop[e.id]; h = '<h3 class="serif">' + esc(p.titulo) + ': propuesta</h3>' + p.secciones.map(function (s) { return '<h4>' + esc(s.h) + '</h4>' + (s.tabla ? htmlTabla(s.tabla) : '<p>' + esc(s.t).replace(/\n/g, '<br>') + '</p>'); }).join('') +
        (p.notas && p.notas.length ? '<h4>Ajustes del autor</h4><ul>' + p.notas.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') + htmlCjd(p.cjd) + extraEtapa(e);
    } else { h = htmlCierre(); }
    tarjeta.innerHTML = h + htmlAuditoria(); widget.appendChild(tarjeta); enlazarTarjeta(tarjeta);
  }
  function extraEtapa(e) {
    if (e.id === 'personajes' && CIA.nivel2 && CIA.nivel2.activo()) return '<div class="fila"><button type="button" class="mini oro" data-hoja="1">Generar hoja modelo del personaje</button></div>';
    return '';
  }
  function cjdAccion(a) {
    var t = M.TIPOS.filter(function (x) { return x.id === a.tipo; })[0];
    var por = { descubrimiento: 'La tríada ojos, lo que ve, ojos: sin el tercer plano el espectador ve el objeto y no sabe qué significa para el personaje.', recorrido: 'Dirección de pantalla constante: salir en el sentido de la lectura, volver al revés.', amenaza: 'Lo que llega va en profundidad, no en lateral, para no mezclarlo con la vida del personaje.', tiempo: 'El paso del tiempo se cuenta con los ojos y un negro de uno a dos segundos; se usa pocas veces para que la regla se aprenda y no se gaste.', detalle: 'Un detalle que carga un solo dato dura de 2 a 3 segundos.', establecer: 'El gran plano general necesita más tiempo, no menos, porque hay que encontrar al personaje en el cuadro.', reaccion: 'En obra sin palabras el primer plano es el diálogo: de 5 a 8 segundos.' };
    return G.cjd('Contar «' + (t ? t.nombre : a.tipo) + '» con un plano legible. ' + (por[a.tipo] || ''), 'Plano medio genérico (descartado: no declara lado ni escala); mover la cámara (descartado: el motor no la obedece bien); juntar varias acciones (descartado: el motor las atropella y ninguna se lee).',
      'Instrucciones de producción generativa, secciones 2, 3 y 4; reglas de puesta en escena de Balam, secciones 2 y 3.', 'Si el generador respeta el lado del cuadro y el estado final. Se verifica con una toma antes de generar el resto.');
  }

  /* ---------- auditoría con otros modelos ---------- */
  function propTexto() {
    var S = st(), e = etapa(), l = [];
    if (e && e.accion) { var a = S.aq; (a.planos || []).forEach(function (p) { l.push('Plano ' + p.n + ' (' + p.escala + ', ' + p.pantalla.join('-') + ' s): ' + p.texto + ' | ' + p.colocacion + ' | ' + p.luz); }); }
    else if (e) { (S.prop[e.id] ? S.prop[e.id].secciones : []).forEach(function (s) { l.push(s.h + ': ' + (s.tabla ? s.tabla.map(function (r) { return r.join(' = '); }).join('; ') : s.t)); }); }
    else { l.push('Obra completa: ' + S.acciones.reduce(function (n, a) { return n + a.planos.length; }, 0) + ' planos.'); S.acciones.forEach(function (a) { a.planos.forEach(function (p) { l.push('Plano ' + p.n + ': ' + p.texto + ' (' + p.escala + ')'); }); }); }
    return l.join('\n');
  }
  function promptAuditoria(nombre) {
    var S = st(), e = etapa(), resp = Object.keys(S.resp).map(function (k) { return '- ' + (ETQ[k] || k) + ': ' + S.resp[k]; }).join('\n');
    var base = e && e.auditoria ? e.auditoria : 'Evalúa la obra completa: dónde se cae la historia, qué le falta y qué regla de dirección se rompe.';
    return 'Eres auditor de dirección audiovisual. ' + base + '\n\nEtapa: ' + (e ? e.nombre : 'Cierre') + '\n\nRespuestas del autor hasta ahora:\n' + resp + '\n\nPropuesta de la app:\n' + propTexto() +
      '\n\nReglas que aplica la app: set y geografía antes de cualquier plano; identidad del personaje y luz por hora fijas entre planos; una sola acción por plano con estado inicial y final; duración según legibilidad; cámara fija; dirección de pantalla constante; un solo gesto ocular por plano.' +
      '\n\nResponde en no más de diez viñetas: dónde se cae la historia, qué le falta y qué regla se rompe. Solo da tu análisis: no generes documentos ni reescribas la obra.';
  }
  function htmlAuditoria() {
    var S = st(), id = (etapa() || { id: 'cierre' }).id, g = S.auditorias[id] || [];
    return '<div class="audit"><h4>Auditar esta etapa con otro modelo</h4><p class="chico gris">El botón copia el prompt de auditoría y abre el chat en otra pestaña. Pega allí, y trae la respuesta aquí.</p><div class="fila">' +
      Object.keys(URLS).map(function (n) { return '<button type="button" class="mini" data-aud="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
      '<textarea id="audResp" rows="3" placeholder="Pega aquí la respuesta de la auditoría"></textarea><div class="fila"><button type="button" class="mini" id="audGuardar">Guardar la respuesta</button></div>' +
      (g.length ? '<ul class="chico">' + g.map(function (x) { return '<li><b>' + esc(x.modelo) + '</b>: ' + esc(x.t).replace(/\n/g, '<br>') + '</li>'; }).join('') + '</ul>' : '') + '</div>';
  }
  function copiar(t) { return (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).catch(function () { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }); }
  var ultimoModelo = '';
  function enlazarTarjeta(r) {
    [].forEach.call(r.querySelectorAll('[data-aud]'), function (b) {
      b.onclick = function () { var n = b.getAttribute('data-aud'); ultimoModelo = n; copiar(promptAuditoria(n)).then(function () { b.textContent = n + ': copiado'; setTimeout(function () { b.textContent = n; }, 2200); }); window.open(URLS[n], '_blank', 'noopener'); ES.reg((etapa() || { id: 'cierre' }).id, 'audita', n); };
    });
    var g = r.querySelector('#audGuardar'); if (g) g.onclick = function () {
      var t = r.querySelector('#audResp').value.trim(); if (!t) return; var S = st(), id = (etapa() || { id: 'cierre' }).id;
      (S.auditorias[id] = S.auditorias[id] || []).push({ modelo: ultimoModelo || 'Otro modelo', t: t }); ES.reg(id, 'guarda auditoría', ultimoModelo); ES.guardar(); render();
    };
    [].forEach.call(r.querySelectorAll('[data-copia]'), function (b) { b.onclick = function () { copiar(b.getAttribute('data-copia')); b.textContent = 'Copiado'; setTimeout(function () { b.textContent = 'Copiar prompt'; }, 1800); }; });
    [].forEach.call(r.querySelectorAll('[data-img]'), function (b) { b.onclick = function () { var n = +b.getAttribute('data-img'), S = st(), p = null; S.acciones.concat([S.aq]).forEach(function (a) { (a.planos || []).forEach(function (x) { if (x.n === n) p = x; }); }); if (p) CIA.nivel2.generar('Single 16:9 storyboard frame, no text in the image.\n' + p.prompt, 'Plano ' + n, b); }; });
    [].forEach.call(r.querySelectorAll('[data-hoja]'), function (b) { b.onclick = function () { var f = st().ficha; CIA.nivel2.generar('Character model sheet on a plain neutral background: front, three-quarter and side views of ' + f.nombre + ', ' + f.rasgos + '; distinguishing mark: ' + f.marca + '. Consistent proportions and exact colors. No text, no labels.', 'Hoja modelo de ' + f.nombre, b); }; });
    var dl = r.querySelectorAll('[data-desc]'); [].forEach.call(dl, function (b) { b.onclick = function () { descargar(b.getAttribute('data-desc')); }; });
  }

  /* ---------- compuerta ---------- */
  function pintarGate() {
    var S = st(), d = document.createElement('div'); d.className = 'gate';
    if (S.paso === 'gate') {
      d.innerHTML = '<p class="serif">¿Estás de acuerdo o le cambias algo?</p><div class="fila"><button type="button" class="oro grande" id="gOk">Estoy de acuerdo</button><button type="button" class="grande" id="gCambio">Quiero cambiar algo</button></div><p class="chico gris">También puedes decir «de acuerdo» o decir qué cambias.</p>';
      gz.appendChild(d); $('#gOk').onclick = aceptar; $('#gCambio').onclick = pedirCambio;
    } else {
      var e = etapa(), h = '<p class="serif">Dime qué cambias, hablando o escribiendo.</p>';
      if (e && !e.accion && e.preguntas) h += '<p class="chico gris">Si quieres corregir una respuesta, elígela y escribe la nueva:</p><div class="chips">' + e.preguntas.map(function (q) { return '<button type="button" class="chip' + (S.cambioQ === q.id ? ' on' : '') + '" data-q="' + q.id + '">' + esc(ETQ[q.id] || q.id) + '</button>'; }).join('') + '</div>';
      if (S.cambioQ) h += '<p class="chico">Corrigiendo: <b>' + esc(ETQ[S.cambioQ] || S.cambioQ) + '</b>. Tu respuesta anterior: «' + esc(S.resp[S.cambioQ]) + '».</p>';
      h += '<div class="fila"><button type="button" class="mini" id="gVolver">Mejor estoy de acuerdo</button></div>';
      d.innerHTML = h; gz.appendChild(d);
      [].forEach.call(d.querySelectorAll('[data-q]'), function (b) { b.onclick = function () { S.cambioQ = b.getAttribute('data-q'); ES.guardar(); render(); }; });
      $('#gVolver').onclick = aceptar;
    }
  }
  function enGate(t) {
    var n = norm(t).replace(/[.,!¡¿?]/g, '').trim();
    if (n.split(/\s+/).length <= 7 && ACUERDO.test(n)) return aceptar();
    st().paso = 'cambio'; return enCambio(t, true);
  }
  function pedirCambio() { var S = st(); S.paso = 'cambio'; ES.reg((etapa() || { id: 'cierre' }).id, 'pide cambio', ''); ES.guardar(); decir('Dime qué cambias.', true, false, true); render(); }
  function enCambio(t, yaDicho) {
    var S = st(), e = etapa(), hechos;
    var n = norm(t).replace(/[.,!¡¿?]/g, '').trim();
    if (n.split(/\s+/).length <= 7 && ACUERDO.test(n)) return aceptar();
    if (e && e.accion) {
      var antes = JSON.stringify(S.aq.planos.map(function (p) { return p.pantalla; }));
      hechos = M.aplicarCambio(S.aq, t); delete S.aq.pantallaMax; var factor = S.aq.factor; S.aq.planos = M.ajustarDuraciones(M.planear(S.aq, S), S.aq); delete S.aq.factor; numerar(S, S.aq);
      ES.reg('acciones', 'cambia', t); S.paso = 'gate'; ES.guardar();
      decir('Hecho: ' + hechos.join('; ') + '. Te la muestro de nuevo. ¿Estás de acuerdo o le cambias algo?', true, false, true); render();
    } else if (e) {
      if (S.cambioQ) { var q = e.preguntas.filter(function (x) { return x.id === S.cambioQ; })[0], v = t;
        if (q && q.opciones) { var o = emparejar(t, q.opciones); if (!o) { decir('No reconocí esa opción. Elige una de las que aparecen.', true); return; } v = o.v; }
        S.resp[S.cambioQ] = v; ES.reg(e.id, 'corrige', S.cambioQ + ': ' + t); delete S.cambioQ;
        var notas = (S.prop[e.id] || {}).notas || []; var p = e.proponer(S); S.prop[e.id] = { titulo: p.titulo, secciones: p.secciones, cjd: p.cjd, notas: notas };
        S.paso = 'gate'; ES.guardar(); decir('Corregido. Te la muestro de nuevo. ¿Estás de acuerdo o le cambias algo?', true, false, true); render();
      } else {
        S.prop[e.id].notas = (S.prop[e.id].notas || []).concat([t]); ES.reg(e.id, 'nota de cambio', t); S.paso = 'gate'; ES.guardar();
        decir('Lo anoté como ajuste tuyo y quedó en la propuesta. Si quieres que cambie una respuesta concreta, pulsa «Quiero cambiar algo» y elige cuál. ¿Estás de acuerdo o le cambias algo?', true); render();
      }
    } else { S.cierreNotas = (S.cierreNotas || []).concat([t]); ES.reg('cierre', 'nota de cambio', t); S.paso = 'gate'; ES.guardar(); decir('Lo anoté. ¿Estás de acuerdo o le cambias algo?', true, false, true); render(); }
  }
  function aceptar() {
    var S = st(), e = etapa(); V.callar();
    ES.reg(e ? e.id : 'cierre', 'acepta', ''); if (!e) { S.paso = 'fin'; ES.guardar(); tu('Estoy de acuerdo'); decir('Terminamos. Tu proyecto está completo y puedes descargar todo.', true); return render(); }
    tu('Estoy de acuerdo');
    if (e.accion) { S.acciones.push(S.aq); S.paso = 'otra'; ES.guardar(); render(); return decir('Acción guardada. ¿Hay otra acción, o ya están todas?', true, false, true); }
    S.etapa++; S.q = 0; S.paso = 'preg'; ES.guardar();
    var sig = etapa();
    if (!sig) return proponerCierre();
    if (sig.accion) { S.aq = nuevaAccion(); ES.guardar(); }
    render(); decir(sig.intro, true).then(function (f) { if (f !== false) preguntar(); });
  }
  function nuevaAccion() { var S = st(); return { id: S.acciones.length + 1 }; }

  /* ---------- otra acción ---------- */
  function pintarOtra() {
    var d = document.createElement('div'); d.className = 'gate';
    d.innerHTML = '<p class="serif">¿Hay otra acción?</p><div class="fila"><button type="button" class="oro grande" id="oOtra">Sí, otra acción</button><button type="button" class="grande" id="oFin">Ya están todas</button></div>' + (st().acciones.length < 5 ? '<p class="chico gris">Recomiendo contar al menos cinco acciones para que la obra tenga arranque, giro y cierre.</p>' : '');
    gz.appendChild(d); $('#oOtra').onclick = function () { otra(true); }; $('#oFin').onclick = function () { otra(false); };
  }
  function enOtra(t) { var n = norm(t); if (/\b(termin|ya|todas|fin|nada|no hay)\b/.test(n) && !/\botra\b/.test(n)) otra(false); else if (/\b(si|otra|hay)\b/.test(n)) otra(true); else decir('Dime «otra acción» o «ya están todas».', true); }
  function otra(mas) {
    var S = st(); V.callar();
    if (mas) { tu('Sí, otra acción'); S.aq = nuevaAccion(); S.q = 0; S.paso = 'preg'; ES.guardar(); render(); preguntar(); }
    else { tu('Ya están todas'); S.etapa++; S.q = 0; S.paso = 'preg'; S.aq = {}; ES.guardar(); var sig = etapa(); render(); decir(sig.intro, true).then(function (f) { if (f !== false) preguntar(); }); }
  }

  /* ---------- cierre ---------- */
  function todosLosPlanos() { var o = []; st().acciones.forEach(function (a) { (a.planos || []).forEach(function (p) { o.push(p); }); }); o.forEach(function (p, i) { p.n = i + 1; }); return o; }
  function revisiones() {
    var S = st(), P = todosLosPlanos(), r = [], tiempos = S.acciones.filter(function (a) { return a.tipo === 'tiempo'; }).length;
    var partidas = S.acciones.filter(function (a) { return a.partes > 1; }).length;
    r.push(['Una sola acción por plano', partidas ? partidas + ' acción(es) contaban varias cosas y se partieron en planos.' : 'Todas las acciones eran una sola cosa.']);
    r.push(['Estado inicial y final declarados', S.acciones.filter(function (a) { return !a.ini; }).length ? S.acciones.filter(function (a) { return !a.ini; }).length + ' acción(es) no dijeron cómo empieza el personaje; se usó «como termina el plano anterior». Conviene revisarlas.' : 'Todas lo declaran.']);
    r.push(['Paso del tiempo con los ojos', tiempos > 3 ? 'Se usó ' + tiempos + ' veces. Recomiendo máximo tres: la regla se aprende y luego se agota.' : tiempos + ' uso(s), dentro de lo recomendado.']);
    var lugaresUsados = {}; S.acciones.forEach(function (a) { lugaresUsados[a.lugar] = 1; });
    var sin = (S.lugares || []).filter(function (l) { return !lugaresUsados[l.nombre]; }).map(function (l) { return l.nombre; });
    r.push(['Todos los lugares se usan', sin.length ? 'Sin planos: ' + sin.join(', ') + '. Conviene quitarlos del set o darles una acción.' : 'Todos los lugares tienen al menos una acción.']);
    r.push(['Luz por temperamento', (S.resp.temperamento && !tiene(S.resp.temperamento, ['ninguno', 'ninguna', 'nada', 'no'])) ? 'Un solo momento: ' + S.resp.temperamento : 'Ninguno; toda la luz es de continuidad.']);
    return r;
  }
  function presupuesto() {
    var P = todosLosPlanos(), pan = 0, gen = 0; P.forEach(function (p) { pan += (p.pantalla[0] + p.pantalla[1]) / 2; gen += p.generar || 0; });
    return { planos: P.length, pantalla: Math.round(pan), generar: gen, presupuesto: gen * 2 };
  }
  function htmlCierre() {
    var S = st(), pr = presupuesto(), rev = revisiones();
    return '<h3 class="serif">Cierre: tu proyecto completo</h3><p>' + pr.planos + ' planos de ' + S.acciones.length + ' acciones. Duran en pantalla unos ' + pr.pantalla + ' segundos; hay que generar ' + pr.generar + ' segundos, y con el factor de desperdicio 2 observado en producción conviene presupuestar ' + pr.presupuesto + ' segundos.</p>' +
      '<h4>Revisión de las reglas</h4>' + htmlTabla([['Regla', 'Resultado']].concat(rev)) +
      '<h4>Plates (fondos sin personaje) que hay que producir</h4>' + htmlTabla([['Lugar', 'Horas en que aparece']].concat((S.lugares || []).map(function (l) { var hs = {}; S.acciones.forEach(function (a) { if (a.lugar === l.nombre) hs[(M.HORAS.filter(function (h) { return h.id === a.hora; })[0] || {}).nombre] = 1; }); return [cap(l.nombre), Object.keys(hs).join(', ') || 'sin acciones']; }))) +
      '<h4>Descargar</h4><div class="fila"><button type="button" class="mini oro" data-desc="prompts">Prompts de todos los planos (.txt)</button><button type="button" class="mini" data-desc="csv">Guion técnico (.csv)</button><button type="button" class="mini" data-desc="vinetas">Viñetas para el módulo de cómic (.json)</button><button type="button" class="mini" data-desc="traza">Traza de decisiones (.json)</button></div>' +
      '<p class="chico gris">Las viñetas se abren en la pestaña Cómic con «Abrir proyecto». La traza de decisiones es la prueba de autoría: registra qué propuso la app y qué hiciste tú.</p>' +
      (S.cierreNotas ? '<h4>Ajustes del autor</h4><ul>' + S.cierreNotas.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
      htmlCjd(G.cjd('Entregar una obra planeada con las mismas reglas en todos los planos.', 'Entregar solo los prompts (descartado: sin la revisión de reglas no hay forma de ver qué quedó flojo).', 'Instrucciones de producción generativa, secciones 2, 3 y 9; registro de decisiones como prueba de autoría humana.', 'Si los planos funcionan en el generador elegido; la primera toma lo dirá.'));
  }
  function proponerCierre() {
    var S = st(); S.etapa = G.ETAPAS.length; S.paso = 'gate'; todosLosPlanos(); ES.reg('cierre', 'propone', ''); ES.guardar();
    render(); decir('Llegamos al cierre. Revisé las reglas sobre todos los planos. ¿Estás de acuerdo o le cambias algo?', true, false, true);
  }
  function pintarFin() {
    var tarjeta = document.createElement('div'); tarjeta.className = 'tarjeta'; tarjeta.innerHTML = htmlCierre() + htmlAuditoria() + '<div class="fila"><button type="button" class="mini" id="finNuevo">Empezar otro proyecto</button></div>';
    widget.appendChild(tarjeta); enlazarTarjeta(tarjeta); $('#finNuevo').onclick = function () { if (confirm('Esto borra el proyecto actual de este navegador. ¿Seguro? Antes descarga el proyecto con «Guardar proyecto».')) { ES.nuevo(); render(); } };
  }

  /* ---------- descargas ---------- */
  function bajar(nombre, tipo, contenido) { var b = new Blob([contenido], { type: tipo }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(a.href); }, 800); }
  function csv(f) { return f.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n'); }
  function descargar(que) {
    var S = st(), P = todosLosPlanos();
    if (que === 'prompts') bajar('cineia-prompts.txt', 'text/plain;charset=utf-8', P.map(function (p) { return '=== Plano ' + p.n + ' · ' + p.escala + ' · generar ' + p.generar + ' s ===\n' + p.prompt; }).join('\n\n'));
    if (que === 'csv') bajar('cineia-guion-tecnico.csv', 'text/csv;charset=utf-8', '﻿' + csv([['Plano', 'Acción', 'Lugar', 'Hora', 'Escala', 'Pantalla mínima (s)', 'Pantalla máxima (s)', 'Generar (s)', 'Encuadre', 'Luz', 'Empieza', 'Termina', 'Decisión']].concat(P.map(function (p) { return [p.n, p.accion, p.lugar, p.hora, p.escala, p.pantalla[0], p.pantalla[1], p.generar, p.colocacion, p.luz, p.estadoIni, p.estadoFin, 'propuesta de la app, aceptada por el autor']; }))));
    if (que === 'vinetas') {
      var n = P.length, tipoFn = { establecer: 'Establecer', recorrido: 'Transitar', reaccion: 'Reaccionar', descubrimiento: 'Revelar', detalle: 'Dato', amenaza: 'Girar', tiempo: 'Transitar' };
      var v = P.filter(function (p) { return p.generar; }).map(function (p, i) { return { n: i + 1, acto: p.n <= n / 3 ? 'Planteamiento' : p.n <= 2 * n / 3 ? 'Nudo' : 'Desenlace', bloque: cap(p.lugar || ''), verso: '', ve: p.texto, micro: p.estadoFin, funcion: tipoFn[p.tipo] || 'Reaccionar', intensidad: p.tipo === 'amenaza' ? 4 : 3, plano: cap(p.escala), emocion: cap(S.resp.sentir || ''), dura: Math.round((p.pantalla[0] + p.pantalla[1]) / 2 * 10) / 10, origen: 'Entrevista', tipo: 'boceto' }; });
      bajar('cineia-vinetas.json', 'application/json', JSON.stringify({ titulo: S.titulo || 'Mi obra', vinetas: v, personajes: [] }, null, 1));
    }
    if (que === 'traza') bajar('cineia-traza.json', 'application/json', JSON.stringify({ proyecto: S.titulo || 'Mi obra', traza: S.traza }, null, 1));
  }

  /* ---------- voz ---------- */
  function hablarMic() {
    var S = st(); if (escuchando) { escuchando.parar(); return; }
    V.callar(); var b = $('#bHablar'); b.textContent = 'Te escucho. Pulsa para terminar'; b.classList.add('grabando');
    escuchando = V.escuchar(function (p) { txt.value = p; });
    escuchando.promesa.then(function (r) {
      escuchando = null; b.textContent = 'Hablar'; b.classList.remove('grabando');
      if (r.error === 'not-allowed' || r.error === 'service-not-allowed') { aviso('El navegador no me dejó usar el micrófono. Permítelo en la barra de direcciones o escribe tu respuesta.'); modo = 'texto'; return; }
      if (r.error === 'network') { aviso('El reconocimiento de voz de este navegador necesita conexión a internet. Puedes escribir tu respuesta.'); modo = 'texto'; return; }
      var t = (r.texto || txt.value || '').trim();
      if (!t) { aviso('No te escuché. Pulsa Hablar para intentarlo de nuevo, o escribe.'); return; }
      txt.value = ''; recibir(t);
    });
  }

  window.addEventListener('DOMContentLoaded', function () { ES.cargar(); montar(); window.CIA.ent = { render: render, descargar: descargar, analizar: analizar }; });
})();
