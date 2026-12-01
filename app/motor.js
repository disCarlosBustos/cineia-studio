/* motor.js · reglas de dirección convertidas en cálculo. Sin modelo de lenguaje.
 * Fuente: instrucciones de producción generativa y reglas de puesta en escena (ver docs/lo-aprendido.md). */
(function () {
  'use strict';
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function tiene(texto, palabras) { var n = ' ' + norm(texto) + ' '; return palabras.some(function (p) { return n.indexOf(norm(p)) >= 0; }); }
  function escalon(maxPantalla) { var e = [5, 10, 15]; for (var i = 0; i < e.length; i++) if (e[i] > maxPantalla) return e[i]; return 15; }

  var HORAS = [
    { id: 'amanecer', nombre: 'amanecer', pal: ['amanecer', 'alba', 'madrugada', 'primera luz'],
      es: 'Sol bajo y rasante desde el lado de la casa; sombras frías, primer oro en lo alto.',
      en: 'low raking sun from the {casa} side of the frame, cold blue shadows, first gold light on the highest points', lado: 'casa' },
    { id: 'manana', nombre: 'mañana', pal: ['mañana', 'manana', 'media mañana', 'temprano'],
      es: 'Sol alto, un poco del lado de la casa; luz filtrada y verdes húmedos.',
      en: 'high sun slightly from the {casa} side, filtered soft light, damp saturated greens', lado: 'casa' },
    { id: 'mediodia', nombre: 'mediodía', pal: ['mediodia', 'mediodía', 'medio dia', 'sol alto'],
      es: 'Sol alto y duro, sombras cortas, poco contraste de color.',
      en: 'harsh overhead sun, short shadows, low color contrast', lado: 'arriba' },
    { id: 'tarde', nombre: 'tarde', pal: ['tarde'],
      es: 'Luz cálida y lateral desde el lado opuesto a la casa; sombras largas.',
      en: 'warm side light from the {opuesto} side, long shadows', lado: 'opuesto' },
    { id: 'atardecer', nombre: 'atardecer', pal: ['atardecer', 'puesta de sol', 'crepusculo', 'crepúsculo', 'anochecer'],
      es: 'Sol bajo del lado opuesto a la casa; naranja y rojo; borde dorado en el perfil del personaje.',
      en: 'low orange-red sun from the {opuesto} side, a thin golden rim light along the character\'s outline', lado: 'opuesto' },
    { id: 'noche', nombre: 'noche', pal: ['noche', 'luna', 'nocturno'],
      es: 'Luz de luna fría y débil; azul plateado y negros profundos.',
      en: 'weak cold moonlight, silver-blue tones, deep blacks', lado: 'arriba' },
    { id: 'lluvia', nombre: 'tarde de lluvia', pal: ['lluvia', 'llueve', 'nublado', 'tormenta'],
      es: 'Cielo cubierto, sin dirección; grises verdosos y contraste bajo.',
      en: 'overcast sky, no light direction, grey-green tones, low contrast', lado: 'ninguno' },
    { id: 'fuego', nombre: 'noche de fuego', pal: ['fuego', 'incendio', 'llamas'],
      es: 'Naranja que sube desde el fondo del cuadro, humo gris rojizo, sin azul de luna.',
      en: 'orange firelight rising from the far background, grey-red smoke, no blue moonlight', lado: 'fondo' }
  ];
  function horaPorTexto(t) { for (var i = 0; i < HORAS.length; i++) if (tiene(t, HORAS[i].pal)) return HORAS[i]; return null; }
  function horasEnTexto(t) { return HORAS.filter(function (h) { return tiene(t, h.pal); }); }

  var TIPOS = [
    { id: 'establecer', nombre: 'establecer el mundo', pal: ['establecer', 'mundo', 'panorama', 'paisaje', 'presentar el lugar'] },
    { id: 'recorrido', nombre: 'recorrido', pal: ['recorrido', 'camina', 'camino', 'sale', 'vuelve', 'viaje', 'baja', 'sube', 'corre', 'recorre'] },
    { id: 'reaccion', nombre: 'reacción o gesto', pal: ['reaccion', 'reacción', 'gesto', 'actuacion', 'actuación', 'emocion', 'emoción', 'mira'] },
    { id: 'descubrimiento', nombre: 'descubrimiento', pal: ['descubrimiento', 'descubre', 've algo', 'encuentra', 'primera vez'] },
    { id: 'detalle', nombre: 'detalle que carga un dato', pal: ['detalle', 'dato', 'objeto', 'huella', 'pista'] },
    { id: 'amenaza', nombre: 'llegada de lo que cambia', pal: ['amenaza', 'llegada', 'llega', 'peligro', 'cambio', 'cambia'] },
    { id: 'tiempo', nombre: 'paso del tiempo', pal: ['tiempo', 'noche', 'duerme', 'dormir', 'dia siguiente', 'día siguiente', 'pasa el tiempo'] }
  ];
  function tipoPorTexto(t) { for (var i = 0; i < TIPOS.length; i++) if (tiene(t, TIPOS[i].pal)) return TIPOS[i]; return null; }

  var OJOS = [
    { id: 'lento', es: 'parpadeo lento (confianza, sin amenaza)', en: 'one slow full blink, the eyelids close and reopen gently over about three seconds', pal: ['parpadeo lento', 'confianza'] },
    { id: 'enfoque', es: 'enfoque (lee algo lejano)', en: 'the upper eyelid trembles slightly as the eyes focus on something far away', pal: ['enfoque', 'enfoca', 'lee algo'] },
    { id: 'reojo', es: 'mirada de reojo (vigilancia)', en: 'only the eyes move to one side and back, the head stays still', pal: ['reojo', 'vigila'] },
    { id: 'fijo', es: 'ojo que no parpadea (alerta o terror)', en: 'the eyes stay open and fixed, with no blink', pal: ['no parpadea', 'fijo', 'alerta'] }
  ];

  var PROHIB_ANIMAL = 'Absolutely no bipedal posture: {el} is on four legs the whole time, animal anatomy only, never standing upright on hind legs, never a human posture, no hands, no clothing, no held props. {su} back and shoulders keep their shape as breathing happens; no part of the body swells or bulges. Only the animals listed in this shot appear in the frame. No humans anywhere, no human figures, no silhouettes of people, no human-made objects. No text, no signs, no logos.';
  var PROHIB_PERSONA = 'The character keeps exactly the same face, hair, clothing and proportions as in every other shot. Only the characters listed in this shot appear in the frame. Hands and fingers keep a natural count and shape. No text, no signs, no logos, no subtitles. No sudden changes of costume, age or hair between the start and the end of the shot.';
  var PROHIB_OBJETO = 'The object keeps exactly the same shape, material and color throughout the shot. Only the objects listed in this shot appear. No text, no signs, no logos.';

  function lados(casa) { return casa === 'derecha' ? { casa: 'right', opuesto: 'left', salida: 'D→I', regreso: 'I→D' } : { casa: 'left', opuesto: 'right', salida: 'I→D', regreso: 'D→I' }; }
  function ladoEs(casa) { return casa === 'derecha' ? 'derecha' : 'izquierda'; }
  function opuestoEs(casa) { return casa === 'derecha' ? 'izquierda' : 'derecha'; }

  function partir(texto) {
    /* una sola acción por plano: detecta conectores de secuencia */
    var p = String(texto || '').split(/\s*(?:,?\s+y luego\s+|,?\s+luego\s+|,?\s+despu[eé]s\s+|,?\s+y despu[eé]s\s+|,?\s+para luego\s+|,?\s+y entonces\s+|;\s+)/i).map(function (x) { return x.trim(); }).filter(Boolean);
    return p.length ? p : [String(texto || '')];
  }

  /* Cada propuesta de acción devuelve uno o varios planos */
  function planear(a, est) {
    var R = est.resp, casa = (R.casa || 'izquierda'), L = lados(casa);
    var hora = HORAS.filter(function (h) { return h.id === a.hora; })[0] || HORAS[1];
    var tipo = a.tipo || 'recorrido';
    var pers = est.ficha || { nombre: 'the character', tipo: 'persona', rasgos: '', marca: '' };
    var el = pers.tipo === 'animal' ? 'he' : 'the character', su = pers.tipo === 'animal' ? 'His' : 'The character\'s';
    var prohib = (pers.tipo === 'animal' ? PROHIB_ANIMAL : pers.tipo === 'objeto' ? PROHIB_OBJETO : PROHIB_PERSONA).replace('{el}', el).replace('{su}', su);
    var luzEn = hora.en.replace('{casa}', L.casa).replace('{opuesto}', L.opuesto);
    var partes = partir(a.texto);
    var ojo = OJOS.filter(function (o) { return o.id === a.ojo; })[0] || null;
    var planos = [];
    function plano(o) {
      var max = o.pantalla[1];
      var gen = o.gen || escalon(max);
      var p = {
        n: 0, accion: a.id, texto: o.texto, lugar: a.lugar, hora: hora.nombre, tipo: tipo,
        escala: o.escala, escalaEn: o.escalaEn, pantalla: o.pantalla, generar: gen,
        colocacion: o.colocacion, colocacionEn: o.colocacionEn, estadoIni: o.ini, estadoFin: o.fin,
        luz: hora.es, luzEn: luzEn, marco: o.marco || 'Marco con elementos del mundo (troncos, raíces, follaje que cierra arriba); geometría recta.',
        marcoEn: o.marcoEn || 'framed by elements of the world (tree trunks, roots, foliage closing the top of the frame); dominant geometry is straight horizontals and verticals',
        quietud: o.quietud || 'El personaje se queda quieto mientras algo pequeño sigue moviéndose al borde del cuadro (hojas, polvo, humo o neblina).',
        sec: 'something small keeps moving at the edge of the frame (leaves, dust, smoke or mist) while the main body stays still',
        sonido: o.sonido || ''
      };
      p.prompt = armar(p, pers, prohib, a, est);
      planos.push(p);
    }
    var colSalida = casa === 'derecha' ? 'right' : 'left', colLlegada = casa === 'derecha' ? 'left' : 'right';
    var ini = a.ini || 'como termina el plano anterior', fin = a.fin || partes[partes.length - 1];

    if (tipo === 'descubrimiento') {
      var ojoTxt = ojo ? ojo.en : 'one slow blink';
      plano({ texto: 'Los ojos: algo llegó. ' + (ojo ? 'Gesto ocular: ' + ojo.es + '.' : ''), escala: 'acercamiento a los ojos', escalaEn: 'extreme close-up on the eyes', pantalla: [4, 6],
        colocacion: 'Los ojos llenan el cuadro; la mirada apunta hacia donde está lo que descubre.', colocacionEn: 'the eyes fill the frame, the gaze points toward what is about to be seen',
        ini: 'ojos quietos, al frente', fin: 'ojos fijos en lo que llegó', quietud: 'Solo se mueven las orejas o el párpado; el resto está quieto.' });
      plano({ texto: 'Lo que ve: ' + fin, escala: 'plano general, subjetivo a la altura de sus ojos', escalaEn: 'wide point-of-view shot at the character\'s eye level', pantalla: [6, 9],
        colocacion: 'La cosa descubierta ocupa el tercio ' + (a.lado === 'salir' ? ladoEs(casa === 'izquierda' ? 'derecha' : 'izquierda') : opuestoEs(casa)) + '; el resto del cuadro es aire.', colocacionEn: 'the discovered thing sits in the ' + L.opuesto + ' third of the frame, the rest is open space',
        ini: 'el cuadro vacío de lo descubierto', fin: fin });
      plano({ texto: 'Los ojos de nuevo, para ver cómo lo interpretó.', escala: 'acercamiento a los ojos', escalaEn: 'extreme close-up on the eyes', pantalla: [4, 6],
        colocacion: 'Mismo encuadre que el primer plano de ojos.', colocacionEn: 'same framing as the first eye shot',
        ini: 'ojos fijos', fin: ojo ? ojo.es : 'un solo gesto ocular que muestre qué significa para él' });
    } else if (tipo === 'tiempo') {
      plano({ texto: 'Los ojos se cierran despacio, a lo largo de unos tres segundos.', escala: 'primer plano de los ojos', escalaEn: 'close-up on the eyes', pantalla: [3, 4], gen: 5,
        colocacion: 'Ojos al centro del cuadro.', colocacionEn: 'eyes centered in the frame', ini: 'ojos abiertos', fin: 'ojos cerrados' });
      plano({ texto: 'Negro, de uno a dos segundos. Se monta en el editor; no se genera.', escala: 'negro', escalaEn: 'black', pantalla: [1, 2], gen: 0,
        colocacion: 'Sin imagen.', colocacionEn: 'black screen', ini: 'negro', fin: 'negro' });
      plano({ texto: 'Los ojos se abren. Es siempre otra hora: ' + hora.nombre + '.', escala: 'primer plano de los ojos', escalaEn: 'close-up on the eyes', pantalla: [4, 6],
        colocacion: 'Mismo encuadre que el primer plano.', colocacionEn: 'same framing as the first shot', ini: 'ojos cerrados', fin: 'ojos abiertos con la luz de ' + hora.nombre });
    } else if (tipo === 'recorrido') {
      var sale = a.lado !== 'volver';
      partes.forEach(function (t, i) {
        plano({ texto: t, escala: 'plano general (tramo fijo del recorrido)', escalaEn: 'wide shot of one fixed stretch of the path', pantalla: [6, 9],
          colocacion: sale ? 'Sale: personaje en el tercio de la ' + ladoEs(casa) + ', con aire por delante hacia la ' + opuestoEs(casa) + '. Dirección ' + L.salida + '.' : 'Vuelve: personaje en el tercio de la ' + opuestoEs(casa) + ', con aire por delante hacia la ' + ladoEs(casa) + '. Dirección ' + L.regreso + '.',
          colocacionEn: sale ? 'he walks from the ' + L.casa + ' side of the frame toward the ' + L.opuesto + ' side; placed in the ' + L.casa + ' third with open space ahead of the character on the ' + L.opuesto
            : 'walks uphill from the ' + L.opuesto + ' side of the frame toward the ' + L.casa + ' side; placed in the ' + L.opuesto + ' third with open space ahead on the ' + L.casa,
          ini: i === 0 ? ini : 'donde terminó el plano anterior', fin: t });
      });
    } else if (tipo === 'amenaza') {
      plano({ texto: fin, escala: 'plano general sobre el hombro', escalaEn: 'wide over-the-shoulder shot looking toward the horizon', pantalla: [6, 9],
        colocacion: 'Personaje de espaldas en el borde ' + ladoEs(casa) + '; lo que llega aparece al fondo, en el horizonte, y crece hacia la cámara. Eje de profundidad, no lateral.',
        colocacionEn: 'the character seen from behind at the ' + L.casa + ' edge; the arriving threat appears far away on the horizon in the center and grows toward the camera; motion is in depth, not sideways',
        ini: 'horizonte limpio', fin: fin, marco: 'Diagonales dominantes: la pérdida de control se dice con oblicuas.', marcoEn: 'dominant geometry is diagonal, suggesting loss of control' });
    } else if (tipo === 'detalle') {
      plano({ texto: fin, escala: 'plano de detalle', escalaEn: 'tight detail shot', pantalla: [2, 3],
        colocacion: 'El objeto llena el cuadro; el personaje aparece en el borde.', colocacionEn: 'the object fills the frame, with the character at the edge of the frame (every shot needs at least one character)',
        ini: 'el objeto en su sitio', fin: fin });
    } else if (tipo === 'establecer') {
      plano({ texto: fin, escala: 'gran plano general', escalaEn: 'extreme wide shot', pantalla: [8, 12],
        colocacion: 'El personaje pequeño en el tercio de la ' + ladoEs(casa) + '; el mundo ocupa el cuadro. Hay que tiempo para encontrarlo.',
        colocacionEn: 'the character is small in the ' + L.casa + ' third of the frame, the world fills the frame', ini: ini, fin: fin });
    } else { /* reacción o gesto */
      plano({ texto: fin, escala: 'primer plano con actuación', escalaEn: 'close-up on the face', pantalla: [5, 8],
        colocacion: 'Rostro en el tercio de la ' + ladoEs(casa) + ', mirando hacia el lado de lo que mira.', colocacionEn: 'face in the ' + L.casa + ' third, looking toward what it looks at',
        ini: ini, fin: ojo ? ojo.es : fin });
    }
    return planos;
  }

  function armar(p, pers, prohib, a, est) {
    var rasgos = (pers.rasgos || '') + (pers.marca ? '; distinguishing mark: ' + pers.marca : '');
    var lug = (est.lugares || []).filter(function (l) { return norm(l.nombre) === norm(a.lugar); })[0];
    var s = [];
    s.push('1. Camera: ' + p.escalaEn + '. The camera is fixed and does not move.');
    s.push('2. Frame: ' + p.marcoEn + '.');
    s.push('3. Light (continuity light, hour: ' + p.hora + '): ' + p.luzEn + '.');
    s.push('4. Placement: ' + p.colocacionEn + '.' + (lug ? ' Place: ' + lug.nombre + ' (' + lug.enEs + ').' : (a.lugar ? ' Place: ' + a.lugar + '.' : '')));
    s.push('5. Action (one single action, about ' + Math.round((p.pantalla[0] + p.pantalla[1]) / 2) + ' seconds on screen, generated ' + p.generar + ' s): ' + String(p.texto).replace(/[.\s]*$/, '') + '. Start state: ' + p.estadoIni + '. End state: ' + String(p.estadoFin).replace(/[.\s]*$/, '') + '.');
    s.push('6. What stays still and what keeps moving: ' + p.sec + '.');
    s.push('7. Character (repeat in every shot, the shot text overrides the character sheet): ' + (pers.nombre || 'the character') + (rasgos ? ', ' + rasgos : '') + '. ' + prohib);
    if (a.nota) s.push('Author note: ' + a.nota);
    return s.join('\n');
  }

  /* Cambios que el usuario dice al responder «le cambio algo» */
  function aplicarCambio(a, texto) {
    var hechos = [], t = norm(texto);
    var h = horaPorTexto(texto); if (h && h.id !== a.hora && /(hora|de noche|de dia|al |en la |por la |amanec|atardec|noche|tarde|manana|mediodia|lluvia|fuego)/.test(t)) { a.hora = h.id; hechos.push('la hora pasa a ' + h.nombre); }
    var ty = tipoPorTexto(texto); if (ty && /(tipo|momento|descubr|detalle|reaccion|gesto|establec|amenaza|tiempo)/.test(t) && ty.id !== a.tipo) { a.tipo = ty.id; hechos.push('el tipo de momento pasa a «' + ty.nombre + '»'); }
    var seg = t.match(/(\d{1,2})\s*(s|seg|segundos)\b/); if (seg) { a.pantallaMax = Math.min(15, +seg[1]); hechos.push('la duración en pantalla pasa a ' + a.pantallaMax + ' s'); }
    if (/mas largo|mas tiempo|alarg/.test(t)) { a.factor = 1.35; hechos.push('el plano dura más'); }
    if (/mas corto|menos tiempo|acort/.test(t)) { a.factor = 0.7; hechos.push('el plano dura menos'); }
    if (/\bvuelve\b|\bregres/.test(t)) { a.lado = 'volver'; hechos.push('el recorrido es de regreso'); }
    if (/\bsale\b|\bsalida\b/.test(t)) { a.lado = 'salir'; hechos.push('el recorrido es de salida'); }
    OJOS.forEach(function (o) { if (tiene(texto, o.pal)) { a.ojo = o.id; hechos.push('el gesto ocular es ' + o.es); } });
    if (!hechos.length) { a.nota = (a.nota ? a.nota + ' ' : '') + texto; hechos.push('guardé tu cambio como nota del autor y quedó en el prompt'); }
    return hechos;
  }

  function ajustarDuraciones(planos, a) {
    planos.forEach(function (p) {
      if (a.pantallaMax) { p.pantalla = [Math.max(1, Math.min(p.pantalla[0], a.pantallaMax)), a.pantallaMax]; if (p.generar) p.generar = escalon(a.pantallaMax); }
      else if (a.factor) { p.pantalla = [Math.max(1, Math.round(p.pantalla[0] * a.factor)), Math.min(15, Math.round(p.pantalla[1] * a.factor))]; if (p.generar) p.generar = escalon(p.pantalla[1]); }
    });
    return planos;
  }

  window.CIA = window.CIA || {};
  CIA.motor = { norm: norm, tiene: tiene, escalon: escalon, HORAS: HORAS, TIPOS: TIPOS, OJOS: OJOS, horaPorTexto: horaPorTexto, horasEnTexto: horasEnTexto, tipoPorTexto: tipoPorTexto,
    lados: lados, ladoEs: ladoEs, opuestoEs: opuestoEs, planear: planear, aplicarCambio: aplicarCambio, ajustarDuraciones: ajustarDuraciones, partir: partir,
    PROHIB: { animal: PROHIB_ANIMAL, persona: PROHIB_PERSONA, objeto: PROHIB_OBJETO } };
})();
