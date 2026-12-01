/* dibujo.js · Módulo de cómic de CineIA Studio
 * Dibuja la página como SVG: viñetas, maniquíes, globos y onomatopeyas.
 * La página mide 1000 × 1500 unidades (proporción 2:3). El mismo dibujo sirve para editar,
 * para la imagen guía que se manda a Gemini y para el PDF.
 */
(function () {
  var W = 1000, H = 1500;

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function f(n) { return Math.round(n * 10) / 10; }

  /* ---------- Maniquíes ----------
   * Esqueleto en una caja de 100 de alto: pies en y = 0, cabeza arriba (y negativa).
   * c: cabeza [x, y, radio] · n: cuello · p: pelvis · brazos y piernas por articulación.
   */
  var POSES = {
    pie: { nombre: 'De pie', c: [0, -91, 8], n: [0, -80], p: [0, -50],
      bi: [[-9, -78], [-12, -63], [-13, -49]], bd: [[9, -78], [12, -63], [13, -49]],
      pi: [[-5, -50], [-6, -26], [-7, 0]], pd: [[5, -50], [6, -26], [7, 0]] },
    camina: { nombre: 'Camina', c: [2, -91, 8], n: [1, -80], p: [0, -50],
      bi: [[-8, -78], [-14, -64], [-17, -51]], bd: [[8, -78], [12, -63], [19, -53]],
      pi: [[-4, -50], [-9, -26], [-17, 0]], pd: [[4, -50], [8, -26], [13, 0]] },
    corre: { nombre: 'Corre', c: [12, -88, 8], n: [7, -78], p: [0, -48],
      bi: [[2, -76], [-6, -64], [-15, -58]], bd: [[9, -76], [17, -67], [24, -74]],
      pi: [[-3, -48], [-10, -26], [-24, -10]], pd: [[3, -48], [16, -36], [12, -14]] },
    sentado: { nombre: 'Sentado', c: [0, -72, 8], n: [0, -61], p: [0, -31],
      bi: [[-8, -59], [-6, -45], [6, -37]], bd: [[8, -59], [11, -45], [17, -37]],
      pi: [[-3, -31], [15, -31], [15, 0]], pd: [[3, -31], [19, -32], [20, 0]] },
    hincado: { nombre: 'Hincado, cabeza baja', c: [9, -66, 8], n: [3, -60], p: [0, -35],
      bi: [[-5, -58], [-3, -45], [1, -33]], bd: [[8, -58], [10, -45], [13, -33]],
      pi: [[-3, -35], [5, -3], [-17, -2]], pd: [[3, -35], [8, -3], [-14, -1]] },
    abiertos: { nombre: 'Brazos abiertos', c: [0, -91, 8], n: [0, -80], p: [0, -50],
      bi: [[-9, -78], [-22, -82], [-34, -92]], bd: [[9, -78], [22, -82], [34, -92]],
      pi: [[-5, -50], [-8, -26], [-11, 0]], pd: [[5, -50], [8, -26], [11, 0]] },
    senala: { nombre: 'Señala', c: [1, -91, 8], n: [0, -80], p: [0, -50],
      bi: [[-9, -78], [-12, -63], [-13, -49]], bd: [[9, -78], [23, -76], [37, -76]],
      pi: [[-5, -50], [-6, -26], [-7, 0]], pd: [[5, -50], [6, -26], [7, 0]] },
    puno: { nombre: 'Puño en alto', c: [0, -91, 8], n: [0, -80], p: [0, -50],
      bi: [[-9, -78], [-12, -63], [-13, -49]], bd: [[9, -78], [14, -92], [12, -108]],
      pi: [[-5, -50], [-7, -26], [-9, 0]], pd: [[5, -50], [7, -26], [9, 0]] },
    acostado: { nombre: 'Acostado', c: [-46, -9, 8], n: [-36, -9], p: [-6, -8],
      bi: [[-34, -10], [-22, -5], [-10, -3]], bd: [[-34, -8], [-24, -2], [-12, 0]],
      pi: [[-6, -9], [16, -8], [38, -5]], pd: [[-6, -7], [17, -4], [40, -2]] },
    busto: { nombre: 'Busto (cintura arriba)', especial: 'busto' },
    rostro: { nombre: 'Rostro que llena el cuadro', especial: 'rostro' },
    grupo: { nombre: 'Grupo', especial: 'grupo' },
    cuadrupedo: { nombre: 'Animal en cuatro patas', especial: 'cuadrupedo' }
  };

  function linea(a, b, g, col) {
    return '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '" stroke="' + col + '" stroke-width="' + g + '" stroke-linecap="round"/>';
  }
  function oscuro(hex, k) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex;
    var n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function c(v) { return Math.max(0, Math.min(255, Math.round(v * k))); }
    return 'rgb(' + c(r) + ',' + c(g) + ',' + c(b) + ')';
  }
  function cuerpo(p, col) {
    var atras = oscuro(col, 0.78), s = '';
    s += linea(p.bi[0], p.bi[1], 9, atras) + linea(p.bi[1], p.bi[2], 8, atras);
    s += linea(p.pi[0], p.pi[1], 11, atras) + linea(p.pi[1], p.pi[2], 9, atras);
    s += linea(p.n, p.p, 21, col);
    s += linea(p.pd[0], p.pd[1], 11, col) + linea(p.pd[1], p.pd[2], 9, col);
    s += linea(p.bd[0], p.bd[1], 9, col) + linea(p.bd[1], p.bd[2], 8, col);
    s += '<circle cx="' + p.c[0] + '" cy="' + p.c[1] + '" r="' + p.c[2] + '" fill="' + col + '"/>';
    // Hacia dónde mira: una muesca en la cabeza, para cuidar el raccord de miradas.
    s += '<path d="M' + (p.c[0] + p.c[2] - 1) + ' ' + (p.c[1] - 2) + ' l5 2 l-5 2 z" fill="' + atras + '"/>';
    return s;
  }
  function especial(tipo, col) {
    var atras = oscuro(col, 0.78);
    if (tipo === 'busto') return '<path d="M-48 0 C-48 -30 -36 -40 -16 -44 L16 -44 C36 -40 48 -30 48 0 Z" fill="' + col + '"/>' +
      '<rect x="-9" y="-56" width="18" height="16" fill="' + atras + '"/><ellipse cx="0" cy="-74" rx="19" ry="23" fill="' + col + '"/>' +
      '<path d="M18 -78 l6 3 l-6 3 z" fill="' + atras + '"/>';
    if (tipo === 'rostro') return '<path d="M-30 0 C-30 -14 -22 -22 -14 -26 L14 -26 C22 -22 30 -14 30 0 Z" fill="' + atras + '"/>' +
      '<ellipse cx="0" cy="-62" rx="30" ry="38" fill="' + col + '"/>' +
      '<line x1="-30" y1="-66" x2="30" y2="-66" stroke="' + atras + '" stroke-width="1.6" stroke-dasharray="4 4"/>' +
      '<line x1="0" y1="-100" x2="0" y2="-24" stroke="' + atras + '" stroke-width="1.6" stroke-dasharray="4 4"/>' +
      '<ellipse cx="-12" cy="-66" rx="5" ry="3" fill="' + atras + '"/><ellipse cx="12" cy="-66" rx="5" ry="3" fill="' + atras + '"/>';
    if (tipo === 'grupo') {
      var g = '';
      [[-26, 0.86], [26, 0.9], [0, 1]].forEach(function (o) { g += '<g transform="translate(' + o[0] + ' 0) scale(' + o[1] + ')">' + cuerpo(POSES.pie, o[0] ? atras : col) + '</g>'; });
      return g;
    }
    if (tipo === 'cuadrupedo') return linea([-26, -26], [-30, 0], 7, atras) + linea([16, -26], [12, 0], 7, atras) +
      '<path d="M-34 -32 C-52 -36 -58 -52 -50 -62" stroke="' + col + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="-6" cy="-32" rx="32" ry="12" fill="' + col + '"/>' +
      linea([-20, -26], [-22, 0], 7, col) + linea([20, -26], [22, 0], 7, col) +
      '<circle cx="32" cy="-44" r="10" fill="' + col + '"/><path d="M26 -52 l3 -8 l4 7 z" fill="' + col + '"/><path d="M41 -46 l6 2 l-6 3 z" fill="' + atras + '"/>';
    return '';
  }

  // d: {pose, fx, fy, s, color, etiqueta, voltear} · fx, fy y s son fracciones de la viñeta.
  function maniqui(d, pan, sel) {
    var k = (d.s * pan.h) / 100, x = pan.x + d.fx * pan.w, y = pan.y + d.fy * pan.h;
    var pose = POSES[d.pose] || POSES.pie, col = d.color || '#8C8C8C';
    var dib = pose.especial ? especial(pose.especial, col) : cuerpo(pose, col);
    var s = '<g data-k="maniqui" data-id="' + d.id + '" style="cursor:move"><g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + f(k * (d.voltear ? -1 : 1)) + ' ' + f(k) + ')">' + dib + '</g>';
    var ly = Math.max(pan.y + 50, y - d.s * pan.h * (d.pose === 'rostro' ? 1.0 : 1.02) - 8);
    if (d.etiqueta) s += '<text x="' + f(x) + '" y="' + f(ly) + '" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="18" fill="#333" paint-order="stroke" stroke="#fff" stroke-width="4">' + esc(d.etiqueta) + '</text>';
    s += '</g>';
    if (sel) {
      var top = y - d.s * pan.h * 1.08, izq = x - d.s * pan.h * 0.45, der = x + d.s * pan.h * 0.45;
      s += '<rect x="' + f(izq) + '" y="' + f(top) + '" width="' + f(der - izq) + '" height="' + f(y - top) + '" fill="none" stroke="#D6B160" stroke-width="3" stroke-dasharray="8 6" pointer-events="none"/>';
      s += '<rect data-h="escala" x="' + f(der - 11) + '" y="' + f(top - 11) + '" width="22" height="22" fill="#D6B160" stroke="#17181B" stroke-width="2" style="cursor:nesw-resize"/>';
    }
    return s;
  }

  /* ---------- Casting de globos ----------
   * Cada tipo de globo es una voz. La ficha dice quién habla así y cuándo.
   */
  var TIPOS = {
    dialogo:    { nombre: 'Diálogo', voz: 'Habla alguien que está en el cuadro, en el presente de la escena.', forma: 'elipse', cola: true },
    pensamiento:{ nombre: 'Pensamiento', voz: 'Lo que el personaje no dice en voz alta.', forma: 'nube', cola: true },
    narracion:  { nombre: 'Narración', voz: 'Quien cuenta desde fuera de la escena. No pertenece a nadie en el cuadro.', forma: 'caja', fondo: '#F6E9B8' },
    recuerdo:   { nombre: 'Recuerdo', voz: 'La voz en off de un personaje desde otro tiempo.', forma: 'caja', fondo: '#2B3440', tinta: '#ECE4D0', italica: true },
    grito:      { nombre: 'Grito', voz: 'Alguien grita o algo estalla en la voz.', forma: 'picos', cola: true },
    susurro:    { nombre: 'Susurro', voz: 'Se dice bajo, para que otro no lo oiga.', forma: 'elipse', cola: true, punteado: true, tinta: '#555' },
    cancion:    { nombre: 'Canción', voz: 'La letra de la canción; la voz que canta, dentro o fuera del cuadro.', forma: 'elipse', cola: true, notas: true, italica: true },
    radio:      { nombre: 'Radio o pantalla', voz: 'Una voz que llega por un aparato: teléfono, radio, televisión.', forma: 'caja', cola: true, rayo: true },
    frio:       { nombre: 'Voz fría', voz: 'Habla sin emoción: el poder, la máquina, la orden.', forma: 'caja', fondo: '#D8ECF7', tinta: '#173E57', borde: '#2A5B7A', cola: true },
    eco:        { nombre: 'Eco', voz: 'Una voz que resuena: lo que no es de este mundo, o lo que se repite en la memoria.', forma: 'elipse', cola: true, eco: true },
    plegaria:   { nombre: 'Plegaria', voz: 'Palabras que no van a ningún oído humano.', forma: 'elipse', fondo: '#0B0B0B', tinta: '#FFFFFF', plegaria: true },
    carta:      { nombre: 'Carta', voz: 'Palabra escrita que alguien está leyendo.', forma: 'caja', fondo: '#FBF6E6', tinta: '#4A3418', serif: true },
    pergamino:  { nombre: 'Pergamino', voz: 'Palabra antigua: la ley, la profecía, lo que ya estaba escrito.', forma: 'pergamino', fondo: '#EAD9AE', tinta: '#3B2A12', serif: true },
    sfx:        { nombre: 'Onomatopeya', voz: 'El sonido hecho letra. Se dibuja dentro de la imagen, sin globo.', forma: 'sfx' }
  };

  var LETRA = 'CIA Letra, "Comic Neue", "Comic Sans MS", sans-serif';
  var LETRA_SFX = 'CIA Sfx, Bangers, Impact, sans-serif';
  var LETRA_SERIF = 'Caladea, Cambria, Georgia, serif';

  // Marcado: *x* énfasis, **x** al 160 %, ***x*** al 220 %. \n salta de línea.
  function tokens(txt) {
    var out = [], re = /(\*{1,3})([^*]+?)\1|([^*]+)/g, m;
    while ((m = re.exec(txt))) {
      if (m[3] != null) out.push({ t: m[3], n: 0 });
      else out.push({ t: m[2], n: m[1].length });
    }
    return out;
  }
  var lienzo = null;
  function medir(t, px, fam, it) {
    if (!lienzo) lienzo = document.createElement('canvas').getContext('2d');
    lienzo.font = (it ? 'italic ' : '') + '700 ' + px + 'px ' + fam;
    return lienzo.measureText(t).width;
  }
  function maquetar(txt, ancho, base, fam, italica) {
    var lineas = [], escala = [1, 1, 1.6, 2.2];
    String(txt || '').split(/\n|\\n/).forEach(function (parrafo) {
      var palabras = [];
      tokens(parrafo).forEach(function (tk) {
        tk.t.split(/(\s+)/).forEach(function (w) { if (w) palabras.push({ t: w, n: tk.n }); });
      });
      var linea = [], ancho0 = 0;
      palabras.forEach(function (p) {
        var px = base * escala[p.n], it = italica || p.n === 1;
        var w = medir(p.t, px, fam, it);
        if (/^\s+$/.test(p.t)) { if (linea.length) { linea.push({ t: ' ', px: px, w: w, it: it }); ancho0 += w; } return; }
        if (ancho0 + w > ancho && linea.length) {
          while (linea.length && linea[linea.length - 1].t === ' ') { ancho0 -= linea.pop().w; }
          lineas.push({ piezas: linea, ancho: ancho0 }); linea = []; ancho0 = 0;
        }
        linea.push({ t: p.t, px: px, w: w, it: it }); ancho0 += w;
      });
      while (linea.length && linea[linea.length - 1].t === ' ') { ancho0 -= linea.pop().w; }
      lineas.push({ piezas: linea, ancho: ancho0 });
    });
    lineas.forEach(function (l) { l.alto = Math.max.apply(null, [base].concat(l.piezas.map(function (p) { return p.px; }))) * 1.12; });
    return lineas;
  }
  function textoSVG(g, tp, cx, cy, ancho) {
    var fam = tp.serif ? LETRA_SERIF : LETRA, base = g.tam || 24;
    var lineas = maquetar(g.texto, ancho, base, fam, tp.italica);
    var total = lineas.reduce(function (a, l) { return a + l.alto; }, 0);
    var y = cy - total / 2, s = '<text font-family=\'' + fam + '\' font-weight="700" fill="' + (tp.tinta || '#111') + '" text-anchor="start">';
    lineas.forEach(function (l) {
      y += l.alto * 0.82;
      var x = cx - l.ancho / 2;
      l.piezas.forEach(function (p, i) {
        s += '<tspan' + (i ? '' : ' x="' + f(x) + '" y="' + f(y) + '"') + ' font-size="' + f(p.px) + '"' + (p.it ? ' font-style="italic"' : '') + ' xml:space="preserve">' + esc(p.t) + '</tspan>';
      });
      y += l.alto * 0.18;
    });
    return s + '</text>';
  }
  function puntoElipse(cx, cy, rx, ry, a) { return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; }
  function colaPath(cx, cy, rx, ry, tx, ty, abre) {
    var a = Math.atan2((ty - cy) / ry, (tx - cx) / rx), d = abre || 0.2;
    var p1 = puntoElipse(cx, cy, rx * 0.92, ry * 0.92, a - d), p2 = puntoElipse(cx, cy, rx * 0.92, ry * 0.92, a + d);
    var mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
    return 'M' + f(p1[0]) + ' ' + f(p1[1]) + ' Q' + f((mx + tx) / 2 + (p2[1] - p1[1]) * 0.15) + ' ' + f((my + ty) / 2) + ' ' + f(tx) + ' ' + f(ty) +
      ' Q' + f((mx + tx) / 2) + ' ' + f((my + ty) / 2 - (p2[0] - p1[0]) * 0.1) + ' ' + f(p2[0]) + ' ' + f(p2[1]) + ' Z';
  }
  function ondas(cx, cy, rx, ry, n, amp) {
    var s = '';
    for (var i = 0; i <= 120; i++) {
      var a = i / 120 * Math.PI * 2, r = 1 + amp * Math.sin(a * n);
      s += (i ? 'L' : 'M') + f(cx + rx * r * Math.cos(a)) + ' ' + f(cy + ry * r * Math.sin(a));
    }
    return s + 'Z';
  }
  function zigzag(cx, cy, rx, ry, n, amp) {
    var s = '';
    for (var i = 0; i <= n * 2; i++) {
      var a = i / (n * 2) * Math.PI * 2, r = i % 2 ? 1 + amp : 1;
      s += (i ? 'L' : 'M') + f(cx + rx * r * Math.cos(a)) + ' ' + f(cy + ry * r * Math.sin(a));
    }
    return s + 'Z';
  }

  // g: {id, tipo, texto, x, y, w, h, tx, ty, tam, color, giro}
  function globo(g, sel) {
    var tp = TIPOS[g.tipo] || TIPOS.dialogo, cx = g.x + g.w / 2, cy = g.y + g.h / 2, rx = g.w / 2, ry = g.h / 2;
    var cola = tp.cola && g.tx != null, fondo = tp.fondo || '#FFFFFF', borde = tp.borde || '#111', s = '';
    s += '<g data-k="globo" data-id="' + g.id + '" style="cursor:move">';

    if (tp.forma === 'sfx') {
      var col = g.color || '#E0302A', px = g.tam || Math.max(40, g.h * 0.62);
      s += '<g transform="rotate(' + (g.giro || -8) + ' ' + f(cx) + ' ' + f(cy) + ')"><text x="' + f(cx) + '" y="' + f(cy + px * 0.35) + '" text-anchor="middle" font-family=\'' + LETRA_SFX + '\' font-size="' + f(px) + '" fill="' + col + '" stroke="#111" stroke-width="' + f(px * 0.07) + '" paint-order="stroke" letter-spacing="2">' + esc(g.texto) + '</text></g>';
      s += '<rect x="' + g.x + '" y="' + g.y + '" width="' + g.w + '" height="' + g.h + '" fill="transparent"/>';
    } else if (tp.forma === 'elipse' || tp.forma === 'nube' || tp.forma === 'picos') {
      var forma, colaD = cola ? colaPath(cx, cy, rx, ry, g.tx, g.ty, tp.forma === 'picos' ? 0.12 : 0.2) : '';
      if (tp.forma === 'elipse') forma = '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '"/>';
      if (tp.forma === 'picos') forma = '<path d="' + zigzag(cx, cy, rx * 0.9, ry * 0.86, 14, 0.2) + '"/>';
      if (tp.forma === 'nube') {
        forma = '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(rx * 0.86) + '" ry="' + f(ry * 0.8) + '"/>';
        for (var i = 0; i < 11; i++) { var pt = puntoElipse(cx, cy, rx * 0.8, ry * 0.72, i / 11 * Math.PI * 2); forma += '<circle cx="' + f(pt[0]) + '" cy="' + f(pt[1]) + '" r="' + f(Math.min(rx, ry) * 0.34) + '"/>'; }
        colaD = '';
      }
      var colaNube = '';
      if (cola && tp.forma === 'nube') {
        [0.55, 0.75, 0.9].forEach(function (t, i) {
          var px2 = cx + (g.tx - cx) * t, py2 = cy + (g.ty - cy) * t;
          colaNube += '<circle cx="' + f(px2) + '" cy="' + f(py2) + '" r="' + f(Math.min(rx, ry) * (0.16 - i * 0.04)) + '" fill="' + fondo + '" stroke="' + borde + '" stroke-width="3"/>';
        });
      }
      if (tp.punteado) {
        if (colaD) s += '<path d="' + colaD + '" fill="' + fondo + '" stroke="' + borde + '" stroke-width="3" stroke-dasharray="9 7"/>';
        s += forma.replace('/>', ' fill="' + fondo + '" stroke="' + borde + '" stroke-width="3" stroke-dasharray="9 7"/>');
      } else {
        // Dos pasadas: contorno de la unión, luego relleno. Así la cola no corta el globo.
        s += '<g fill="' + borde + '" stroke="' + borde + '" stroke-width="' + (tp.plegaria ? 4 : 7) + '" stroke-linejoin="round">' + forma + (colaD ? '<path d="' + colaD + '"/>' : '') + '</g>';
        s += '<g fill="' + fondo + '">' + forma + (colaD ? '<path d="' + colaD + '"/>' : '') + '</g>';
      }
      s += colaNube;
      if (tp.eco) {
        [1.1, 1.2, 1.3].forEach(function (k) { s += '<path d="' + zigzag(cx, cy, rx * k, ry * k, 22, 0.035) + '" fill="none" stroke="#D2232A" stroke-width="2.5"/>'; });
      }
      if (tp.plegaria) {
        s += '<path d="' + ondas(cx, cy, rx * 0.9, ry * 0.86, 18, 0.025) + '" fill="none" stroke="#FFFFFF" stroke-width="2.5"/>';
        s += '<path d="' + ondas(cx, cy, rx * 1.1, ry * 1.12, 22, 0.03) + '" fill="none" stroke="#D2232A" stroke-width="3"/>';
      }
      if (tp.notas) {
        s += '<text x="' + f(g.x + rx * 0.22) + '" y="' + f(g.y + ry * 0.55) + '" font-size="' + f(Math.min(34, ry * 0.5)) + '" fill="#111">&#9834;</text>';
        s += '<text x="' + f(g.x + g.w - rx * 0.38) + '" y="' + f(g.y + g.h - ry * 0.3) + '" font-size="' + f(Math.min(30, ry * 0.45)) + '" fill="#111">&#9835;</text>';
      }
      s += textoSVG(g, tp, cx, cy, g.w * (tp.forma === 'elipse' ? 0.7 : 0.62));
    } else {
      // Cajas: narración, recuerdo, radio, voz fría, carta, pergamino.
      var colaR = '';
      if (cola && tp.rayo) {
        var bx = cx, by = g.ty > cy ? g.y + g.h : g.y, mx = (bx + g.tx) / 2, my = (by + g.ty) / 2;
        colaR = '<path d="M' + f(bx - 14) + ' ' + f(by) + ' L' + f(mx + 10) + ' ' + f(my - 6) + ' L' + f(mx - 6) + ' ' + f(my + 2) + ' L' + f(g.tx) + ' ' + f(g.ty) + ' L' + f(mx + 4) + ' ' + f(my + 12) + ' L' + f(mx + 20) + ' ' + f(my + 4) + ' L' + f(bx + 14) + ' ' + f(by) + ' Z"/>';
      } else if (cola) {
        var bx2 = Math.max(g.x + 20, Math.min(g.x + g.w - 20, g.tx)), by2 = g.ty > cy ? g.y + g.h - 2 : g.y + 2;
        colaR = '<path d="M' + f(bx2 - 14) + ' ' + f(by2) + ' L' + f(g.tx) + ' ' + f(g.ty) + ' L' + f(bx2 + 14) + ' ' + f(by2) + ' Z"/>';
      }
      var caja = tp.forma === 'pergamino'
        ? '<path d="M' + g.x + ' ' + (g.y + 6) + ' Q' + f(cx) + ' ' + (g.y - 8) + ' ' + (g.x + g.w) + ' ' + (g.y + 6) + ' L' + (g.x + g.w - 6) + ' ' + f(cy) + ' L' + (g.x + g.w) + ' ' + (g.y + g.h - 6) + ' Q' + f(cx) + ' ' + (g.y + g.h + 8) + ' ' + g.x + ' ' + (g.y + g.h - 6) + ' L' + (g.x + 6) + ' ' + f(cy) + ' Z"/>'
        : '<rect x="' + g.x + '" y="' + g.y + '" width="' + g.w + '" height="' + g.h + '" rx="' + (tp.rayo ? 2 : 4) + '"/>';
      s += '<g fill="' + borde + '" stroke="' + (tp.fondo === '#2B3440' ? '#8A93A0' : borde) + '" stroke-width="6" stroke-linejoin="round">' + caja + colaR + '</g>';
      s += '<g fill="' + fondo + '">' + caja + colaR + '</g>';
      s += textoSVG(g, tp, cx, cy, g.w * 0.86);
    }
    s += '</g>';
    if (sel) {
      s += '<rect x="' + (g.x - 6) + '" y="' + (g.y - 6) + '" width="' + (g.w + 12) + '" height="' + (g.h + 12) + '" fill="none" stroke="#D6B160" stroke-width="3" stroke-dasharray="8 6" pointer-events="none"/>';
      s += '<rect data-h="tam" x="' + (g.x + g.w - 5) + '" y="' + (g.y + g.h - 5) + '" width="22" height="22" fill="#D6B160" stroke="#17181B" stroke-width="2" style="cursor:nwse-resize"/>';
      if (tp.cola && g.tx != null) s += '<circle data-h="cola" cx="' + g.tx + '" cy="' + g.ty + '" r="13" fill="#D6B160" stroke="#17181B" stroke-width="2" style="cursor:crosshair"/>';
    }
    return s;
  }

  /* ---------- Página ---------- */
  function pagina(pag, op) {
    op = op || {};
    var sel = op.sel || {}, s = '', defs = '';
    var fondo = op.modo === 'final' ? '#FFFFFF' : '#FFFFFF';
    s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="' + fondo + '" data-k="fondo"/>';
    (pag.paneles || []).forEach(function (p, i) {
      var cid = 'c' + (op.prefijo || '') + p.id;
      defs += '<clipPath id="' + cid + '"><rect x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h + '"/></clipPath>';
      s += '<g data-k="panel" data-id="' + p.id + '">';
      s += '<rect x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h + '" fill="' + (p.imagen ? '#FFF' : '#F7F5EF') + '"/>';
      s += '<g clip-path="url(#' + cid + ')">';
      if (p.imagen) s += '<image href="' + p.imagen + '" x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h + '" preserveAspectRatio="xMidYMid slice"/>';
      if (!p.imagen || op.modo !== 'final') {
        if (!p.imagen && op.guias !== false) {
          // Línea de horizonte como guía de cámara: alta en picado, baja en contrapicado.
          var hz = p.y + p.h * (p.horizonte != null ? p.horizonte : 0.62);
          s += '<line x1="' + p.x + '" y1="' + f(hz) + '" x2="' + (p.x + p.w) + '" y2="' + f(hz) + '" stroke="#C9C3B4" stroke-width="2" stroke-dasharray="12 10"/>';
        }
        if (!p.imagen) (p.maniquies || []).forEach(function (d) { s += maniqui(d, p, sel.tipo === 'maniqui' && sel.id === d.id); });
      }
      s += '</g>';
      s += '<rect x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h + '" fill="none" stroke="#111" stroke-width="5"/>';
      if (op.etiquetas !== false && op.modo !== 'final') {
        s += '<text x="' + (p.x + 12) + '" y="' + (p.y + 30) + '" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="600" fill="#7A7468">' + (i + 1) + (p.plano ? ' · ' + esc(abreviar(p.plano)) : '') + '</text>';
      }
      s += '</g>';
      if (sel.tipo === 'panel' && sel.id === p.id) {
        s += '<rect x="' + (p.x - 4) + '" y="' + (p.y - 4) + '" width="' + (p.w + 8) + '" height="' + (p.h + 8) + '" fill="none" stroke="#D6B160" stroke-width="6" pointer-events="none"/>';
        s += '<rect data-h="esquina" x="' + (p.x + p.w - 14) + '" y="' + (p.y + p.h - 14) + '" width="28" height="28" fill="#D6B160" stroke="#17181B" stroke-width="2" style="cursor:nwse-resize"/>';
      }
    });
    (pag.globos || []).forEach(function (g) { s += globo(g, sel.tipo === 'globo' && sel.id === g.id); });
    var estilo = op.fuentes ? '<style>' + op.fuentes + '</style>' : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' + W + ' ' + H + '"' +
      (op.ancho ? ' width="' + op.ancho + '" height="' + Math.round(op.ancho * 1.5) + '"' : '') + '>' + estilo + '<defs>' + defs + '</defs>' + s + '</svg>';
  }
  function abreviar(p) {
    return ({ 'Gran plano general': 'GPG', 'Plano general': 'PG', 'Plano americano': 'PA', 'Plano medio': 'PM', 'Plano medio corto': 'PMC', 'Primer plano': 'PP', 'Primerísimo / detalle': 'PPP / detalle' })[p] || p;
  }

  window.CineIADibujo = { W: W, H: H, POSES: POSES, TIPOS: TIPOS, pagina: pagina, abreviar: abreviar, esc: esc };
})();
