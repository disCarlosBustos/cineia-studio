/* nivel2.js · nivel 2: llave del usuario (solo en su navegador), una generación de imagen y el panel de miniaturas */
(function () {
  'use strict';
  var ES = CIA.estado, C = (window.CineIAComicConfig && CineIAComicConfig.modelos) || { imagen: 'gemini-3.1-flash-image', endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/' };
  var K_G = 'cineia_llave_gemini', K_O = 'cineia_llave_openai';
  function leer(k) { try { return sessionStorage.getItem(k) || localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function recordada(k) { try { return !!localStorage.getItem(k); } catch (e) { return false; } }
  function poner(k, v, recordar) { try { sessionStorage.removeItem(k); localStorage.removeItem(k); if (v) (recordar ? localStorage : sessionStorage).setItem(k, v); } catch (e) {} }
  function proveedor() { if (leer(K_G)) return 'gemini'; if (leer(K_O)) return 'openai'; return ''; }
  function activo() { return !!proveedor(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function detectar(v) { v = v.trim(); if (/^AIza/.test(v)) return 'gemini'; if (/^sk-/.test(v)) return 'openai'; return ''; }

  /* ---------- validar la llave sin gastar ---------- */
  function validar(prov, llave) {
    if (prov === 'gemini') return fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': llave } }).then(function (r) { return r.ok ? { ok: true } : r.json().catch(function () { return {}; }).then(function (j) { return { ok: false, msg: (j.error && j.error.message) || 'Google no aceptó la llave (' + r.status + ').' }; }); });
    return fetch('https://api.openai.com/v1/models', { headers: { Authorization: 'Bearer ' + llave } }).then(function (r) { return r.ok ? { ok: true } : r.json().catch(function () { return {}; }).then(function (j) { return { ok: false, msg: (j.error && j.error.message) || 'OpenAI no aceptó la llave (' + r.status + ').' }; }); });
  }

  /* ---------- una generación de imagen ---------- */
  function pedirImagen(prompt) {
    var prov = proveedor();
    if (prov === 'gemini') {
      return fetch(C.endpoint + C.imagen + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': leer(K_G) },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '16:9' } } }) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(mensajeError(r.status, j)); return j; }); })
        .then(function (j) { var ps = (((j.candidates || [])[0] || {}).content || {}).parts || [], d = null; ps.forEach(function (p) { var i = p.inlineData || p.inline_data; if (i && i.data) d = 'data:' + (i.mimeType || i.mime_type || 'image/png') + ';base64,' + i.data; }); if (!d) throw new Error('Gemini no devolvió una imagen. Prueba con otra descripción.'); return d; });
    }
    return fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + leer(K_O) },
      body: JSON.stringify({ model: 'gpt-image-1', prompt: prompt, size: '1536x1024', n: 1 }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(mensajeError(r.status, j)); return j; }); })
      .then(function (j) { var d = j.data && j.data[0]; if (d && d.b64_json) return 'data:image/png;base64,' + d.b64_json; if (d && d.url) return d.url; throw new Error('OpenAI no devolvió una imagen.'); });
  }
  function mensajeError(st, j) {
    var m = (j && j.error && j.error.message) || ''; var p = proveedor();
    if (st === 401 || st === 403) return 'La llave no tiene permiso para generar imágenes. ' + m;
    if (st === 429) return 'Llegaste al límite de solicitudes. Espera un minuto y vuelve a intentar.';
    if (p === 'gemini' && (st === 400 || st === 404) && /billing|quota|not found|not supported/i.test(m)) return 'Gemini no da imágenes en la capa gratuita: activa la facturación en Google AI Studio, o usa una llave de OpenAI. ' + m;
    return 'No se pudo generar (' + st + '). ' + m;
  }
  var enCurso = false;
  function generar(prompt, etiqueta, boton) {
    if (!activo()) { msg('Para generar imágenes necesitas una llave: ve a «Niveles y llave».'); return Promise.resolve(); }
    if (enCurso) { msg('Ya hay una imagen en camino; espera a que termine.'); return Promise.resolve(); }
    enCurso = true; var texto0 = boton && boton.textContent; if (boton) { boton.disabled = true; boton.textContent = 'Generando'; }
    msg('Generando «' + etiqueta + '»…');
    return pedirImagen(prompt).then(function (url) {
      var id = 'img' + Date.now(), S = ES.get(); S.imagenes.push({ id: id, etiqueta: etiqueta, prompt: prompt.slice(0, 1200), t: new Date().toISOString(), proveedor: proveedor() });
      return ES.ponerImg(id, url).then(function () { ES.reg('imagen', 'genera', etiqueta); ES.guardar(); pintarPanel(); msg('Lista: «' + etiqueta + '». Aparece en el panel de la derecha.'); });
    }).catch(function (e) { msg(e.message || 'No se pudo generar la imagen.'); })
      .then(function () { enCurso = false; if (boton) { boton.disabled = false; boton.textContent = texto0; } });
  }
  function msg(t) { var m = document.getElementById('avisoPanel'); if (m) m.textContent = t; }

  /* ---------- panel de miniaturas ---------- */
  function pintarPanel() {
    var P = document.getElementById('miniaturas'), S = ES.get(); if (!P) return;
    var hay = activo() || S.imagenes.length; document.body.classList.toggle('con-panel', !!hay); P.hidden = !hay; if (!hay) return;
    var h = '<p class="ojo">Imágenes</p><p class="chico gris" id="avisoPanel" role="status"></p><div class="miniaturas">';
    S.imagenes.slice().reverse().forEach(function (im) { h += '<button type="button" class="mini-img" data-id="' + im.id + '" title="' + esc(im.etiqueta) + '"><img alt="' + esc(im.etiqueta) + '"><span>' + esc(im.etiqueta) + '</span></button>'; });
    if (!S.imagenes.length) h += '<p class="chico gris">Aquí aparecen las láminas que generes. Haz clic en una para verla en pantalla completa.</p>';
    P.innerHTML = h + '</div>';
    [].forEach.call(P.querySelectorAll('.mini-img'), function (b) {
      var id = b.getAttribute('data-id'); ES.darImg(id).then(function (u) { if (u) b.querySelector('img').src = u; });
      b.onclick = function () { ES.darImg(id).then(function (u) { if (u) completa(u, b.title, id); }); };
    });
  }
  function completa(url, titulo, id) {
    var o = document.getElementById('pantalla'); o.innerHTML = '<div class="cabeza"><span class="serif">' + esc(titulo) + '</span><a class="mini boton-a" download="' + esc(titulo.replace(/\W+/g, '-')) + '.png" href="' + url + '">Descargar</a><button type="button" class="mini" id="cerrarPant">Cerrar</button></div><img alt="' + esc(titulo) + '" src="' + url + '">';
    o.hidden = false; document.getElementById('cerrarPant').focus();
    function cerrar() { o.hidden = true; o.innerHTML = ''; document.removeEventListener('keydown', tecla); }
    function tecla(e) { if (e.key === 'Escape') cerrar(); }
    document.addEventListener('keydown', tecla); document.getElementById('cerrarPant').onclick = cerrar; o.onclick = function (e) { if (e.target === o) cerrar(); };
  }

  /* ---------- vista «Niveles y llave» ---------- */
  function pintarVista() {
    var R = document.getElementById('v-niveles'), prov = proveedor();
    R.innerHTML = '<div class="pagina-ajustes"><p class="ojo">Niveles y llave</p><h2 class="serif">Tu nivel hoy: ' + (prov ? 'Nivel 2, con tu llave de ' + (prov === 'gemini' ? 'Gemini' : 'OpenAI') : 'Nivel 1, gratuito') + '</h2>' +
      '<div class="caja"><h4>Nivel 1 · gratuito</h4><p>Hablas con la guía, ella te interroga y propone encuadre, plano, duración, luz, escenario y prompts. Funciona en tu navegador, sin servidor y sin llave. Ya está activo.</p></div>' +
      '<div class="caja"><h4>Nivel 2 · con tu llave</h4><p>Con tu llave de Gemini o de OpenAI la app genera imágenes: la hoja modelo del personaje y la lámina de cada plano. Se ven en miniatura a la derecha y en pantalla completa al hacer clic.</p>' +
      '<p class="chico gris">La llave se guarda solo en este navegador, no se muestra de vuelta y solo viaja a Google o a OpenAI. Gemini cobra las imágenes por uso (pide facturación); OpenAI también cobra por imagen.</p>' +
      '<label class="chico" for="llave">Llave de Gemini (empieza con AIza) o de OpenAI (empieza con sk-)</label><input type="password" id="llave" autocomplete="off" placeholder="' + (prov ? 'Ya hay una llave guardada' : 'Pega tu llave aquí') + '">' +
      '<label class="chico"><input type="checkbox" id="recordar"' + (recordada(K_G) || recordada(K_O) ? ' checked' : '') + '> Recordarla en este equipo</label>' +
      '<div class="fila"><button type="button" class="oro" id="llGuardar">Probar y guardar</button>' + (prov ? '<button type="button" id="llQuitar">Quitar la llave</button>' : '') + '</div><p class="chico" id="llEstado" role="status"></p>' +
      '<p class="chico"><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Conseguir una llave de Gemini</a> · <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">Conseguir una llave de OpenAI</a></p></div></div>';
    document.getElementById('llGuardar').onclick = function () {
      var v = document.getElementById('llave').value.trim(), est = document.getElementById('llEstado'), rec = document.getElementById('recordar').checked;
      if (!v) { est.textContent = 'Pega primero tu llave.'; return; }
      var p = detectar(v); if (!p) { est.textContent = 'No reconozco ese formato. Una llave de Gemini empieza con AIza y una de OpenAI con sk-.'; return; }
      est.textContent = 'Probando la llave…';
      validar(p, v).then(function (r) {
        if (!r.ok) { est.textContent = 'La llave no sirvió: ' + r.msg; return; }
        poner(K_G, '', false); poner(K_O, '', false); poner(p === 'gemini' ? K_G : K_O, v, rec);
        ES.reg('nivel2', 'guarda llave', p); est.textContent = 'La llave funciona y quedó guardada. Ya estás en el nivel 2.'; avisarCambio(); pintarVista();
      }).catch(function () { est.textContent = 'No pude conectarme para probar la llave. Revisa tu conexión.'; });
    };
    var q = document.getElementById('llQuitar'); if (q) q.onclick = function () { poner(K_G, '', false); poner(K_O, '', false); ES.reg('nivel2', 'quita llave', ''); avisarCambio(); pintarVista(); };
  }
  function avisarCambio() { var b = document.getElementById('nivelInsignia'); if (b) b.textContent = activo() ? 'Nivel 2 · ' + (proveedor() === 'gemini' ? 'Gemini' : 'OpenAI') : 'Nivel 1 · gratuito'; pintarPanel(); if (CIA.ent) CIA.ent.render(); }
  window.addEventListener('DOMContentLoaded', function () { pintarVista(); avisarCambio(); });
  window.CIA = window.CIA || {};
  CIA.nivel2 = { activo: activo, proveedor: proveedor, generar: generar, pintarPanel: pintarPanel, pintarVista: pintarVista };
})();
