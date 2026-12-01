/* app.js · Módulo de cómic de CineIA Studio
 * La mesa de composición: páginas, viñetas, maniquíes y globos que se mueven con el ratón,
 * el panel del Editor, los prompts, la conexión opcional con Gemini, las auditorías y el PDF.
 * Todo corre en el navegador. No hay servidor: el proyecto se guarda en este equipo y en un .json.
 */
(function () {
  var C = window.CineIAComicConfig, D = window.CineIADibujo, E = window.CineIAEditor;
  var $ = function (s) { return document.querySelector(s); };
  var esc = D.esc;

  var S = { proj: null, pag: 0, sel: {}, atras: [], adelante: [], pestana: 'editor', vistaFinal: false };
  var svg = null;

  /* ---------- Aviso breve ---------- */
  var tAviso;
  function aviso(t) { var a = $('#aviso'); a.textContent = t; a.style.display = 'block'; clearTimeout(tAviso); tAviso = setTimeout(function () { a.style.display = 'none'; }, 3200); }

  /* ---------- Guardado en este equipo (IndexedDB) ---------- */
  function bd() {
    return new Promise(function (ok, mal) {
      var r = indexedDB.open('cineia-comic', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('p'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { mal(r.error); };
    });
  }
  function bdPut(v) { return bd().then(function (db) { return new Promise(function (ok) { var t = db.transaction('p', 'readwrite'); t.objectStore('p').put(v, 'actual'); t.oncomplete = ok; t.onerror = ok; }); }).catch(function () {}); }
  function bdGet() { return bd().then(function (db) { return new Promise(function (ok) { var q = db.transaction('p').objectStore('p').get('actual'); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ok(null); }; }); }).catch(function () { return null; }); }
  var tGuardar;
  function guardarLuego() { clearTimeout(tGuardar); tGuardar = setTimeout(function () { if (S.proj) { S.proj.modificado = new Date().toISOString(); bdPut(S.proj); } }, 700); }

  /* ---------- Deshacer ---------- */
  function foto() { S.atras.push(JSON.stringify(S.proj)); if (S.atras.length > 30) S.atras.shift(); S.adelante = []; }
  function deshacer() { if (!S.atras.length) return; S.adelante.push(JSON.stringify(S.proj)); S.proj = JSON.parse(S.atras.pop()); S.pag = Math.min(S.pag, S.proj.paginas.length - 1); S.sel = {}; todo(); }
  function rehacer() { if (!S.adelante.length) return; S.atras.push(JSON.stringify(S.proj)); S.proj = JSON.parse(S.adelante.pop()); S.sel = {}; todo(); }

  /* ---------- Llave de Gemini ----------
   * Se guarda solo en este navegador: en la sesión (se borra al cerrar la pestaña) o, si el alumno lo pide,
   * en este equipo. Nunca se muestra de vuelta ni se manda a otro lugar que no sea Google.
   */
  var LLAVE = 'cineia_llave_gemini';
  function llave() { try { return sessionStorage.getItem(LLAVE) || localStorage.getItem(LLAVE) || ''; } catch (e) { return ''; } }
  function ponerLlave(v, recordar) {
    try { sessionStorage.removeItem(LLAVE); localStorage.removeItem(LLAVE); if (v) (recordar ? localStorage : sessionStorage).setItem(LLAVE, v); } catch (e) {}
  }
  function llaveRecordada() { try { return !!localStorage.getItem(LLAVE); } catch (e) { return false; } }

  function gemini(modelo, partes, config) {
    var k = llave();
    if (!k) return Promise.reject(new Error('Falta la llave de la API.'));
    return fetch(C.modelos.endpoint + modelo + ':generateContent', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k },
      body: JSON.stringify({ contents: [{ role: 'user', parts: partes }], generationConfig: config || {} })
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error((j.error && j.error.message) || ('Error ' + r.status));
        return j;
      });
    });
  }
  function textoDe(j) { try { return j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('').trim(); } catch (e) { return ''; } }
  function imagenDe(j) {
    try { var p = j.candidates[0].content.parts.filter(function (x) { return x.inlineData || x.inline_data; })[0]; var d = p.inlineData || p.inline_data; return 'data:' + (d.mimeType || d.mime_type) + ';base64,' + d.data; } catch (e) { return ''; }
  }
  function parteImagen(dataUrl) { var m = /^data:([^;]+);base64,(.*)$/.exec(dataUrl); return { inline_data: { mime_type: m[1], data: m[2] } }; }

  /* ---------- Fuentes embebidas (para PNG y para mandar a Gemini) ---------- */
  var fuentesCSS = null;
  function cargarFuentes() {
    if (fuentesCSS) return Promise.resolve(fuentesCSS);
    var arch = [['CIA Letra', 'normal', 'fonts/ComicNeue-Bold.ttf'], ['CIA Letra', 'italic', 'fonts/ComicNeue-BoldItalic.ttf'], ['CIA Sfx', 'normal', 'fonts/Bangers-Regular.ttf']];
    return Promise.all(arch.map(function (a) {
      return fetch(a[2]).then(function (r) { return r.blob(); }).then(function (b) {
        return new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { ok("@font-face{font-family:'" + a[0] + "';font-style:" + a[1] + ";font-weight:700;src:url(" + fr.result + ")}"); }; fr.readAsDataURL(b); });
      }).catch(function () { return ''; });
    })).then(function (l) { fuentesCSS = l.join(''); return fuentesCSS; });
  }
  function svgAImagen(pg, ancho, modo, recorte, tipo) {
    return cargarFuentes().then(function (css) {
      var s = D.pagina(pg, { modo: modo, fuentes: css, ancho: ancho, prefijo: 'x' });
      return new Promise(function (ok, mal) {
        var img = new Image();
        img.onload = function () {
          var k = ancho / D.W, cv = document.createElement('canvas'), r = recorte || { x: 0, y: 0, w: D.W, h: D.H };
          cv.width = Math.round(r.w * k); cv.height = Math.round(r.h * k);
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
          cx.drawImage(img, -r.x * k, -r.y * k, D.W * k, D.H * k);
          ok(cv.toDataURL(tipo || 'image/png', 0.9));
        };
        img.onerror = mal;
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
      });
    });
  }
  function descargar(nombre, url) { var a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); }
  function copiar(t) {
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { aviso('Copiado. Pégalo donde quieras.'); }, function () {
      var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); aviso('Copiado.'); } catch (e) { aviso('No se pudo copiar: selecciónalo a mano.'); } ta.remove();
    });
  }
  function reducir(dataUrl, max) {
    return new Promise(function (ok) {
      var img = new Image(); img.onload = function () {
        var k = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); ok(cv.toDataURL('image/jpeg', 0.88));
      }; img.onerror = function () { ok(dataUrl); }; img.src = dataUrl;
    });
  }
  function leerArchivo(file) { return new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.readAsDataURL(file); }); }
  function pedirImagen(cb) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () { if (inp.files[0]) leerArchivo(inp.files[0]).then(function (d) { return reducir(d, 1800); }).then(cb); };
    inp.click();
  }

  /* ---------- Proyecto ---------- */
  function proyectoNuevo(titulo) {
    return { modulo: 'cineia-comic', version: 1, titulo: titulo || 'Mi cómic', autor: '', estilo: 'europeo', idioma: 'en', prohibiciones: '', personajes: [], paginas: [], auditorias: {}, vinetas: [], creado: new Date().toISOString() };
  }
  function desdeVinetas(vinetas, extra) {
    var p = proyectoNuevo(extra.titulo);
    p.vinetas = vinetas; p.personajes = extra.personajes || [];
    var r = E.armar(vinetas, p);
    p.personajes = r.personajes; p.paginas = r.paginas;
    return p;
  }
  function paginaBlanca() {
    var pg = { id: E.uid('pg'), paneles: [], globos: [], razones: [] };
    for (var i = 0; i < 3; i++) pg.paneles.push({ id: E.uid('v'), plano: 'Plano general', funcion: '', emocion: '', intensidad: 3, ve: '', micro: '', verso: '', maniquies: [], horizonte: 0.62 });
    E.diagramar(pg, 'filas');
    pg.paneles.forEach(function (p) { p.maniquies = [{ id: E.uid('m'), pose: 'pie', fx: 0.5, fy: 0.92, s: 0.55, color: '#8C8C8C', etiqueta: '' }]; });
    return pg;
  }
  function abrirProyecto(p) {
    S.proj = p; S.pag = 0; S.sel = {}; S.atras = []; S.adelante = [];
    $('#inicio').style.display = 'none'; $('#mesa').classList.add('si');
    ['#btnGuardar', '#btnPdfBoceto', '#btnPdfFinal'].forEach(function (b) { $(b).disabled = false; });
    todo(); guardarLuego();
  }
  function importar(texto) {
    var j; try { j = JSON.parse(texto); } catch (e) { aviso('Ese archivo no es un .json válido.'); return; }
    if (j && j.modulo === 'cineia-comic') return abrirProyecto(j);
    var vin = Array.isArray(j) ? j : (j.vinetas || j.viñetas || j.paneles);
    if (!Array.isArray(vin) || !vin.length) { aviso('No encontré viñetas en ese archivo.'); return; }
    vin = vin.map(function (v, i) { return Object.assign({ n: i + 1 }, v); });
    abrirProyecto(desdeVinetas(vin, { titulo: j.titulo || 'Mi cómic', personajes: j.personajes }));
  }
  function cargarEjemplo() {
    var go = function () {
      var personajes = [
        { id: 'p_ambar', nombre: 'Ámbar', descripcion: 'ardilla dorada joven, la hermana mayor que cuida a sus hermanos', cuerpo: 'humano', color: '#C98B2B' },
        { id: 'p_brizna', nombre: 'Brizna', descripcion: 'ardilla dorada pequeña, hermana de Ámbar, ágil y traviesa', cuerpo: 'humano', color: '#6E8FA8' },
        { id: 'p_nuez', nombre: 'Nuez', descripcion: 'ardilla dorada pequeña, el hermano menor de Ámbar', cuerpo: 'humano', color: '#9A6E9E' },
        { id: 'p_madre', nombre: 'Madre', descripcion: 'ardilla dorada adulta, la madre de Ámbar', cuerpo: 'humano', color: '#6F9A6A' },
        { id: 'p_junco', nombre: 'Junco', descripcion: 'guardia del bosque que se arrepiente y se vuelve familia', cuerpo: 'humano', color: '#B5654F' }
      ];
      abrirProyecto(desdeVinetas(window.CineIAVinetas, { titulo: 'El bosque cambia', personajes: personajes }));
      aviso('El Editor armó ' + S.proj.paginas.length + ' páginas con las 72 viñetas.');
    };
    if (window.CineIAVinetas) return go();
    var sc = document.createElement('script'); sc.src = '../../assets/js/vinetas.js'; sc.onload = go; sc.onerror = function () { aviso('No pude cargar la obra de ejemplo.'); }; document.head.appendChild(sc);
  }

  /* ---------- Ayudas de selección ---------- */
  function pg() { return S.proj.paginas[S.pag]; }
  function panelPorId(id) { return pg().paneles.filter(function (p) { return p.id === id; })[0]; }
  function globoPorId(id) { return (pg().globos || []).filter(function (g) { return g.id === id; })[0]; }
  function maniquiPorId(id) {
    var r = null; pg().paneles.forEach(function (p) { (p.maniquies || []).forEach(function (d) { if (d.id === id) r = { d: d, p: p }; }); }); return r;
  }
  function panelActual() {
    if (S.sel.tipo === 'panel') return panelPorId(S.sel.id);
    if (S.sel.tipo === 'maniqui') { var m = maniquiPorId(S.sel.id); return m && m.p; }
    if (S.sel.tipo === 'globo') { var g = globoPorId(S.sel.id); return g && g.panel ? panelPorId(g.panel) : null; }
    return null;
  }
  function panelEn(x, y) { var r = null; pg().paneles.forEach(function (p) { if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) r = p; }); return r; }

  /* ---------- Dibujo ---------- */
  function todo() { $('#tituloObra').textContent = S.proj ? '· ' + S.proj.titulo : ''; dibujarFases(); dibujarHojas(); dibujar(); dibujarLado(); guardarLuego(); }
  function dibujar() {
    if (!S.proj) return;
    var html = D.pagina(pg(), { modo: S.vistaFinal ? 'final' : 'boceto', sel: S.vistaFinal ? {} : S.sel, etiquetas: !S.vistaFinal, guias: !S.vistaFinal });
    // Se conserva el mismo nodo <svg> entre dibujos: así el doble clic y el arrastre no se pierden.
    if (!svg || !svg.isConnected) { $('#lienzo').innerHTML = html; svg = $('#lienzo svg'); conectarLienzo(); }
    else svg.innerHTML = html.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    if (pg().imagenPagina && S.vistaFinal) {
      var bg = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      bg.setAttribute('href', pg().imagenPagina); bg.setAttribute('x', 0); bg.setAttribute('y', 0); bg.setAttribute('width', D.W); bg.setAttribute('height', D.H);
      bg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      svg.insertBefore(bg, svg.querySelector('[data-k=panel]'));
      Array.prototype.forEach.call(svg.querySelectorAll('[data-k=panel]'), function (n) { n.style.display = 'none'; });
    }
  }
  function dibujarHojas() {
    var cont = $('#hojas'), n = S.proj.paginas.length, h = '';
    S.proj.paginas.forEach(function (p, i) {
      h += '<div class="hoja' + (i === S.pag ? ' actual' : '') + '" data-i="' + i + '" role="button" tabindex="0" aria-label="Página ' + (i + 1) + '">' +
        D.pagina(p, { modo: p.imagenPagina ? 'final' : 'boceto', etiquetas: false, prefijo: 't' + i }) +
        '<div class="pie"><span>' + (i + 1) + (i % 2 ? ' · izq.' : ' · der.') + '</span><span>' + p.paneles.length + ' viñ.</span></div></div>';
    });
    var resto = n % 4;
    h += '<div class="chico ' + (resto ? '' : 'gris') + '" style="' + (resto ? 'color:var(--aviso)' : '') + '">' + n + ' páginas. ' + (resto ? 'Para engrapar faltan ' + (4 - resto) + ' (van de cuatro en cuatro).' : 'Se puede engrapar: es múltiplo de cuatro.') + '</div>';
    h += '<div class="fila"><button type="button" class="mini" data-acc="nueva">+ Página</button><button type="button" class="mini" data-acc="duplicar">Duplicar</button>' +
      '<button type="button" class="mini" data-acc="subir" title="Mover antes">Antes</button><button type="button" class="mini" data-acc="bajar" title="Mover después">Después</button>' +
      '<button type="button" class="mini" data-acc="borrar">Quitar página</button></div>';
    cont.innerHTML = h;
    Array.prototype.forEach.call(cont.querySelectorAll('.hoja'), function (el) {
      el.onclick = function () { S.pag = +el.dataset.i; S.sel = {}; dibujarHojas(); dibujar(); dibujarLado(); };
      el.onkeydown = function (e) { if (e.key === 'Enter') el.onclick(); };
    });
    Array.prototype.forEach.call(cont.querySelectorAll('[data-acc]'), function (b) { b.onclick = function () { accionPagina(b.dataset.acc, b); }; });
  }
  var confirmarBorrado = false;
  function accionPagina(a, b) {
    var ps = S.proj.paginas, i = S.pag;
    if (a === 'borrar') {
      if (ps.length < 2) return aviso('El cómic necesita al menos una página.');
      if (!confirmarBorrado) { confirmarBorrado = true; b.textContent = '¿Seguro? Clic otra vez'; setTimeout(function () { confirmarBorrado = false; if (b.isConnected) b.textContent = 'Quitar página'; }, 3000); return; }
      confirmarBorrado = false;
    }
    foto();
    if (a === 'nueva') { ps.splice(i + 1, 0, paginaBlanca()); S.pag = i + 1; }
    if (a === 'duplicar') { var c = JSON.parse(JSON.stringify(ps[i])); c.id = E.uid('pg'); c.paneles.forEach(function (p) { var viejo = p.id; p.id = E.uid('v'); (c.globos || []).forEach(function (g) { if (g.panel === viejo) g.panel = p.id; }); (p.maniquies || []).forEach(function (d) { d.id = E.uid('m'); }); }); (c.globos || []).forEach(function (g) { g.id = E.uid('g'); }); ps.splice(i + 1, 0, c); S.pag = i + 1; }
    if (a === 'subir' && i > 0) { ps.splice(i - 1, 0, ps.splice(i, 1)[0]); S.pag = i - 1; }
    if (a === 'bajar' && i < ps.length - 1) { ps.splice(i + 1, 0, ps.splice(i, 1)[0]); S.pag = i + 1; }
    if (a === 'borrar') { ps.splice(i, 1); S.pag = Math.max(0, i - 1); }
    S.sel = {}; todo();
  }

  /* ---------- Fases y compuertas ---------- */
  function dibujarFases() {
    var h = '';
    C.fases.forEach(function (f) {
      var ok = S.proj && S.proj.auditorias && S.proj.auditorias[f.id] && S.proj.auditorias[f.id].aprobada;
      h += '<button type="button" data-f="' + f.id + '" class="' + (f.id === 'comic' ? 'actual' : '') + '"><span class="n">' + f.n + '</span>' + esc(f.nombre) + (f.compuerta ? '<span class="punto' + (ok ? ' ok' : '') + '" title="Compuerta: ' + esc(f.compuerta) + (ok ? ' (aprobada)' : '') + '"></span>' : '') + '</button>';
    });
    $('#fases').innerHTML = h;
    Array.prototype.forEach.call($('#fases').querySelectorAll('button'), function (b) {
      b.onclick = function () {
        if (b.dataset.f === 'comic') { if (S.proj) { S.pestana = 'auditoria'; dibujarLado(); } return; }
        abrirFase(C.fases.filter(function (f) { return f.id === b.dataset.f; })[0]);
      };
    });
  }
  function abrirFase(f) {
    var dlg = $('#dialogo'), a = (S.proj && S.proj.auditorias[f.id]) || {};
    var prompt = f.pregunta ? 'Eres un lector exigente y honesto. ' + f.pregunta + '\n\n[Pega aquí el texto o adjunta el archivo de esta fase]' : '';
    dlg.innerHTML = '<p class="ojo">Fase ' + f.n + '</p><h2 class="serif" style="font-weight:400;margin:6px 0 10px">' + esc(f.nombre) + '</h2><p class="gris">' + esc(f.que) + '</p>' +
      (f.compuerta ? '<div class="caja" style="margin-top:14px"><h4>Compuerta: ' + esc(f.compuerta) + '</h4><p class="chico gris">Antes de pasar a la siguiente fase, alguien que no conoce la historia la revisa. Puede ser Gemini o ChatGPT en su versión gratuita: copia el prompt, pégalo allá con tu material y trae aquí la respuesta.</p>' +
        '<div class="prompt">' + esc(prompt) + '</div><div class="fila"><button type="button" class="mini oro" id="dCopiar">Copiar prompt</button><a class="chico" href="' + C.enlaces.gemini + '" target="_blank" rel="noopener">Abrir Gemini</a><a class="chico" href="' + C.enlaces.chatgpt + '" target="_blank" rel="noopener">Abrir ChatGPT</a></div>' +
        (S.proj ? '<label class="etq">Lo que respondió</label><textarea id="dResp">' + esc(a.respuesta || '') + '</textarea><label class="fila chico"><input type="checkbox" id="dOk"' + (a.aprobada ? ' checked' : '') + '> La compuerta está aprobada</label>' : '') + '</div>' : '') +
      '<div class="fila" style="margin-top:16px;justify-content:space-between"><a href="' + (f.libro || C.enlaces.libro) + '" class="chico">Esta fase en el libro de CineIA Studio</a><button type="button" class="mini" id="dCerrar">Cerrar</button></div>';
    dlg.showModal();
    var cp = $('#dCopiar'); if (cp) cp.onclick = function () { copiar(prompt); };
    $('#dCerrar').onclick = function () {
      if (S.proj && $('#dResp')) { S.proj.auditorias[f.id] = { respuesta: $('#dResp').value, aprobada: $('#dOk').checked }; dibujarFases(); guardarLuego(); }
      dlg.close();
    };
  }

  /* ---------- Panel lateral ---------- */
  var PESTANAS = [['editor', 'Editor'], ['seleccion', 'Selección'], ['personajes', 'Personajes'], ['auditoria', 'Auditoría'], ['conexion', 'Conexión']];
  function dibujarLado() {
    if (!S.proj) return;
    $('#pestanas').innerHTML = PESTANAS.map(function (t) { return '<button type="button" role="tab" data-t="' + t[0] + '" aria-selected="' + (S.pestana === t[0]) + '">' + t[1] + '</button>'; }).join('');
    Array.prototype.forEach.call($('#pestanas').querySelectorAll('button'), function (b) { b.onclick = function () { S.pestana = b.dataset.t; dibujarLado(); }; });
    var c = $('#contenido');
    ({ editor: ladoEditor, seleccion: ladoSeleccion, personajes: ladoPersonajes, auditoria: ladoAuditoria, conexion: ladoConexion })[S.pestana](c);
  }
  function enlazar(c, mapa) { Object.keys(mapa).forEach(function (sel) { var el = c.querySelector(sel); if (el) el.onclick = mapa[sel]; }); }

  function ladoEditor(c) {
    var p = pg(), num = S.pag + 1, en = S.proj.idioma === 'en';
    var h = '<div class="caja"><p class="ojo">Página ' + num + (num % 2 ? ' · derecha' : ' · izquierda') + '</p><h4>Lo que decidió el Editor</h4>';
    if (!p.razones || !p.razones.length) h += '<p class="chico gris">Esta página la compusiste tú. El Editor no tomó decisiones aquí.</p>';
    (p.razones || []).forEach(function (r) {
      var R = E.REGLAS[r.r] || {};
      h += '<div class="razon chico' + (r.aviso ? ' aviso' : '') + '"><b>' + esc(R.t || '') + '.</b> ' + esc(r.t) + '</div>';
    });
    h += '</div><div class="caja"><h4>Cambiar la diagramación</h4><p class="chico gris">Los maniquíes y los globos se mueven con sus viñetas.</p><div class="chips">';
    E.variantesDe(p).forEach(function (v) { h += '<button type="button" class="mini" data-var="' + v.id + '" aria-pressed="' + v.actual + '" title="' + esc(v.razon) + '">' + esc(v.nombre) + '</button>'; });
    h += '</div><p class="chico gris" id="razonVar">' + esc((E.VARIANTES[p.variante] || {}).razon || '') + '</p></div>';
    h += '<div class="caja"><h4>Prompt de la hoja completa</h4><p class="chico gris">Para ilustrar la página entera de una vez: descarga el boceto, súbelo a Gemini o a ChatGPT y pega este prompt.</p>' +
      '<div class="fila"><button type="button" class="mini" data-idi="en" aria-pressed="' + en + '">Inglés</button><button type="button" class="mini" data-idi="es" aria-pressed="' + !en + '">Español</button></div>' +
      '<div class="prompt">' + esc(E.promptPagina(p, num, S.proj, en)) + '</div>' +
      '<div class="fila"><button type="button" class="mini oro" id="cpPag">Copiar prompt</button><button type="button" class="mini" id="pngPag">Descargar boceto (PNG)</button>' +
      (llave() ? '<button type="button" class="mini" id="genPag">Ilustrar la hoja con Gemini</button>' : '') +
      (p.imagenPagina ? '<button type="button" class="mini" id="quitarPag">Quitar ilustración de la hoja</button>' : '<button type="button" class="mini" id="subirPag">Subir ilustración de la hoja</button>') + '</div>' +
      '<p class="chico gris">' + (en ? 'Los modelos de imagen siguen mejor las instrucciones en inglés; la escena puede quedarse en español.' : 'Si el modelo no respeta bien el boceto, prueba la versión en inglés.') + '</p></div>';
    h += '<div class="caja"><h4>Rehacer el boceto</h4><p class="chico gris">El Editor vuelve a acomodar todas las viñetas desde cero. Se pierde lo que moviste a mano (se puede deshacer).</p><button type="button" class="mini" id="rehacerTodo"' + (S.proj.vinetas && S.proj.vinetas.length ? '' : ' disabled') + '>Volver a armar todo</button></div>';
    h += '<details class="caja"><summary>Los principios del Editor</summary>' + Object.keys(E.REGLAS).map(function (k) { var R = E.REGLAS[k]; return '<div class="razon chico"><b>' + R.n + ' · ' + esc(R.t) + '.</b> ' + esc(R.d) + '</div>'; }).join('') + '</details>';
    c.innerHTML = h;
    Array.prototype.forEach.call(c.querySelectorAll('[data-var]'), function (b) { b.onclick = function () { foto(); E.rediagramar(pg(), b.dataset.var); pg().razones = (pg().razones || []).filter(function (r) { return !r.manual; }); pg().razones.push({ r: 'unidad', t: 'Cambiaste la diagramación a «' + E.VARIANTES[b.dataset.var].nombre.toLowerCase() + '».', manual: true }); todo(); }; });
    Array.prototype.forEach.call(c.querySelectorAll('[data-idi]'), function (b) { b.onclick = function () { S.proj.idioma = b.dataset.idi; dibujarLado(); guardarLuego(); }; });
    var conf = false;
    enlazar(c, {
      '#cpPag': function () { copiar(E.promptPagina(pg(), num, S.proj, S.proj.idioma === 'en')); },
      '#pngPag': function () { svgAImagen(pg(), 1200, 'boceto').then(function (u) { descargar((S.proj.titulo || 'comic') + ' - boceto pagina ' + num + '.png', u); }); },
      '#genPag': function () { ilustrarHoja(this); },
      '#subirPag': function () { pedirImagen(function (d) { foto(); pg().imagenPagina = d; S.vistaFinal = true; $('#tVista').setAttribute('aria-pressed', 'true'); todo(); }); },
      '#quitarPag': function () { foto(); delete pg().imagenPagina; todo(); },
      '#rehacerTodo': function () {
        if (!conf) { conf = true; this.textContent = '¿Seguro? Clic otra vez'; return; }
        foto(); var r = E.armar(S.proj.vinetas, S.proj); S.proj.paginas = r.paginas; S.pag = 0; S.sel = {}; todo(); aviso('El Editor volvió a armar ' + r.paginas.length + ' páginas.');
      }
    });
  }

  function ilustrarHoja(btn) {
    var p = pg(), num = S.pag + 1;
    btn.disabled = true; btn.textContent = 'Ilustrando…';
    svgAImagen(p, 900, 'boceto', null, 'image/jpeg').then(function (guia) {
      var partes = [{ text: E.promptPagina(p, num, S.proj, true) }, parteImagen(guia)];
      (S.proj.personajes || []).forEach(function (c) { if (c.imagen) { partes.push({ text: 'Reference sheet for ' + c.nombre + ':' }); partes.push(parteImagen(c.imagen)); } });
      return gemini(C.modelos.imagen, partes, { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '2:3' } });
    }).then(function (j) {
      var img = imagenDe(j); if (!img) throw new Error('Gemini no devolvió imagen. ' + textoDe(j));
      return reducir(img, 1800);
    }).then(function (img) { foto(); p.imagenPagina = img; S.vistaFinal = true; $('#tVista').setAttribute('aria-pressed', 'true'); todo(); aviso('Hoja ilustrada.'); })
      .catch(function (e) { aviso(e.message); btn.disabled = false; btn.textContent = 'Ilustrar la hoja con Gemini'; });
  }

  var PLANOS = ['Gran plano general', 'Plano general', 'Plano americano', 'Plano medio', 'Plano medio corto', 'Primer plano', 'Primerísimo / detalle'];
  var FUNCIONES = ['Establecer', 'Revelar', 'Impactar', 'Reaccionar', 'Contemplar', 'Transitar', 'Decidir'];
  var EMOCIONES = ['Ternura', 'Gracia', 'Determinación', 'Alivio', 'Ira contenida', 'Miedo', 'Desamparo', 'Duelo', 'Sorpresa', 'Culpa'];
  function opciones(lista, v) { return lista.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); }
  function iconoPose(k) {
    var pose = D.POSES[k], p = { id: 'ic', pose: k, fx: 0.5, fy: k === 'rostro' ? 1.05 : k === 'busto' ? 1 : 0.95, s: k === 'rostro' ? 0.85 : k === 'busto' ? 0.9 : k === 'acostado' ? 0.8 : 0.85, color: '#ABA597' };
    var pan = { x: 0, y: 0, w: 100, h: 100 };
    var s = D.pagina({ paneles: [Object.assign({ id: 'icp' + k, maniquies: [p] }, pan, { imagen: '', plano: '' })] }, { etiquetas: false, guias: false, prefijo: 'i' + k });
    return s.replace('viewBox="0 0 1000 1500"', 'viewBox="0 0 100 100"').replace(/<rect x="0" y="0" width="1000" height="1500"[^>]*>/, '').replace(/fill="#F7F5EF"/, 'fill="none"').replace(/stroke="#111" stroke-width="5"/, 'stroke="none"') + '<span>' + esc(pose.nombre) + '</span>';
  }

  function ladoSeleccion(c) {
    var t = S.sel.tipo, h = '';
    if (!t) { c.innerHTML = '<div class="caja"><h4>Nada seleccionado</h4><p class="chico gris">Haz clic en una viñeta, un maniquí o un globo. Arrastra para mover; el cuadrito dorado cambia el tamaño. Doble clic en un globo para escribir.</p></div>'; return; }
    if (t === 'globo') {
      var g = globoPorId(S.sel.id); if (!g) return;
      var tp = D.TIPOS[g.tipo] || {};
      h += '<div class="caja"><p class="ojo">Globo</p><h4>Casting de la voz</h4><p class="chico gris">' + esc(tp.voz || '') + '</p><div class="chips">';
      Object.keys(D.TIPOS).forEach(function (k) { h += '<button type="button" class="mini" data-tipo="' + k + '" aria-pressed="' + (g.tipo === k) + '" title="' + esc(D.TIPOS[k].voz) + '">' + esc(D.TIPOS[k].nombre) + '</button>'; });
      h += '</div></div><div class="caja"><h4>Texto</h4><textarea id="gTexto">' + esc(g.texto) + '</textarea><p class="chico gris">*palabra* la resalta, **palabra** la agranda, ***palabra*** la hace enorme. Enter salta de línea.</p>' +
        '<label class="etq">Tamaño de letra</label><input type="range" id="gTam" min="14" max="' + (g.tipo === 'sfx' ? 160 : 60) + '" value="' + (g.tam || (g.tipo === 'sfx' ? Math.round(Math.max(40, g.h * 0.62)) : 24)) + '">' +
        (g.tipo === 'sfx' ? '<label class="etq">Color</label><div class="chips">' + ['#E0302A', '#F2B705', '#1F3A5F', '#FFFFFF', '#111111'].map(function (col) { return '<button type="button" class="mini" data-col="' + col + '" style="background:' + col + ';width:34px"></button>'; }).join('') + '</div><label class="etq">Giro</label><input type="range" id="gGiro" min="-30" max="30" value="' + (g.giro != null ? g.giro : -8) + '">' : '') +
        '<div class="fila">' + (tp.cola ? '<button type="button" class="mini" id="gCola">' + (g.tx != null ? 'Quitar la cola' : 'Poner cola') + '</button>' : '') + '<button type="button" class="mini" id="gBorrar">Borrar globo</button></div></div>';
      c.innerHTML = h;
      Array.prototype.forEach.call(c.querySelectorAll('[data-tipo]'), function (b) { b.onclick = function () { foto(); g.tipo = b.dataset.tipo; if (D.TIPOS[g.tipo].cola && g.tx == null) { g.tx = g.x + g.w / 2; g.ty = g.y + g.h + 60; } dibujar(); dibujarLado(); guardarLuego(); }; });
      Array.prototype.forEach.call(c.querySelectorAll('[data-col]'), function (b) { b.onclick = function () { foto(); g.color = b.dataset.col; dibujar(); guardarLuego(); }; });
      $('#gTexto').onfocus = foto; $('#gTexto').oninput = function () { g.texto = this.value; dibujar(); guardarLuego(); };
      $('#gTam').onpointerdown = foto; $('#gTam').oninput = function () { g.tam = +this.value; dibujar(); guardarLuego(); };
      if ($('#gGiro')) { $('#gGiro').onpointerdown = foto; $('#gGiro').oninput = function () { g.giro = +this.value; dibujar(); guardarLuego(); }; }
      enlazar(c, {
        '#gCola': function () { foto(); if (g.tx != null) { g.tx = null; g.ty = null; } else { g.tx = g.x + g.w / 2; g.ty = g.y + g.h + 60; } dibujar(); dibujarLado(); guardarLuego(); },
        '#gBorrar': borrarSeleccion
      });
      return;
    }
    if (t === 'maniqui') {
      var m = maniquiPorId(S.sel.id); if (!m) return;
      var d = m.d;
      h += '<div class="caja"><p class="ojo">Maniquí</p><h4>Pose</h4><div class="poses">';
      Object.keys(D.POSES).forEach(function (k) { h += '<button type="button" data-pose="' + k + '" aria-pressed="' + (d.pose === k) + '">' + iconoPose(k) + '</button>'; });
      h += '</div></div><div class="caja"><h4>Quién es</h4><div class="chips"><button type="button" class="mini" data-per="" aria-pressed="' + !d.personaje + '">Sin nombre</button>';
      S.proj.personajes.forEach(function (pp) { h += '<button type="button" class="mini" data-per="' + pp.id + '" aria-pressed="' + (d.personaje === pp.id) + '"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + pp.color + ';margin-right:6px"></span>' + esc(pp.nombre) + '</button>'; });
      h += '</div><label class="etq">Tamaño en la viñeta</label><input type="range" id="mTam" min="5" max="300" value="' + Math.round(d.s * 100) + '">' +
        '<div class="fila"><button type="button" class="mini" id="mVoltear">Voltear (mira al otro lado)</button><button type="button" class="mini" id="mBorrar">Borrar maniquí</button></div>' +
        '<p class="chico gris">La muesca de la cabeza marca hacia dónde mira. Si dos viñetas seguidas se miran, el lector entiende que están frente a frente: eso es el raccord de miradas.</p></div>';
      c.innerHTML = h;
      Array.prototype.forEach.call(c.querySelectorAll('[data-pose]'), function (b) { b.onclick = function () { foto(); d.pose = b.dataset.pose; dibujar(); dibujarLado(); guardarLuego(); }; });
      Array.prototype.forEach.call(c.querySelectorAll('[data-per]'), function (b) { b.onclick = function () { foto(); var pp = S.proj.personajes.filter(function (x) { return x.id === b.dataset.per; })[0]; d.personaje = pp ? pp.id : ''; d.etiqueta = pp ? pp.nombre : ''; d.color = pp ? pp.color : '#8C8C8C'; if (pp && pp.cuerpo === 'cuadrupedo' && !/busto|rostro/.test(d.pose)) d.pose = 'cuadrupedo'; dibujar(); dibujarLado(); guardarLuego(); }; });
      $('#mTam').onpointerdown = foto; $('#mTam').oninput = function () { d.s = this.value / 100; dibujar(); guardarLuego(); };
      enlazar(c, { '#mVoltear': function () { foto(); d.voltear = !d.voltear; dibujar(); guardarLuego(); }, '#mBorrar': borrarSeleccion });
      return;
    }
    // Viñeta
    var p = panelActual(); if (!p) return;
    var en = S.proj.idioma === 'en', idx = pg().paneles.indexOf(p) + 1;
    h += '<div class="caja"><p class="ojo">Viñeta ' + idx + (p.vineta ? ' · desglose n.º ' + p.vineta : '') + (p.bloque ? ' · ' + esc(p.bloque) : '') + '</p>' +
      (p.verso ? '<p class="serif" style="margin:0;font-style:italic;color:var(--oro)">«' + esc(p.verso) + '»</p>' : '') +
      '<label class="etq">Plano</label><select id="vPlano">' + opciones(PLANOS, p.plano) + '</select>' +
      '<div class="fila" style="gap:8px"><div style="flex:1"><label class="etq">Función</label><select id="vFun"><option value=""></option>' + opciones(FUNCIONES, p.funcion) + '</select></div>' +
      '<div style="flex:1"><label class="etq">Emoción</label><select id="vEmo"><option value=""></option>' + opciones(EMOCIONES, p.emocion) + '</select></div></div>' +
      '<label class="etq">Qué se ve</label><textarea id="vVe">' + esc(p.ve) + '</textarea>' +
      '<label class="etq">El detalle que importa</label><textarea id="vMicro" style="min-height:50px">' + esc(p.micro) + '</textarea>' +
      '<label class="etq">Línea de horizonte (cámara alta o baja)</label><input type="range" id="vHz" min="5" max="95" value="' + Math.round((p.horizonte != null ? p.horizonte : 0.6) * 100) + '">' +
      '<div class="fila"><button type="button" class="mini" id="vRecolocar">Que el Editor coloque los maniquíes</button><button type="button" class="mini" id="vBorrar">Borrar viñeta</button></div></div>';
    h += '<div class="caja"><h4>Prompt de esta viñeta</h4><div class="fila"><button type="button" class="mini" data-idi="en" aria-pressed="' + en + '">Inglés</button><button type="button" class="mini" data-idi="es" aria-pressed="' + !en + '">Español</button><span class="chico gris">Proporción ' + E.proporcion(p.w, p.h) + '</span></div>' +
      '<div class="prompt" id="vPrompt">' + esc(E.promptPanel(p, pg(), S.proj, en)) + '</div>' +
      '<div class="fila"><button type="button" class="mini oro" id="vCopiar">Copiar prompt</button><button type="button" class="mini" id="vGuia">Descargar guía de la viñeta</button></div></div>';
    h += '<div class="caja"><h4>Ilustración</h4>' + (p.imagen ? '<img src="' + p.imagen + '" alt="Ilustración de la viñeta ' + idx + '" style="width:100%;border-radius:6px">' : '<p class="chico gris">Genera la imagen con el prompt donde prefieras y súbela aquí. Se recorta sola al tamaño de la viñeta.</p>') +
      '<div class="fila"><button type="button" class="mini" id="vSubir">' + (p.imagen ? 'Cambiar imagen' : 'Subir imagen') + '</button>' + (llave() ? '<button type="button" class="mini" id="vGenerar">Generar con Gemini</button>' : '') + (p.imagen ? '<button type="button" class="mini" id="vQuitar">Quitar imagen</button>' : '') + '</div></div>';
    c.innerHTML = h;
    function cambio(campo, recolocar) { return function () { foto(); p[campo] = this.value; if (recolocar) E.ponerManiquies(p, S.proj.personajes); dibujar(); $('#vPrompt').textContent = E.promptPanel(p, pg(), S.proj, S.proj.idioma === 'en'); guardarLuego(); }; }
    $('#vPlano').onchange = cambio('plano', true); $('#vFun').onchange = cambio('funcion'); $('#vEmo').onchange = cambio('emocion');
    $('#vVe').onfocus = foto; $('#vVe').oninput = function () { p.ve = this.value; $('#vPrompt').textContent = E.promptPanel(p, pg(), S.proj, S.proj.idioma === 'en'); guardarLuego(); };
    $('#vMicro').onfocus = foto; $('#vMicro').oninput = function () { p.micro = this.value; $('#vPrompt').textContent = E.promptPanel(p, pg(), S.proj, S.proj.idioma === 'en'); guardarLuego(); };
    $('#vHz').onpointerdown = foto; $('#vHz').oninput = function () { p.horizonte = this.value / 100; dibujar(); guardarLuego(); };
    Array.prototype.forEach.call(c.querySelectorAll('[data-idi]'), function (b) { b.onclick = function () { S.proj.idioma = b.dataset.idi; dibujarLado(); guardarLuego(); }; });
    enlazar(c, {
      '#vRecolocar': function () { foto(); E.ponerManiquies(p, S.proj.personajes); dibujar(); guardarLuego(); },
      '#vBorrar': borrarSeleccion,
      '#vCopiar': function () { copiar(E.promptPanel(p, pg(), S.proj, S.proj.idioma === 'en')); },
      '#vGuia': function () { svgAImagen(pg(), 1500, 'boceto', p).then(function (u) { descargar('guia viñeta ' + (S.pag + 1) + '-' + idx + '.png', u); }); },
      '#vSubir': function () { pedirImagen(function (d) { foto(); p.imagen = d; todo(); }); },
      '#vQuitar': function () { foto(); delete p.imagen; todo(); },
      '#vGenerar': function () { generarVineta(p, this); }
    });
  }

  function generarVineta(p, btn) {
    btn.disabled = true; btn.textContent = 'Generando…';
    var copia = JSON.parse(JSON.stringify(pg())); copia.globos = []; copia.paneles.forEach(function (q) { delete q.imagen; });
    svgAImagen(copia, 1500, 'boceto', p, 'image/jpeg').then(function (guia) {
      var partes = [{ text: E.promptPanel(p, pg(), S.proj, true) + '\nUse the attached sketch only as a layout guide: the gray mannequins mark position, size and direction; do not draw them.' }, parteImagen(guia)];
      (S.proj.personajes || []).forEach(function (c) {
        if (c.imagen && (p.maniquies || []).some(function (d) { return d.personaje === c.id; })) { partes.push({ text: 'Reference sheet for ' + c.nombre + ':' }); partes.push(parteImagen(c.imagen)); }
      });
      return gemini(C.modelos.imagen, partes, { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: E.proporcion(p.w, p.h) } });
    }).then(function (j) {
      var img = imagenDe(j); if (!img) throw new Error('Gemini no devolvió imagen. ' + textoDe(j));
      return reducir(img, 1600);
    }).then(function (img) { foto(); p.imagen = img; todo(); aviso('Viñeta ilustrada.'); })
      .catch(function (e) { aviso(e.message); btn.disabled = false; btn.textContent = 'Generar con Gemini'; });
  }

  function ladoPersonajes(c) {
    var h = '<div class="caja"><h4>Personajes</h4><p class="chico gris">El Editor los encontró en las viñetas. Su descripción entra en cada prompt donde aparecen; así el modelo los dibuja igual en todas las viñetas. Si subes su hoja modelo, se manda a Gemini como referencia.</p></div>';
    S.proj.personajes.forEach(function (pp, i) {
      h += '<div class="caja" data-i="' + i + '"><div class="fila"><span style="width:16px;height:16px;border-radius:50%;background:' + pp.color + '"></span><input type="text" class="pNom" value="' + esc(pp.nombre) + '" style="flex:1" aria-label="Nombre"></div>' +
        '<label class="etq">Cómo se ve (entra en los prompts)</label><textarea class="pDesc">' + esc(pp.descripcion) + '</textarea>' +
        '<div class="chips">' + ['#C98B2B', '#6E8FA8', '#9A6E9E', '#6F9A6A', '#B5654F', '#8C8C8C', '#5F7E8C', '#A08A5A'].map(function (col) { return '<button type="button" class="mini pCol" data-col="' + col + '" aria-label="Color" style="width:30px;background:' + col + '"></button>'; }).join('') + '</div>' +
        '<div class="fila"><button type="button" class="mini pCuerpo" aria-pressed="' + (pp.cuerpo === 'cuadrupedo') + '">Anda en cuatro patas</button><button type="button" class="mini pImg">' + (pp.imagen ? 'Cambiar hoja modelo' : 'Subir hoja modelo') + '</button><button type="button" class="mini pQuitar">Quitar</button></div>' +
        (pp.imagen ? '<img src="' + pp.imagen + '" alt="Hoja modelo de ' + esc(pp.nombre) + '" style="width:100%;border-radius:6px">' : '') + '</div>';
    });
    h += '<button type="button" class="mini" id="pNuevo">+ Personaje</button>';
    h += '<div class="caja"><h4>Estilo del cómic</h4><div class="chips">' + C.estilos.map(function (e) { return '<button type="button" class="mini" data-est="' + e.id + '" aria-pressed="' + (S.proj.estilo === e.id) + '">' + esc(e.nombre) + '</button>'; }).join('') + '</div>' +
      '<label class="etq">Prohibiciones para todos los prompts (lo que no se prohíbe, aparece)</label><textarea id="pProh" placeholder="Por ejemplo: no humans anywhere, no buildings, no ocean.">' + esc(S.proj.prohibiciones || '') + '</textarea>' +
      '<label class="etq">Título de la obra</label><input type="text" id="pTit" value="' + esc(S.proj.titulo) + '"><label class="etq">Autor o seudónimo</label><input type="text" id="pAut" value="' + esc(S.proj.autor || '') + '"></div>';
    c.innerHTML = h;
    Array.prototype.forEach.call(c.querySelectorAll('.caja[data-i]'), function (bx) {
      var pp = S.proj.personajes[+bx.dataset.i];
      bx.querySelector('.pNom').oninput = function () { var viejo = pp.nombre; pp.nombre = this.value; S.proj.paginas.forEach(function (g) { g.paneles.forEach(function (q) { (q.maniquies || []).forEach(function (d) { if (d.personaje === pp.id || (!d.personaje && d.etiqueta === viejo)) d.etiqueta = pp.nombre; }); }); }); dibujar(); guardarLuego(); };
      bx.querySelector('.pDesc').oninput = function () { pp.descripcion = this.value; guardarLuego(); };
      Array.prototype.forEach.call(bx.querySelectorAll('.pCol'), function (b) { b.onclick = function () { pp.color = b.dataset.col; S.proj.paginas.forEach(function (g) { g.paneles.forEach(function (q) { (q.maniquies || []).forEach(function (d) { if (d.personaje === pp.id) d.color = pp.color; }); }); }); todo(); }; });
      bx.querySelector('.pCuerpo').onclick = function () { pp.cuerpo = pp.cuerpo === 'cuadrupedo' ? 'humano' : 'cuadrupedo'; dibujarLado(); guardarLuego(); };
      bx.querySelector('.pImg').onclick = function () { pedirImagen(function (d) { pp.imagen = d; dibujarLado(); guardarLuego(); }); };
      bx.querySelector('.pQuitar').onclick = function () { foto(); S.proj.personajes.splice(+bx.dataset.i, 1); todo(); };
    });
    Array.prototype.forEach.call(c.querySelectorAll('[data-est]'), function (b) { b.onclick = function () { S.proj.estilo = b.dataset.est; dibujarLado(); guardarLuego(); }; });
    $('#pProh').oninput = function () { S.proj.prohibiciones = this.value; guardarLuego(); };
    $('#pTit').oninput = function () { S.proj.titulo = this.value; $('#tituloObra').textContent = '· ' + this.value; guardarLuego(); };
    $('#pAut').oninput = function () { S.proj.autor = this.value; guardarLuego(); };
    $('#pNuevo').onclick = function () { S.proj.personajes.push({ id: E.uid('p'), nombre: 'Nuevo personaje', descripcion: '', cuerpo: 'humano', color: '#5F7E8C' }); dibujarLado(); guardarLuego(); };
  }

  function ladoAuditoria(c) {
    var h = '<div class="caja"><p class="ojo">Compuertas de la fase 3</p><h4>Antes de seguir, alguien lo lee</h4><p class="chico gris">Un lector que no conoce la historia revisa el cómic. Puede ser la versión gratuita de Gemini o de ChatGPT: descargas el PDF, copias el prompt, pegas la respuesta aquí y decides si la compuerta pasa.</p></div>';
    Object.keys(E.AUDITORIAS).forEach(function (k) {
      var A = E.AUDITORIAS[k], a = S.proj.auditorias['comic-' + k] || {}, pr = A.prompt(S.proj);
      h += '<div class="caja" data-k="' + k + '"><h4>' + esc(A.nombre) + '</h4><p class="chico gris">Adjunta ' + esc(A.pide) + '.</p><div class="prompt">' + esc(pr) + '</div>' +
        '<div class="fila"><button type="button" class="mini oro aCopiar">Copiar prompt</button><button type="button" class="mini aPdf">Descargar PDF</button><a class="chico" href="' + C.enlaces.gemini + '" target="_blank" rel="noopener">Gemini</a><a class="chico" href="' + C.enlaces.chatgpt + '" target="_blank" rel="noopener">ChatGPT</a></div>' +
        (llave() ? '<button type="button" class="mini aAqui">Auditar aquí con Gemini (texto gratis)</button>' : '') +
        '<label class="etq">Lo que respondió</label><textarea class="aResp" style="min-height:110px">' + esc(a.respuesta || '') + '</textarea>' +
        '<label class="fila chico"><input type="checkbox" class="aOk"' + (a.aprobada ? ' checked' : '') + '> La compuerta está aprobada</label></div>';
    });
    c.innerHTML = h;
    Array.prototype.forEach.call(c.querySelectorAll('.caja[data-k]'), function (bx) {
      var k = bx.dataset.k, A = E.AUDITORIAS[k], clave = 'comic-' + k;
      function guardarA() { S.proj.auditorias[clave] = { respuesta: bx.querySelector('.aResp').value, aprobada: bx.querySelector('.aOk').checked }; if (k === 'lector') S.proj.auditorias.comic = S.proj.auditorias[clave]; dibujarFases(); guardarLuego(); }
      bx.querySelector('.aCopiar').onclick = function () { copiar(A.prompt(S.proj)); };
      bx.querySelector('.aPdf').onclick = function () { imprimir(k === 'lector' ? 'lector' : 'final'); };
      bx.querySelector('.aResp').oninput = guardarA; bx.querySelector('.aOk').onchange = guardarA;
      var aq = bx.querySelector('.aAqui');
      if (aq) aq.onclick = function () {
        aq.disabled = true; aq.textContent = 'Gemini está leyendo…';
        var modo = k === 'lector' ? 'boceto' : 'final';
        Promise.all(S.proj.paginas.map(function (p) { var q = JSON.parse(JSON.stringify(p)); if (modo === 'boceto') q.paneles.forEach(function (x) { delete x.imagen; }); return svgAImagen(q, 640, modo, null, 'image/jpeg'); }))
          .then(function (imgs) {
            var partes = [{ text: A.prompt(S.proj) }];
            imgs.forEach(function (u, i) { partes.push({ text: 'Página ' + (i + 1) + ':' }); partes.push(parteImagen(u)); });
            return gemini(C.modelos.texto, partes, {});
          }).then(function (j) { bx.querySelector('.aResp').value = textoDe(j); guardarA(); aq.disabled = false; aq.textContent = 'Auditar otra vez'; })
          .catch(function (e) { aviso(e.message); aq.disabled = false; aq.textContent = 'Auditar aquí con Gemini (texto gratis)'; });
      };
    });
  }

  function ladoConexion(c) {
    var hay = !!llave();
    c.innerHTML = '<div class="caja"><p class="ojo">Opcional</p><h4>Tu llave de la API de Gemini</h4>' +
      '<p class="chico">Sin llave, el módulo funciona completo: te da los prompts y tú los pegas en Gemini, ChatGPT o la herramienta que prefieras. Con llave, ilustra y audita aquí mismo.</p>' +
      (hay ? '<div class="nota">Hay una llave guardada ' + (llaveRecordada() ? 'en este equipo' : 'solo en esta sesión') + '. No se muestra nunca, ni siquiera a ti.</div><button type="button" class="mini" id="kOlvidar">Olvidar la llave</button>'
        : '<label class="etq" for="kCampo">Pega aquí tu llave</label><input type="password" id="kCampo" autocomplete="off" spellcheck="false" placeholder="XXXXXXXXXXXXXXXXXXXXXXXX">' +
          '<label class="fila chico"><input type="checkbox" id="kRecordar"> Recordarla en este equipo (no lo hagas en una computadora compartida)</label><button type="button" class="mini oro" id="kGuardar">Usar esta llave</button>') +
      '<div class="nota"><b>Lo que cuesta.</b><br>' + esc(C.costos.texto) + '<br>' + esc(C.costos.imagen) + '<br>' + esc(C.costos.comic16) + '<br>' + esc(C.costos.sinLlave) + '<br><span class="gris">Precios revisados el ' + esc(C.revisado) + '. <a href="' + C.enlaces.precios + '" target="_blank" rel="noopener">Ver precios actuales</a>.</span></div>' +
      '<details class="caja" open><summary>Cómo sacar tu llave</summary><ol class="chico" style="margin:6px 0 0;padding-left:20px;line-height:1.6">' +
      '<li>Entra a <a href="' + C.enlaces.llave + '" target="_blank" rel="noopener">Google AI Studio</a> con tu cuenta de Google.</li>' +
      '<li>Haz clic en «Create API key» (Crear clave de API) y elige o crea un proyecto.</li>' +
      '<li>Copia la llave y pégala arriba. Para el texto (Editor y auditorías) no necesitas pagar nada.</li>' +
      '<li>Para generar imágenes, Google pide activar la facturación de ese proyecto. Pon un tope de gasto antes de empezar.</li>' +
      '<li>No compartas tu llave ni la pegues en documentos o chats: quien la tenga puede gastar a tu nombre.</li></ol></details>' +
      '<p class="chico gris">Este sitio no tiene servidor. La llave se queda en tu navegador y solo viaja a Google cuando pides una imagen o una auditoría. Modelos: ' + esc(C.modelos.texto) + ' para texto y ' + esc(C.modelos.imagen) + ' para imagen.</p></div>';
    enlazar(c, {
      '#kGuardar': function () { var v = $('#kCampo').value.trim(); if (!v) return aviso('Pega primero la llave.'); ponerLlave(v, $('#kRecordar').checked); $('#kCampo').value = ''; aviso('Listo: la llave está guardada y oculta.'); dibujarLado(); },
      '#kOlvidar': function () { ponerLlave(''); aviso('La llave se borró de este navegador.'); dibujarLado(); }
    });
  }

  /* ---------- Lienzo: mover, escalar, escribir ---------- */
  function punto(e) {
    var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    var r = pt.matrixTransform(svg.getScreenCTM().inverse()); return { x: r.x, y: r.y };
  }
  function seleccionar(tipo, id) { S.sel = tipo ? { tipo: tipo, id: id } : {}; if (tipo) S.pestana = 'seleccion'; dibujar(); dibujarLado(); }
  var arr = null, ultimoClic = {};
  function conectarLienzo() {
    svg.onpointerdown = function (e) {
      if (S.vistaFinal) return;
      var el = e.target, h = el.getAttribute('data-h'), grupo = el.closest('[data-k]');
      var k = grupo && grupo.getAttribute('data-k'), id = grupo && grupo.getAttribute('data-id'), p0 = punto(e);
      if (h) { k = S.sel.tipo; id = S.sel.id; }
      if (!k || k === 'fondo') { seleccionar(null); return; }
      // Doble clic hecho a mano: el lienzo se redibuja entre un clic y otro.
      var ahora = Date.now();
      if (k === 'globo' && !h && ultimoClic.id === id && ahora - ultimoClic.t < 450) {
        ultimoClic = {}; var nodo = svg.querySelector('[data-k=globo][data-id="' + id + '"]');
        if (nodo) { e.preventDefault(); editarTexto(globoPorId(id), nodo); }
        return;
      }
      ultimoClic = { id: id, t: ahora };
      if (!h && !(S.sel.tipo === k && S.sel.id === id)) { S.sel = { tipo: k, id: id }; S.pestana = 'seleccion'; dibujar(); dibujarLado(); }
      foto();
      var obj = k === 'panel' ? panelPorId(id) : k === 'globo' ? globoPorId(id) : maniquiPorId(id);
      arr = { k: k, h: h, p0: p0, obj: obj, ini: JSON.parse(JSON.stringify(k === 'maniqui' ? obj.d : obj)), movio: false };
      if (k === 'panel') arr.globos = (pg().globos || []).filter(function (g) { return g.panel === id; }).map(function (g) { return { g: g, x: g.x, y: g.y, tx: g.tx, ty: g.ty }; });
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    svg.onpointermove = function (e) {
      if (!arr) return;
      var p = punto(e), dx = p.x - arr.p0.x, dy = p.y - arr.p0.y, o = arr.obj, i = arr.ini;
      if (Math.abs(dx) + Math.abs(dy) > 2) arr.movio = true;
      var snap = function (v) { return Math.round(v / 6) * 6; };
      if (arr.k === 'panel') {
        if (arr.h === 'esquina') { o.w = Math.max(80, Math.min(D.W - o.x, snap(i.w + dx))); o.h = Math.max(80, Math.min(D.H - o.y, snap(i.h + dy))); }
        else {
          o.x = Math.max(0, Math.min(D.W - o.w, snap(i.x + dx))); o.y = Math.max(0, Math.min(D.H - o.h, snap(i.y + dy)));
          var mx = o.x - i.x, my = o.y - i.y;
          arr.globos.forEach(function (b) { b.g.x = b.x + mx; b.g.y = b.y + my; if (b.tx != null) { b.g.tx = b.tx + mx; b.g.ty = b.ty + my; } });
        }
      } else if (arr.k === 'globo') {
        if (arr.h === 'tam') { o.w = Math.max(60, i.w + dx); o.h = Math.max(40, i.h + dy); }
        else if (arr.h === 'cola') { o.tx = i.tx + dx; o.ty = i.ty + dy; }
        else { o.x = i.x + dx; o.y = i.y + dy; if (i.tx != null) { o.tx = i.tx + dx; o.ty = i.ty + dy; } }
      } else if (arr.k === 'maniqui') {
        var d = o.d, pan = o.p;
        if (arr.h === 'escala') d.s = Math.max(0.05, i.s - dy / pan.h * 0.9 + dx / pan.h * 0.3);
        else { d.fx = i.fx + dx / pan.w; d.fy = i.fy + dy / pan.h; }
      }
      dibujar();
    };
    svg.onpointerup = function () {
      if (!arr) return;
      if (!arr.movio) S.atras.pop();
      else if (arr.k === 'globo' && !arr.h) { var g = arr.obj, pan = panelEn(g.tx != null ? g.tx : g.x + g.w / 2, g.tx != null ? g.ty : g.y + g.h / 2); if (pan) g.panel = pan.id; }
      arr = null; dibujarHojas(); if (S.pestana === 'seleccion') dibujarLado(); guardarLuego();
    };
  }
  function editarTexto(g, nodo) {
    var r = nodo.getBoundingClientRect(), ta = $('#editorTexto');
    ta.value = g.texto; ta.style.left = r.left + 'px'; ta.style.top = r.top + 'px'; ta.style.width = Math.max(160, r.width) + 'px'; ta.style.height = Math.max(70, r.height) + 'px';
    ta.style.display = 'block'; setTimeout(function () { ta.focus(); ta.select(); }, 30);
    var antes = JSON.stringify(S.proj), listo = false;
    function fin(guardar) {
      if (listo) return; listo = true; ta.style.display = 'none';
      if (guardar && ta.value !== g.texto) { S.atras.push(antes); g.texto = ta.value; dibujar(); dibujarLado(); dibujarHojas(); guardarLuego(); }
    }
    ta.onblur = function () { fin(true); };
    ta.onkeydown = function (e) { if (e.key === 'Escape') fin(false); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) fin(true); };
  }

  function borrarSeleccion() {
    var t = S.sel.tipo, id = S.sel.id; if (!t) return;
    foto();
    if (t === 'globo') pg().globos = pg().globos.filter(function (g) { return g.id !== id; });
    if (t === 'maniqui') { var m = maniquiPorId(id); if (m) m.p.maniquies = m.p.maniquies.filter(function (d) { return d.id !== id; }); }
    if (t === 'panel') { pg().paneles = pg().paneles.filter(function (p) { return p.id !== id; }); pg().globos = (pg().globos || []).filter(function (g) { return g.panel !== id; }); }
    S.sel = {}; todo();
  }

  /* ---------- Barra de herramientas ---------- */
  function barra() {
    $('#tTipoGlobo').innerHTML = Object.keys(D.TIPOS).map(function (k) { return '<option value="' + k + '">' + esc(D.TIPOS[k].nombre) + '</option>'; }).join('');
    $('#tVineta').onclick = function () {
      foto();
      var p = { id: E.uid('v'), plano: 'Plano general', funcion: '', emocion: '', intensidad: 3, ve: '', micro: '', verso: '', maniquies: [], horizonte: 0.62, x: 300, y: 560, w: 400, h: 300 };
      p.maniquies = [{ id: E.uid('m'), pose: 'pie', fx: 0.5, fy: 0.92, s: 0.55, color: '#8C8C8C', etiqueta: '' }];
      pg().paneles.push(p); seleccionar('panel', p.id); todo();
    };
    $('#tGlobo').onclick = function () {
      foto();
      var tipo = $('#tTipoGlobo').value, p = panelActual() || pg().paneles[0];
      var x = p ? p.x + 20 : 380, y = p ? p.y + 20 : 600;
      var g = { id: E.uid('g'), tipo: tipo, texto: tipo === 'sfx' ? '¡ZAS!' : 'Doble clic para escribir', x: Math.round(x), y: Math.round(y), w: tipo === 'sfx' ? 260 : 300, h: tipo === 'sfx' ? 120 : 120, tx: null, ty: null, panel: p ? p.id : null };
      if (D.TIPOS[tipo].cola) { g.tx = g.x + g.w * 0.4; g.ty = g.y + g.h + 70; }
      pg().globos = pg().globos || []; pg().globos.push(g); seleccionar('globo', g.id); todo();
    };
    $('#tManiqui').onclick = function () {
      var p = panelActual() || pg().paneles[0]; if (!p) return aviso('Primero agrega una viñeta.');
      foto(); var d = { id: E.uid('m'), pose: 'pie', fx: 0.5, fy: 0.92, s: 0.5, color: '#8C8C8C', etiqueta: '' };
      p.maniquies = p.maniquies || []; p.maniquies.push(d); seleccionar('maniqui', d.id); todo();
    };
    $('#tDeshacer').onclick = deshacer; $('#tRehacer').onclick = rehacer; $('#tBorrar').onclick = borrarSeleccion;
    $('#tVista').onclick = function () { S.vistaFinal = !S.vistaFinal; this.setAttribute('aria-pressed', S.vistaFinal); this.textContent = S.vistaFinal ? 'Ver boceto' : 'Ver final'; S.sel = {}; dibujar(); };
    document.addEventListener('keydown', function (e) {
      if (!S.proj || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || $('#dialogo').open) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel.tipo) { e.preventDefault(); borrarSeleccion(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? rehacer() : deshacer(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); rehacer(); }
      if (/Arrow/.test(e.key) && S.sel.tipo && S.sel.tipo !== 'maniqui') {
        e.preventDefault(); var paso = e.shiftKey ? 24 : 6, o = S.sel.tipo === 'panel' ? panelPorId(S.sel.id) : globoPorId(S.sel.id); if (!o) return;
        foto(); var dx = e.key === 'ArrowLeft' ? -paso : e.key === 'ArrowRight' ? paso : 0, dy = e.key === 'ArrowUp' ? -paso : e.key === 'ArrowDown' ? paso : 0;
        o.x += dx; o.y += dy; if (o.tx != null) { o.tx += dx; o.ty += dy; } dibujar(); guardarLuego();
      }
    });
  }

  /* ---------- PDF (impresión del navegador: «Guardar como PDF») ---------- */
  function imprimir(modo) {
    var P = S.proj, en = P.idioma === 'en', h = '';
    if (modo === 'final') {
      P.paginas.forEach(function (p, i) {
        var s = D.pagina(p, { modo: 'final', etiquetas: false, guias: false, prefijo: 'f' + i });
        if (p.imagenPagina) s = s.replace('data-k="fondo"/>', 'data-k="fondo"/><image href="' + p.imagenPagina + '" x="0" y="0" width="1000" height="1500" preserveAspectRatio="xMidYMid slice"/>').replace(/<g data-k="panel"/g, '<g style="display:none" data-k="panel"');
        h += '<div class="hojaImp final">' + s + '</div>';
      });
    } else {
      h += '<div class="hojaImp portadilla"><p style="font:9pt Inter,Arial;letter-spacing:.16em;color:#8B6914">CINEIA STUDIO · CÓMIC · ' + (modo === 'lector' ? 'BOCETO PARA PRUEBA DE LECTURA' : 'BOCETO CON PROMPTS') + '</p><h1 style="font:400 34pt Cambria,Caladea,Georgia,serif;color:#1F3A5F;margin:8pt 0">' + esc(P.titulo) + '</h1><p style="font:12pt Cambria,Caladea,Georgia,serif">' + esc(P.autor || '') + '</p><p style="font:10pt Inter,Arial;color:#5E5A52">' + P.paginas.length + ' páginas · ' + new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) + '</p>' +
        (modo === 'lector' ? '' : '<h2 style="margin-top:24pt">Personajes</h2>' + P.personajes.map(function (c) { return '<p style="font:10pt Inter,Arial;margin:0 0 4pt"><b>' + esc(c.nombre) + '.</b> ' + esc(c.descripcion || 'Sin descripción.') + '</p>'; }).join('') +
          '<p style="font:9pt Inter,Arial;color:#5E5A52;margin-top:12pt">Cuando una viñeta muestra a un personaje, su descripción se agrega al prompt. Los botones de copiar del módulo la incluyen.</p>') + '</div>';
      P.paginas.forEach(function (p, i) {
        var s = D.pagina(p, { modo: 'boceto', etiquetas: true, prefijo: 'b' + i });
        if (modo === 'lector') { h += '<div class="hojaImp final">' + s + '</div>'; return; }
        var com = E.comunes(P, en);
        h += '<div class="hojaImp boceto"><div><div class="dib">' + s + '</div><div class="razones"><h2>Lo que decidió el Editor</h2>' + (p.razones || []).map(function (r) { return '<p style="margin:0 0 3pt"><b>' + esc((E.REGLAS[r.r] || {}).t || '') + '.</b> ' + esc(r.t) + '</p>'; }).join('') +
          '</div></div><div class="txt"><h2>Página ' + (i + 1) + '</h2><p class="comun">Cada prompt de viñeta empieza con «' + esc(com.inicio) + '» y termina con «' + esc(com.fin) + '». Los botones de copiar del módulo ya los incluyen.</p>';
        p.paneles.forEach(function (q, j) { h += '<b>Viñeta ' + (j + 1) + '</b> · ' + esc(q.plano || '') + (q.vineta ? ' · n.º ' + q.vineta : '') + '<pre>' + esc(E.promptPanel(q, p, P, en, true)) + '</pre>'; });
        h += '<p class="comun" style="margin-top:8pt">Para ilustrar la hoja completa de una vez, copia su prompt en la pestaña Editor del módulo y adjunta el boceto de esta página.</p></div></div>';
      });
    }
    $('#impresion').innerHTML = h;
    aviso('En la ventana de impresión elige «Guardar como PDF».');
    setTimeout(function () { window.print(); }, 300);
  }

  /* ---------- Arranque ---------- */
  function arrancar() {
    barra();
    $('#btnEjemplo').onclick = cargarEjemplo;
    $('#btnTraer').onclick = $('#btnAbrir').onclick = function () { $('#archivoProyecto').click(); };
    $('#archivoProyecto').onchange = function () { var f = this.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { importar(fr.result); }; fr.readAsText(f); this.value = ''; };
    $('#btnBlanco').onclick = function () { var p = proyectoNuevo('Mi cómic'); p.paginas = [paginaBlanca()]; abrirProyecto(p); };
    $('#btnGuardar').onclick = function () {
      var blob = new Blob([JSON.stringify(S.proj)], { type: 'application/json' });
      descargar((S.proj.titulo || 'comic') + ' - proyecto de comic.json', URL.createObjectURL(blob));
    };
    $('#btnPdfBoceto').onclick = function () { imprimir('boceto'); };
    $('#btnPdfFinal').onclick = function () { imprimir('final'); };
    dibujarFases();
    document.fonts && document.fonts.load('700 20px "CIA Letra"');
    bdGet().then(function (p) {
      if (!p || !p.paginas || !p.paginas.length) return;
      var box = $('#continuar'); box.style.display = 'block';
      box.innerHTML = 'Tienes un cómic guardado en este equipo: <b>' + esc(p.titulo) + '</b>, ' + p.paginas.length + ' páginas. <button type="button" class="mini oro" id="btnSeguir" style="margin-left:8px">Seguir donde lo dejé</button>';
      $('#btnSeguir').onclick = function () { abrirProyecto(p); };
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
