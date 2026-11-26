/* editor.js · Módulo de cómic de CineIA Studio
 * «El Editor»: arma el primer boceto del cómic con las viñetas que vienen de las fases anteriores.
 * No inventa la historia: decide la forma. Cada decisión lleva su razón, tomada de los principios
 * de diagramación de CineIA Studio, y el autor la cambia con un clic.
 */
(function () {
  var D = window.CineIADibujo, W = D.W, H = D.H;
  var MARGEN = 48, MEDIANIL = 18;
  var uid = function (p) { return p + Math.random().toString(36).slice(2, 8); };

  /* ---------- Los principios que usa el Editor ---------- */
  var REGLAS = {
    unidad:    { n: 1, t: 'Una página, una unidad de sentido', d: 'Se cambia de página cuando cambia el bloque de la canción o el acto: la vuelta de hoja es una pausa que el lector siente.' },
    establece: { n: 2, t: 'Lo que establece el lugar va grande y arriba', d: 'El gran plano general ocupa todo el ancho: hay que encontrar al personaje dentro del mundo, y eso pide espacio.' },
    revela:    { n: 3, t: 'La revelación espera la vuelta de hoja', d: 'Lo que se revela abre página. Si cae en página par (izquierda), el lector no la ve de reojo antes de tiempo.' },
    impacto:   { n: 4, t: 'El impacto domina la página', d: 'La viñeta de mayor intensidad toma la mayor parte de la hoja; las demás se acomodan alrededor.' },
    acento:    { n: 5, t: 'El acento es el rostro que llena el cuadro', d: 'En cada página, la reacción más intensa se da en primer plano y con altura: en una obra sin diálogo, el primer plano es el diálogo.' },
    reaccion:  { n: 6, t: 'La reacción va pequeña y junto a su causa', d: 'Reaccionar no necesita aire: va en una viñeta estrecha, pegada a lo que la provoca.' },
    transito:  { n: 7, t: 'Lo que transita se estrecha', d: 'Las viñetas de paso son franjas: el ojo las cruza rápido, como un corte de pulso.' },
    contempla: { n: 8, t: 'Contemplar pide aire', d: 'Pocas viñetas y grandes: la quietud solo se lee si hay espacio alrededor.' },
    tiempo:    { n: 9, t: 'En el cómic el tiempo es espacio', d: 'Lo que dura más en la canción ocupa más papel. La duración de cada verso se vuelve tamaño.' },
    decide:    { n: 10, t: 'La decisión empuja a dar vuelta', d: 'Una decisión al final de una página impar (derecha) obliga al lector a voltear para saber qué pasa.' },
    oblicua:   { n: 11, t: 'Las oblicuas encierran', d: 'Cuando la escena pierde el control, la página se desordena: viñetas escalonadas en vez de filas parejas.' },
    pliego:    { n: 12, t: 'Las páginas van de cuatro en cuatro', d: 'Un cuadernillo engrapado se imprime en pliegos de cuatro páginas. Si sobran, se agregan páginas o se ajusta el ritmo.' }
  };

  /* ---------- Peso de cada viñeta ---------- */
  var ANCHO = { 'Gran plano general': 3, 'Plano general': 2, 'Plano americano': 1.5, 'Plano medio': 1.5, 'Plano medio corto': 1, 'Primer plano': 1, 'Primerísimo / detalle': 1 };
  var ALTO = { 'Gran plano general': 1.25, 'Plano general': 1.1, 'Plano americano': 1, 'Plano medio': 1, 'Plano medio corto': 0.95, 'Primer plano': 1, 'Primerísimo / detalle': 0.8 };

  function medidas(p) {
    var a = ANCHO[p.plano] || 1.5, h = ALTO[p.plano] || 1, razon = [];
    if (p.funcion === 'Establecer' && /general/i.test(p.plano)) { a = 3; razon.push('establece'); }
    if (p.funcion === 'Transitar') { if (a >= 2) a = 3; h *= 0.72; razon.push('transito'); }
    if (p.funcion === 'Contemplar') { a = Math.min(3, a + 0.5); h *= 1.1; razon.push('contempla'); }
    if (p.funcion === 'Reaccionar') { a = Math.min(a, 1); razon.push('reaccion'); }
    if (p.funcion === 'Impactar') { a = 3; h *= (p.intensidad >= 5 ? 1.35 : 1.2); razon.push('impacto'); }
    if (p.acento) { a = Math.max(a, 1.5); h *= 1.3; razon.push('acento'); }
    if (p.dura) { var k = Math.max(0.85, Math.min(1.25, 0.82 + p.dura / 20)); h *= k; if (k > 1.05) razon.push('tiempo'); }
    return { a: a, h: h, area: a * h, razon: razon };
  }

  /* ---------- Paginación ---------- */
  function paginar(vinetas) {
    var paginas = [], actual = null, CAP = 12.5;
    function nueva(motivo) { actual = { id: uid('pg'), paneles: [], razones: motivo ? [motivo] : [], area: 0 }; paginas.push(actual); }
    vinetas.forEach(function (v, i) {
      var p = panelDeVineta(v), prev = vinetas[i - 1];
      var m = medidas(p);
      if (!actual) nueva({ r: 'unidad', t: 'Empieza «' + (v.bloque || v.acto || 'la obra') + '».' });
      else if (prev && v.acto && prev.acto && v.acto !== prev.acto) nueva({ r: 'unidad', t: 'Cambia el acto: empieza «' + v.acto + '».' });
      else if (v.funcion === 'Revelar' && (v.intensidad >= 5 || actual.area >= CAP * 0.5) && actual.paneles.length >= 2 && (!prev || prev.funcion !== 'Revelar')) nueva({ r: 'revela', t: 'La viñeta ' + v.n + ' revela algo: abre página.' });
      else if (prev && v.bloque !== prev.bloque && actual.area >= CAP * 0.6) nueva({ r: 'unidad', t: 'Empieza «' + v.bloque + '».' });
      else if (actual.area + m.area > CAP || actual.paneles.length >= 7) nueva(null);
      else if (p.funcion === 'Impactar' && p.intensidad >= 5 && actual.paneles.filter(function (q) { return q.funcion === 'Impactar' && q.intensidad >= 5; }).length >= 2) nueva(null);
      actual.paneles.push(p); actual.area += m.area;
    });
    paginas.forEach(function (pg) { delete pg.area; });
    return paginas;
  }

  function panelDeVineta(v) {
    return { id: uid('v'), vineta: v.n, plano: v.plano || 'Plano medio', funcion: v.funcion || '', emocion: v.emocion || '',
      intensidad: v.intensidad || 3, dura: v.dura || 0, ve: v.ve || '', micro: v.micro || '', verso: v.verso || '',
      bloque: v.bloque || '', acto: v.acto || '', maniquies: [], horizonte: horizonte(v.plano) };
  }
  function horizonte(pl) { return ({ 'Gran plano general': 0.55, 'Plano general': 0.66, 'Primer plano': 0.4, 'Primerísimo / detalle': 0.4 })[pl] || 0.5; }

  /* ---------- El acento de cada página ---------- */
  function marcarAcento(pg) {
    var cand = pg.paneles.filter(function (p) { return /Primer|medio corto|detalle/i.test(p.plano) && /Reaccionar|Decidir|Revelar|Contemplar/.test(p.funcion); });
    if (!cand.length) return;
    cand.sort(function (a, b) { return b.intensidad - a.intensidad; });
    cand[0].acento = true;
    pg.razones.push({ r: 'acento', t: 'El acento de la página es la viñeta ' + cand[0].vineta + ' (' + cand[0].emocion.toLowerCase() + '): va en primer plano y con altura.' });
  }

  /* ---------- Diagramación ---------- */
  var VARIANTES = {
    filas: { nombre: 'Filas', razon: 'Orden de lectura limpio: cada fila es un momento.' },
    dominante: { nombre: 'Viñeta dominante', razon: 'La viñeta más fuerte toma la parte alta de la hoja.' },
    splash: { nombre: 'Página completa', razon: 'Una sola imagen a toda la hoja, con las demás como recuadros encima.' },
    diagonal: { nombre: 'Escalonada', razon: 'Viñetas desiguales y descuadradas: la escena pierde el control.' },
    columnas: { nombre: 'Columnas', razon: 'Viñetas altas lado a lado: caída, espera o algo que se alarga hacia abajo.' },
    rejilla: { nombre: 'Rejilla pareja', razon: 'Todas iguales: el tiempo avanza parejo, como un reloj.' }
  };

  function elegirVariante(pg) {
    var ps = pg.paneles, n = ps.length;
    var fuerte = ps.some(function (p) { return p.funcion === 'Impactar' && p.intensidad >= 5; });
    var tension = ps.filter(function (p) { return /Miedo|Ira|Sorpresa/.test(p.emocion) && p.intensidad >= 4; }).length;
    if (n === 1) return { v: 'splash', r: 'impacto', t: 'Una sola viñeta: va a página completa.' };
    if (fuerte && n === 2 && ps.some(function (p) { return /detalle/.test(p.plano); })) return { v: 'splash', r: 'impacto', t: 'El impacto se queda con la hoja entera; el detalle va encima.' };
    if (fuerte) return { v: 'dominante', r: 'impacto', t: 'El impacto toma la parte alta de la página.' };
    if (tension >= 3 && n >= 4) return { v: 'diagonal', r: 'oblicua', t: 'Hay miedo o ira en casi toda la página: se escalona.' };
    if (ps.every(function (p) { return p.funcion === 'Contemplar'; })) return { v: 'filas', r: 'contempla', t: 'Página contemplativa: pocas filas, anchas.' };
    return { v: 'filas', r: 'unidad', t: 'Filas en orden de lectura.' };
  }

  function caja(x, y, w, h) { return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; }

  function filas(ps, x0, y0, w0, h0) {
    var rows = [], r = null;
    ps.forEach(function (p) {
      var m = medidas(p), a = Math.min(3, m.a);
      if (!r || r.u + a > 3.01) { r = { ps: [], u: 0, h: 0 }; rows.push(r); }
      r.ps.push({ p: p, a: a }); r.u += a; r.h = Math.max(r.h, m.h);
    });
    var totalH = rows.reduce(function (s, r) { return s + r.h; }, 0), dispo = h0 - MEDIANIL * (rows.length - 1), y = y0;
    rows.forEach(function (r) {
      var rh = dispo * r.h / totalH, dispoW = w0 - MEDIANIL * (r.ps.length - 1), x = x0;
      r.ps.forEach(function (it) {
        var w = dispoW * it.a / r.u;
        Object.assign(it.p, caja(x, y, w, rh)); x += w + MEDIANIL;
      });
      y += rh + MEDIANIL;
    });
  }

  function diagramar(pg, variante) {
    var ps = pg.paneles, n = ps.length, x0 = MARGEN, y0 = MARGEN, w0 = W - 2 * MARGEN, h0 = H - 2 * MARGEN;
    pg.variante = variante;
    if (!n) return;
    if (variante === 'filas') return filas(ps, x0, y0, w0, h0);
    if (variante === 'rejilla') {
      var cols = n <= 2 ? 1 : n <= 6 ? 2 : 3, filasN = Math.ceil(n / cols);
      var cw = (w0 - MEDIANIL * (cols - 1)) / cols, ch = (h0 - MEDIANIL * (filasN - 1)) / filasN;
      ps.forEach(function (p, i) { Object.assign(p, caja(x0 + (i % cols) * (cw + MEDIANIL), y0 + Math.floor(i / cols) * (ch + MEDIANIL), cw, ch)); });
      return;
    }
    if (variante === 'columnas') {
      var arriba = n > 4 ? ps.slice(0, n - 3) : [], abajo = n > 4 ? ps.slice(n - 3) : ps;
      var hArr = arriba.length ? h0 * 0.38 : 0;
      if (arriba.length) filas(arriba, x0, y0, w0, hArr);
      var yc = y0 + (arriba.length ? hArr + MEDIANIL : 0), wc = (w0 - MEDIANIL * (abajo.length - 1)) / abajo.length;
      abajo.forEach(function (p, i) { Object.assign(p, caja(x0 + i * (wc + MEDIANIL), yc, wc, y0 + h0 - yc)); });
      return;
    }
    var idx = 0, mx = -1;
    ps.forEach(function (p, i) { var m = medidas(p).area + (p.funcion === 'Impactar' ? 3 : 0) + (p.acento ? 1 : 0); if (m > mx) { mx = m; idx = i; } });
    if (variante === 'dominante') {
      var antes = ps.slice(0, idx), dom = ps[idx], despues = ps.slice(idx + 1), y = y0;
      var hA = antes.length ? h0 * 0.2 : 0, hD = despues.length ? h0 * (antes.length ? 0.5 : 0.62) : h0 - hA - (antes.length ? MEDIANIL : 0);
      if (antes.length) { filas(antes, x0, y, w0, hA); y += hA + MEDIANIL; }
      Object.assign(dom, caja(x0, y, w0, hD)); y += hD + MEDIANIL;
      if (despues.length) filas(despues, x0, y, w0, y0 + h0 - y);
      return;
    }
    if (variante === 'splash') {
      var gran = ps[idx], otros = ps.filter(function (p, i) { return i !== idx; });
      Object.assign(gran, caja(0, 0, W, H));
      var k = otros.length, iw = k ? Math.min(300, (w0 - MEDIANIL * (k - 1)) / k) : 0, ih = iw * 0.8;
      otros.forEach(function (p, i) { Object.assign(p, caja(x0 + i * (iw + MEDIANIL), H - MARGEN - ih, iw, ih)); });
      return;
    }
    if (variante === 'diagonal') {
      var parejas = [], i2 = 0;
      while (i2 < n) { var tomar = (n - i2 === 3) ? 1 : Math.min(2, n - i2); parejas.push(ps.slice(i2, i2 + tomar)); i2 += tomar; }
      var rh = (h0 - MEDIANIL * (parejas.length - 1)) / parejas.length, yy = y0;
      parejas.forEach(function (fila, j) {
        if (fila.length === 1) { Object.assign(fila[0], caja(x0 + (j % 2 ? 60 : 0), yy, w0 - 60, rh)); }
        else {
          var k1 = j % 2 ? 0.36 : 0.64, w1 = (w0 - MEDIANIL) * k1;
          Object.assign(fila[0], caja(x0, yy + (j % 2 ? 22 : 0), w1, rh - 22));
          Object.assign(fila[1], caja(x0 + w1 + MEDIANIL, yy + (j % 2 ? 0 : 22), w0 - w1 - MEDIANIL, rh - 22));
        }
        yy += rh + MEDIANIL;
      });
    }
  }

  /* ---------- Personajes, maniquíes y globos ---------- */
  var COMUNES = 'La El Las Los Una Un Unos Unas Gran Nada Todos Todas Se Nadie Ninguna Ninguno En Cada Bajo Solo Sola Toca Suelta Cuenta Recuerdo Amanecer Bosque Dorado Sombras Inmovilidad Adultos Al Del Con Sin Por Para Entre Sobre Tras Ya Y O Pero Es Su Sus Lo Le Les Mi Tu Ella Él Ellos No Sí Desde Hacia Hasta Ahora Luego Antes Después Dos Tres Cuatro Otra Otro Mientras Cuando Donde Como'.split(' ');
  var PALETA = ['#C98B2B', '#6E8FA8', '#9A6E9E', '#6F9A6A', '#B5654F', '#8C8C8C', '#5F7E8C', '#A08A5A'];

  function detectarPersonajes(vinetas) {
    var cuenta = {}, medio = {};
    vinetas.forEach(function (v) {
      [v.ve, v.micro].forEach(function (t) {
        if (!t) return;
        var re = /([^.;:!?¿¡]?\s*)\b([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)\b/g, m;
        while ((m = re.exec(t))) {
          var w = m[2]; if (COMUNES.indexOf(w) >= 0) continue;
          cuenta[w] = (cuenta[w] || 0) + 1;
          if (m.index > 0 && /[a-záéíóúñ,]\s*$/.test(t.slice(0, m.index + m[1].length))) medio[w] = true;
        }
      });
    });
    return Object.keys(cuenta).filter(function (w) { return cuenta[w] >= 2; })
      .sort(function (a, b) { return cuenta[b] - cuenta[a]; }).slice(0, 8)
      .map(function (w, i) { return { id: uid('p'), nombre: w, descripcion: '', cuerpo: 'humano', color: PALETA[i % PALETA.length] }; });
  }

  function poseDeTexto(t) {
    t = (t || '').toLowerCase();
    if (/corre|huye|escapa|persigue|salta/.test(t)) return 'corre';
    if (/camina|cruza|avanza|llega|entra|sale/.test(t)) return 'camina';
    if (/sentad|se sienta|en cuclillas/.test(t)) return 'sentado';
    if (/hinca|rodillas|arrodill|se dobla/.test(t)) return 'hincado';
    if (/señala|apunta/.test(t)) return 'senala';
    if (/puño/.test(t)) return 'puno';
    if (/duerme|acostad|yace|tendid|se ahoga/.test(t)) return 'acostado';
    if (/abraza|abre los brazos|recibe/.test(t)) return 'abiertos';
    return 'pie';
  }
  var GRUPO = /\b(fila|filas|crías|adultos|comunidad|todos|familias|multitud|grupo|los tres|ardillas|conejos|mapaches)\b/i;

  function ponerManiquies(p, personajes) {
    p.maniquies = [];
    var texto = p.ve + ' ' + p.micro;
    var quien = personajes.filter(function (c) { return new RegExp('\\b' + c.nombre + '\\b', 'i').test(texto); }).slice(0, 3);
    var pl = p.plano, cerca = /Primer|detalle/.test(pl), medio = /medio/i.test(pl);
    if (!quien.length && GRUPO.test(texto)) quien = [{ nombre: '', color: '#8C8C8C', grupo: true }];
    if (!quien.length && !/detalle/.test(pl)) quien = [{ nombre: '', color: '#8C8C8C' }];
    if (cerca) quien = quien.slice(0, 1);
    var xs = { 1: [0.42], 2: [0.3, 0.7], 3: [0.22, 0.5, 0.78] }[quien.length] || [];
    var pose = poseDeTexto(texto);
    quien.forEach(function (c, i) {
      var d = { id: uid('m'), personaje: c.id || '', etiqueta: c.nombre || '', color: c.color, voltear: quien.length > 1 && i === quien.length - 1, fx: xs[i], pose: pose, fy: 0.92, s: 0.45 };
      if (c.grupo) d.pose = 'grupo';
      if (c.cuerpo === 'cuadrupedo' && !cerca && !medio) d.pose = 'cuadrupedo';
      if (pl === 'Gran plano general') { d.s = 0.2; d.fy = 0.86; }
      else if (pl === 'Plano general') { d.s = 0.5; d.fy = 0.93; }
      else if (pl === 'Plano americano') { d.s = 1.25; d.fy = 1.3; }
      else if (pl === 'Plano medio') { d.pose = 'busto'; d.s = 0.95; d.fy = 1.02; }
      else if (pl === 'Plano medio corto') { d.pose = 'busto'; d.s = 1.2; d.fy = 1.08; }
      else if (pl === 'Primer plano') { d.pose = 'rostro'; d.s = 1.15; d.fy = 1.1; d.fx = 0.5; }
      else if (/detalle/.test(pl)) { d.pose = 'rostro'; d.s = 1.6; d.fy = 1.3; d.fx = 0.5; }
      if (d.pose === 'acostado') { d.fy = 0.9; }
      p.maniquies.push(d);
    });
  }

  function ponerGlobos(pg, opciones) {
    pg.globos = pg.globos || [];
    var ultimo = opciones.ultimoVerso;
    pg.paneles.forEach(function (p) {
      if (!p.verso || p.verso === ultimo) return;
      ultimo = p.verso;
      var largo = p.verso.length, w = Math.min(p.w * 0.82, Math.max(220, Math.min(420, largo * 11))), lineas = Math.ceil(largo * 12 / (w * 0.7));
      var h = Math.max(96, 44 + lineas * 30);
      var y = p.h < 260 ? p.y - 24 : p.y + 18;
      pg.globos.push({ id: uid('g'), tipo: 'cancion', texto: p.verso, x: Math.round(p.x + 16), y: Math.round(Math.max(8, y)), w: Math.round(w), h: Math.round(h), tx: null, ty: null, panel: p.id });
    });
    opciones.ultimoVerso = ultimo;
  }

  /* ---------- El boceto completo ---------- */
  function armar(vinetas, proyecto) {
    var personajes = proyecto.personajes && proyecto.personajes.length ? proyecto.personajes : detectarPersonajes(vinetas);
    var paginas = paginar(vinetas), op = {};
    paginas.forEach(function (pg, i) {
      marcarAcento(pg);
      var el = elegirVariante(pg);
      pg.razones.push({ r: el.r, t: el.t + ' Diagramación: ' + VARIANTES[el.v].nombre.toLowerCase() + '.' });
      diagramar(pg, el.v);
      pg.paneles.forEach(function (p) { ponerManiquies(p, personajes); });
      ponerGlobos(pg, op);
      var num = i + 1;
      pg.paneles.forEach(function (p, j) {
        if (p.funcion === 'Revelar' && j === 0 && num % 2 === 1 && num > 1) pg.razones.push({ r: 'revela', t: 'Aviso: esta revelación cae en página impar y se ve junto con la anterior. Si quieres que espere la vuelta de hoja, agrega una página antes.', aviso: true });
        if (p.funcion === 'Decidir' && j === pg.paneles.length - 1 && num % 2 === 1) pg.razones.push({ r: 'decide', t: 'La decisión cierra una página impar: el lector tiene que voltear para saber qué pasa.' });
      });
    });
    return { personajes: personajes, paginas: paginas };
  }

  function variantesDe(pg) {
    return Object.keys(VARIANTES).map(function (k) { return { id: k, nombre: VARIANTES[k].nombre, razon: VARIANTES[k].razon, actual: pg.variante === k }; });
  }

  // Reacomoda una página conservando maniquíes y globos (los globos se mueven con su viñeta).
  function rediagramar(pg, variante) {
    var antes = {};
    pg.paneles.forEach(function (p) { antes[p.id] = { x: p.x, y: p.y, w: p.w, h: p.h }; });
    diagramar(pg, variante);
    (pg.globos || []).forEach(function (g) {
      var p = pg.paneles.filter(function (q) { return q.id === g.panel; })[0];
      if (!p || !antes[p.id]) return;
      var a = antes[p.id], fx = (g.x - a.x) / a.w, fy = (g.y - a.y) / a.h;
      g.x = Math.round(p.x + fx * p.w); g.y = Math.round(p.y + fy * p.h);
      if (g.tx != null) { g.tx = Math.round(p.x + (g.tx - a.x) / a.w * p.w); g.ty = Math.round(p.y + (g.ty - a.y) / a.h * p.h); }
    });
  }

  /* ---------- Prompts ---------- */
  var PLANO_EN = { 'Gran plano general': 'extreme wide shot, the characters small inside the landscape', 'Plano general': 'wide shot, full figures with the place around them',
    'Plano americano': 'medium-long shot, figures cut at the knees', 'Plano medio': 'medium shot, waist up', 'Plano medio corto': 'medium close-up, chest up',
    'Primer plano': 'close-up, the face fills the frame', 'Primerísimo / detalle': 'extreme close-up of a single detail' };
  var PLANO_ES = { 'Gran plano general': 'gran plano general, los personajes pequeños dentro del paisaje', 'Plano general': 'plano general, figuras completas con el lugar alrededor',
    'Plano americano': 'plano americano, figuras cortadas a la altura de las rodillas', 'Plano medio': 'plano medio, de la cintura hacia arriba', 'Plano medio corto': 'plano medio corto, del pecho hacia arriba',
    'Primer plano': 'primer plano, el rostro llena el cuadro', 'Primerísimo / detalle': 'primerísimo plano de un solo detalle' };
  var FUNCION_EN = { Establecer: 'establish the place: the whole space reads clearly', Revelar: 'the revealed element is the center of attention', Impactar: 'dynamic diagonal composition, maximum contrast',
    Reaccionar: 'the reaction reads in the face and the body', Contemplar: 'calm composition with generous empty space, stillness', Transitar: 'simple and readable, movement from left to right', Decidir: 'the moment of choosing, the eyes on what is chosen' };
  var FUNCION_ES = { Establecer: 'establecer el lugar: todo el espacio se lee claro', Revelar: 'lo que se revela es el centro de atención', Impactar: 'composición diagonal y dinámica, contraste máximo',
    Reaccionar: 'la reacción se lee en el rostro y en el cuerpo', Contemplar: 'composición tranquila, mucho espacio vacío, quietud', Transitar: 'simple y legible, movimiento de izquierda a derecha', Decidir: 'el momento de elegir, la mirada en lo que se elige' };
  var LUZ_EN = { Ternura: 'warm soft morning light', Gracia: 'bright playful light, warm saturated colors', 'Determinación': 'strong side light, clear contrast', Alivio: 'soft golden light opening after the shadow',
    'Ira contenida': 'hard low light, deep shadows, red accents', Miedo: 'low-key light, cold shadows, a single hard source', Desamparo: 'flat gray diffuse light, desaturated colors', Duelo: 'dim cold blue light, muted colors',
    Sorpresa: 'sudden bright light on the subject', Culpa: 'dim light, the face half in shadow' };
  var LUZ_ES = { Ternura: 'luz cálida y suave de mañana', Gracia: 'luz clara y juguetona, colores cálidos', 'Determinación': 'luz lateral fuerte, contraste claro', Alivio: 'luz dorada que se abre después de la sombra',
    'Ira contenida': 'luz dura y baja, sombras profundas, acentos rojos', Miedo: 'clave baja, sombras frías, una sola fuente dura', Desamparo: 'luz gris plana y difusa, colores apagados', Duelo: 'luz azul tenue y fría, colores apagados',
    Sorpresa: 'luz repentina sobre el sujeto', Culpa: 'luz tenue, el rostro a medias en sombra' };
  var POSE_EN = { pie: 'standing', camina: 'walking', corre: 'running', sentado: 'sitting', hincado: 'kneeling with the head bowed', abiertos: 'arms open', senala: 'pointing', puno: 'fist raised', acostado: 'lying down', busto: 'seen from the waist up', rostro: 'face in close-up', grupo: 'a small group', cuadrupedo: 'on four legs' };

  var PROHIBE_EN = 'No text, no letters, no words, no speech balloons, no captions, no sound effects, no panel borders, no signature, no watermark.';
  var PROHIBE_ES = 'Sin texto, sin letras, sin globos de diálogo, sin cartelas, sin onomatopeyas, sin bordes de viñeta, sin firma, sin marca de agua.';
  function comunes(proyecto, en) {
    var cfg = window.CineIAComicConfig, est = (cfg.estilos.filter(function (e) { return e.id === proyecto.estilo; })[0] || cfg.estilos[0]);
    return en ? { inicio: 'Single comic book panel, ' + est.en + '.', fin: PROHIBE_EN + (proyecto.prohibiciones ? ' ' + proyecto.prohibiciones : '') }
      : { inicio: 'Una sola viñeta de cómic, ' + est.nombre.toLowerCase() + '.', fin: PROHIBE_ES + (proyecto.prohibiciones ? ' ' + proyecto.prohibiciones : '') };
  }
  function proporcion(w, h) {
    var r = w / h, ops = [['1:1', 1], ['2:3', 2 / 3], ['3:2', 1.5], ['3:4', 0.75], ['4:3', 4 / 3], ['4:5', 0.8], ['5:4', 1.25], ['9:16', 9 / 16], ['16:9', 16 / 9], ['21:9', 21 / 9]];
    ops.sort(function (a, b) { return Math.abs(Math.log(a[1] / r)) - Math.abs(Math.log(b[1] / r)); });
    return ops[0][0];
  }
  function lugar(fx, en) {
    if (fx < 0.36) return en ? 'in the left third' : 'en el tercio izquierdo';
    if (fx > 0.64) return en ? 'in the right third' : 'en el tercio derecho';
    return en ? 'in the center' : 'al centro';
  }
  function zonaLibre(p, pg, en) {
    var zonas = [];
    (pg.globos || []).forEach(function (g) {
      var ix = Math.max(p.x, g.x), iy = Math.max(p.y, g.y), ax = Math.min(p.x + p.w, g.x + g.w), ay = Math.min(p.y + p.h, g.y + g.h);
      if (ax - ix < 20 || ay - iy < 20) return;
      var cx = ((ix + ax) / 2 - p.x) / p.w, cy = ((iy + ay) / 2 - p.y) / p.h;
      var v = cy < 0.34 ? (en ? 'upper' : 'superior') : cy > 0.66 ? (en ? 'lower' : 'inferior') : (en ? 'middle' : 'media');
      var hz = cx < 0.34 ? (en ? 'left' : 'izquierda') : cx > 0.66 ? (en ? 'right' : 'derecha') : (en ? 'center' : 'al centro');
      zonas.push(en ? 'the ' + v + ' ' + hz + ' area' : 'la zona ' + v + ' ' + hz);
    });
    return zonas;
  }
  function personajesDe(p, proyecto) {
    var ids = {}, out = [];
    (p.maniquies || []).forEach(function (d) { if (d.personaje) ids[d.personaje] = true; });
    (proyecto.personajes || []).forEach(function (c) { if (ids[c.id] || new RegExp('\\b' + c.nombre + '\\b', 'i').test(p.ve + ' ' + p.micro)) out.push(c); });
    return out;
  }

  function promptPanel(p, pg, proyecto, en, compacto) {
    var cfg = window.CineIAComicConfig, est = (cfg.estilos.filter(function (e) { return e.id === proyecto.estilo; })[0] || cfg.estilos[0]);
    var L = [], quienes = personajesDe(p, proyecto);
    if (en) {
      L.push(compacto ? 'Aspect ratio ' + proporcion(p.w, p.h) + '.' : 'Single comic book panel, ' + est.en + '. Aspect ratio ' + proporcion(p.w, p.h) + '.');
      L.push('Shot: ' + (PLANO_EN[p.plano] || p.plano) + '. Fixed camera.' + (p.funcion ? ' Purpose: ' + (FUNCION_EN[p.funcion] || p.funcion) + '.' : ''));
      if (p.ve) L.push('Scene: ' + p.ve + '.');
      if (p.micro) L.push('The detail that matters: ' + p.micro + '.');
      if (p.emocion) L.push('Mood: ' + p.emocion.toLowerCase() + '. Light: ' + (LUZ_EN[p.emocion] || 'motivated by a visible source') + '.');
      (p.maniquies || []).forEach(function (d) {
        L.push('Placement: ' + (d.etiqueta || 'a character') + ' ' + lugar(d.fx, true) + ', ' + (POSE_EN[d.pose] || d.pose) + (d.pose === 'rostro' || d.pose === 'busto' ? '' : ', facing ' + (d.voltear ? 'left' : 'right')) + '.');
      });
      if (!compacto) quienes.forEach(function (c) { if (c.descripcion) L.push(c.nombre + ': ' + c.descripcion + '. Same design in every panel.'); });
      var z = zonaLibre(p, pg, true);
      if (z.length) L.push('Keep ' + z.join(' and ') + ' simple and free of important details: the lettering goes there.');
      if (!compacto) { L.push(PROHIBE_EN); if (proyecto.prohibiciones) L.push(proyecto.prohibiciones); }
    } else {
      L.push(compacto ? 'Proporción ' + proporcion(p.w, p.h) + '.' : 'Una sola viñeta de cómic, ' + est.nombre.toLowerCase() + '. Proporción ' + proporcion(p.w, p.h) + '.');
      L.push('Plano: ' + (PLANO_ES[p.plano] || p.plano) + '. Cámara fija.' + (p.funcion ? ' Función: ' + (FUNCION_ES[p.funcion] || p.funcion) + '.' : ''));
      if (p.ve) L.push('Escena: ' + p.ve + '.');
      if (p.micro) L.push('El detalle que importa: ' + p.micro + '.');
      if (p.emocion) L.push('Emoción: ' + p.emocion.toLowerCase() + '. Luz: ' + (LUZ_ES[p.emocion] || 'justificada por una fuente visible') + '.');
      (p.maniquies || []).forEach(function (d) {
        L.push('Colocación: ' + (d.etiqueta || 'un personaje') + ' ' + lugar(d.fx, false) + ', ' + (D.POSES[d.pose] ? D.POSES[d.pose].nombre.toLowerCase() : d.pose) + (d.pose === 'rostro' || d.pose === 'busto' ? '' : ', mirando hacia la ' + (d.voltear ? 'izquierda' : 'derecha')) + '.');
      });
      if (!compacto) quienes.forEach(function (c) { if (c.descripcion) L.push(c.nombre + ': ' + c.descripcion + '. El mismo diseño en todas las viñetas.'); });
      var z2 = zonaLibre(p, pg, false);
      if (z2.length) L.push('Deja ' + z2.join(' y ') + ' sencilla y sin detalles importantes: ahí va la rotulación.');
      if (!compacto) { L.push(PROHIBE_ES); if (proyecto.prohibiciones) L.push(proyecto.prohibiciones); }
    }
    return L.join('\n');
  }

  function posicionEnPagina(p, en) {
    var cx = (p.x + p.w / 2) / W, cy = (p.y + p.h / 2) / H, ancho = p.w > W * 0.8;
    var v = cy < 0.34 ? (en ? 'top' : 'arriba') : cy > 0.66 ? (en ? 'bottom' : 'abajo') : (en ? 'middle' : 'en medio');
    var h = ancho ? (en ? 'full width' : 'a todo el ancho') : cx < 0.4 ? (en ? 'left' : 'a la izquierda') : cx > 0.6 ? (en ? 'right' : 'a la derecha') : (en ? 'center' : 'al centro');
    return v + ', ' + h;
  }

  function promptPagina(pg, num, proyecto, en) {
    var cfg = window.CineIAComicConfig, est = (cfg.estilos.filter(function (e) { return e.id === proyecto.estilo; })[0] || cfg.estilos[0]);
    var L = [];
    if (en) {
      L.push('Draw page ' + num + ' of a comic book, vertical 2:3, ' + est.en + '.');
      L.push('Follow the attached layout sketch exactly: ' + pg.paneles.length + ' panels with the same positions, sizes and white gutters. The gray mannequins mark where each character stands, how big they are and which way they face; the dashed line is the horizon. Do not draw the mannequins, the numbers or the shapes of the balloons.');
      pg.paneles.forEach(function (p, i) {
        L.push('Panel ' + (i + 1) + ' (' + posicionEnPagina(p, true) + '): ' + (PLANO_EN[p.plano] || p.plano) + '. ' + (p.ve || '') + (p.micro ? '. ' + p.micro : '') + (p.emocion ? '. Light: ' + (LUZ_EN[p.emocion] || '') : '') + '.');
      });
      (proyecto.personajes || []).forEach(function (c) { if (c.descripcion) L.push(c.nombre + ': ' + c.descripcion + '. Same design in every panel.'); });
      L.push('Leave the areas where the balloons are drawn in the sketch simple: the lettering will be added later. No text, no letters, no speech balloons, no captions, no signature, no watermark.');
    } else {
      L.push('Dibuja la página ' + num + ' de un cómic, vertical 2:3, ' + est.nombre.toLowerCase() + '.');
      L.push('Sigue exactamente el boceto que adjunto: ' + pg.paneles.length + ' viñetas con las mismas posiciones, tamaños y calles blancas. Los maniquíes grises marcan dónde está cada personaje, qué tan grande se ve y hacia dónde mira; la línea punteada es el horizonte. No dibujes los maniquíes, los números ni la forma de los globos.');
      pg.paneles.forEach(function (p, i) {
        L.push('Viñeta ' + (i + 1) + ' (' + posicionEnPagina(p, false) + '): ' + (PLANO_ES[p.plano] || p.plano) + '. ' + (p.ve || '') + (p.micro ? '. ' + p.micro : '') + (p.emocion ? '. Luz: ' + (LUZ_ES[p.emocion] || '') : '') + '.');
      });
      (proyecto.personajes || []).forEach(function (c) { if (c.descripcion) L.push(c.nombre + ': ' + c.descripcion + '. El mismo diseño en todas las viñetas.'); });
      L.push('Deja sencillas las zonas donde el boceto tiene globos: la rotulación se agrega después. Sin texto, sin letras, sin globos, sin cartelas, sin firma, sin marca de agua.');
    }
    return L.join('\n');
  }

  /* ---------- Auditorías del cómic ---------- */
  function resumenParaLector(proyecto) {
    return proyecto.paginas.map(function (pg, i) {
      return 'Página ' + (i + 1) + ': ' + pg.paneles.map(function (p, j) { return (j + 1) + ') ' + (p.ve || 'sin descripción'); }).join(' ') +
        ((pg.globos || []).length ? ' Texto: ' + pg.globos.map(function (g) { return '«' + g.texto.replace(/\*/g, '') + '»'; }).join(' ') : '');
    }).join('\n');
  }
  var AUDITORIAS = {
    lector: { nombre: 'Primer lector (boceto)', pide: 'el PDF del boceto',
      prompt: function (pr) { return 'Eres un lector que nunca ha visto esta historia. Te adjunto el boceto de un cómic de ' + pr.paginas.length + ' páginas: las figuras grises son maniquíes que marcan dónde van los personajes.\n\n1. Cuéntame lo que pasa, página por página, con tus palabras.\n2. Dime en qué página te perdiste y por qué.\n3. ¿Qué crees que siente el personaje principal al final?\n4. ¿Hay alguna viñeta que no entendiste o que sobra?\n\nNo me digas lo que te gustó. Sé breve y concreto.'; } },
    continuidad: { nombre: 'Continuidad (ilustrado)', pide: 'el PDF ilustrado',
      prompt: function (pr) { return 'Revisa la continuidad de este cómic ilustrado de ' + pr.paginas.length + ' páginas.\n\n1. ¿Algún personaje cambia de aspecto, ropa, color o número de extremidades de una viñeta a otra?\n2. ¿Las miradas y las direcciones de movimiento se conservan de una viñeta a la siguiente?\n3. ¿Hay letras, letreros o textos dentro de los dibujos que no deberían estar?\n4. ¿Qué viñeta habría que volver a ilustrar primero?\n\nResponde con número de página y de viñeta.'; } }
  };

  window.CineIAEditor = {
    REGLAS: REGLAS, VARIANTES: VARIANTES, armar: armar, diagramar: diagramar, rediagramar: rediagramar, variantesDe: variantesDe,
    ponerManiquies: ponerManiquies, detectarPersonajes: detectarPersonajes, promptPanel: promptPanel, promptPagina: promptPagina,
    proporcion: proporcion, comunes: comunes, resumenParaLector: resumenParaLector, AUDITORIAS: AUDITORIAS, uid: uid, MARGEN: MARGEN, MEDIANIL: MEDIANIL,
    panelDeVineta: panelDeVineta
  };
})();
