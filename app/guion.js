/* guion.js · el entrevistador del nivel 1: preguntas, propuestas por reglas y compuertas.
 * Sin llave no hay modelo de lenguaje: el guion ordena las respuestas y propone con las reglas de dirección del proyecto. */
(function () {
  'use strict';
  var M = CIA.motor, norm = M.norm, tiene = M.tiene;
  function lista(t) { return String(t || '').split(/,|;|\sy\s|\n|\.\s/).map(function (x) { return x.replace(/^(el|la|los|las|un|una)\s+/i, function (m) { return m; }).trim(); }).filter(function (x) { return x.length > 1; }); }
  function frases(t) { return (String(t || '').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g) || []).map(function (x) { return x.trim(); }).filter(Boolean); }
  function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  var MARC_DESEO = ['quiere', 'necesita', 'busca', 'desea', 'sueña', 'suena', 'anhela', 'intenta', 'quiere volver', 'espera'];
  var MARC_CONFLICTO = ['pero', 'hasta que', 'aunque', 'sin embargo', 'impide', 'obstaculo', 'obstáculo', 'no puede', 'pierde', 'amenaza', 'miedo', 'solo', 'sola', 'abandon', 'peligro', 'fuego'];
  var MARC_FIN = ['al final', 'termina', 'por fin', 'finalmente', 'acaba', 'logra', 'descubre que', 'se va', 'regresa', 'entiende'];

  function analizarTexto(t) {
    var fr = frases(t), n = String(t || '').split(/\s+/).filter(Boolean).length;
    var nombres = {}; (String(t || '').match(/(?:[a-záéíóúñ,;:]\s+|\.\s+)([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,})/g) || []).forEach(function (m) { var w = m.replace(/^[^A-ZÁÉÍÓÚÑ]+/, ''); nombres[w] = (nombres[w] || 0) + 1; });
    var pers = Object.keys(nombres).filter(function (k) { return nombres[k] >= 2; }).slice(0, 5);
    var lugaresConocidos = ['cueva', 'bosque', 'selva', 'casa', 'rio', 'río', 'aguada', 'lago', 'mar', 'ciudad', 'calle', 'cuarto', 'cocina', 'escuela', 'montaña', 'montana', 'valle', 'roca', 'desierto', 'puente', 'plaza', 'taller', 'campo'];
    var lug = lugaresConocidos.filter(function (l) { return tiene(t, [' ' + l + ' ', ' ' + l + ',', ' ' + l + '.']); });
    var dialogos = (String(t || '').match(/^\s*[—\-–«"“]/gm) || []).length;
    return { palabras: n, frases: fr.length, personajes: pers, lugares: lug, horas: M.horasEnTexto(t).map(function (h) { return h.nombre; }),
      deseo: tiene(t, MARC_DESEO), conflicto: tiene(t, MARC_CONFLICTO), desenlace: tiene(t, MARC_FIN), dialogos: dialogos,
      primeras: fr.slice(0, 3).join(' ') };
  }

  function cjd(funcion, alternativas, evidencia, incertidumbre) { return { funcion: funcion, alternativas: alternativas, evidencia: evidencia, incertidumbre: incertidumbre }; }
  function tabla(filas) { return { tabla: filas }; }

  var ETAPAS = [
    { id: 'idea', nombre: 'Idea', intro: 'Empezamos por lo esencial: qué historia es y qué quieres que sienta quien la vea.',
      preguntas: [
        { id: 'historia', texto: 'Cuéntame tu historia en tres frases, como se la contarías a un amigo.' },
        { id: 'sentir', texto: '¿Qué quieres que sienta quien la vea al terminar?' },
        { id: 'forma', texto: '¿La obra tiene diálogo, tiene una canción o es sin palabras?', opciones: [
          { v: 'sinpalabras', et: 'Sin palabras', pal: ['sin palabras', 'mudo', 'silencio', 'sin dialogo', 'sin diálogo', 'ninguna', 'sin'] },
          { v: 'cancion', et: 'Con canción', pal: ['cancion', 'canción', 'letra', 'musica', 'música', 'canta'] },
          { v: 'dialogo', et: 'Con diálogo', pal: ['dialogo', 'diálogo', 'voces', 'habla', 'hablan', 'conversa'] }] },
        { id: 'minutos', texto: '¿Cuántos minutos debería durar, más o menos? Dime un número.', num: true }
      ],
      proponer: function (E) {
        var R = E.resp, an = analizarTexto(R.historia), fr = frases(R.historia), forma = R.forma || 'sinpalabras', min = parseFloat(String(R.minutos).replace(',', '.')) || 3;
        var f = [{ h: 'Tu historia, ordenada', t: fr.length >= 3 ? 'Planteamiento: ' + fr[0] + '\nConflicto: ' + fr[1] + '\nDesenlace: ' + fr.slice(2).join(' ') : fr.length ? 'Me diste ' + fr.length + (fr.length === 1 ? ' frase' : ' frases') + '. Para ordenarla necesito tres: planteamiento, conflicto y desenlace.' : 'Aún no hay historia.' },
          { h: 'Qué quieres que sienta quien la vea', t: cap(R.sentir) },
          { h: 'Lo que encontré en tu relato', t: 'Deseo del personaje: ' + (an.deseo ? 'aparece' : 'no lo encontré; recomiendo decir qué quiere o necesita') + '.\nConflicto u obstáculo: ' + (an.conflicto ? 'aparece' : 'no lo encontré; recomiendo decir qué se lo impide') + '.\nDesenlace: ' + (an.desenlace ? 'aparece' : 'no lo encontré; recomiendo decir cómo termina') + '.' }];
        var cons = forma === 'sinpalabras' ? 'Obra sin palabras: el primer plano es el diálogo. Un primer plano a 2 segundos es puntuación y a 6 es una línea de texto, así que los planos de actuación duran de 5 a 8 segundos. El sonido lleva la mitad de la información y el silencio dice ausencia.'
          : forma === 'cancion' ? 'Obra con canción: los versos ordenan los bloques y cada viñeta dura lo que dura su verso. La letra se trabaja antes del cómic.'
          : 'Obra con diálogo: cada línea necesita su tiempo exacto y primero se ensaya el cuerpo y después la cara. Recomiendo pasar por el laboratorio de actor.';
        f.push({ h: 'Qué cambia por la forma elegida', t: cons });
        f.push({ h: 'Presupuesto de pantalla', t: 'Para ' + min + ' minutos hay unos ' + Math.round(min * 60) + ' segundos finales. Con el factor de desperdicio 2 observado en producción, conviene presupuestar ' + Math.round(min * 120) + ' segundos de video generado.' });
        f.push({ h: 'Siguiente etapa', t: 'Antes de cualquier plano se fija el mundo: lugares, lado de la casa y de dónde llega lo que cambia la historia.' });
        return { titulo: 'Idea', secciones: f,
          cjd: cjd('Fijar qué cuenta la obra y para qué, antes de decidir cómo se ve.', 'Empezar por los personajes (descartado: sin conflicto claro el personaje no tiene motor); empezar por el estilo visual (descartado: decide lo que se ve antes de saber qué se cuenta).', 'Instrucciones de producción generativa, regla 2 y sección 3; Karel Reisz (1958) sobre legibilidad del plano.', 'Si tres frases bastan para la historia completa. Se comprueba al final con la compuerta del primer lector.') };
      },
      auditoria: 'Evalúa la idea de este audiovisual: dónde se cae la historia, qué le falta (deseo, obstáculo, desenlace) y si lo que quiere que sienta el espectador se sostiene con lo que se cuenta.' },

    { id: 'mundo', nombre: 'Mundo y set', intro: 'Ahora el mundo. Antes de cualquier plano se fijan los lugares y dónde está cada uno, para que no cambien entre generaciones.',
      preguntas: [
        { id: 'lugares', texto: '¿Dónde ocurre? Nómbrame de dos a seis lugares, separados por comas, y empieza por la casa o el punto de partida del personaje.' },
        { id: 'casa', texto: 'En la pantalla, ¿la casa queda a la izquierda o a la derecha? Recomiendo la izquierda: las salidas van en el sentido de la lectura.', opciones: [
          { v: 'izquierda', et: 'Izquierda', pal: ['izquierda', 'izquierdo'] }, { v: 'derecha', et: 'Derecha', pal: ['derecha', 'derecho'] }] },
        { id: 'amenaza', texto: '¿Qué llega o cambia el mundo y se ve primero en el horizonte? Si no hay nada así, dime «nada».' },
        { id: 'epoca', texto: '¿En qué estación o época del año ocurre? Si son varias, dímelas en orden.' }
      ],
      proponer: function (E) {
        var R = E.resp, L = lista(R.lugares).slice(0, 6), casa = R.casa || 'izquierda', opu = M.opuestoEs(casa), pos = [
          'arriba, en el tercio ' + (casa === 'izquierda' ? 'izquierdo' : 'derecho') + ', de tres cuartos para la cámara maestra', 'abajo, en la diagonal que baja desde la casa hacia la ' + opu,
          'al pie de la diagonal, hacia el centro y la ' + opu, 'más alto, hacia la ' + opu + ' del anterior', 'muy lejos, una franja en el horizonte, visible solo desde las alturas', 'al fondo del cuadro, donde baja el terreno'];
        var posEn = ['high in the ' + (casa === 'derecha' ? 'right' : 'left') + ' third of the frame, seen at a three-quarter angle', 'down the diagonal descending from the first place toward the ' + (opu === 'derecha' ? 'right' : 'left'),
          'at the foot of the diagonal, center-' + (opu === 'derecha' ? 'right' : 'left'), 'higher, further toward the ' + (opu === 'derecha' ? 'right' : 'left'), 'very far away, a thin band on the horizon', 'in the background where the ground drops away'];
        E.lugares = L.map(function (n, i) { return { nombre: n, es: pos[i] || pos[5], enEs: posEn[i] || posEn[5] }; });
        var nada = tiene(R.amenaza, ['nada', 'ninguna', 'no hay']);
        var secs = [{ h: 'Los lugares, siempre en el mismo sitio', tabla: [['Lugar', 'Dónde queda en el cuadro de la cámara maestra']].concat(E.lugares.map(function (l) { return [cap(l.nombre), l.es]; })) },
          { h: 'Cámara maestra', t: 'Una cámara fija, a la altura de la casa, mirando hacia donde baja el recorrido. Así la casa queda a la ' + casa + ' y todo lo demás cae a su lado sin que el espectador tenga que aprender la geografía.' },
          { h: 'Dos ejes que no se mezclan', t: 'Lo lateral es la vida del personaje: sale de la casa de ' + (casa === 'izquierda' ? 'izquierda a derecha' : 'derecha a izquierda') + ' y vuelve al revés. ' + (nada ? 'Lo que viene de afuera no aparece en tu historia.' : 'Lo que llega de afuera («' + R.amenaza + '») va en profundidad: aparece al fondo y crece hacia la cámara.') },
          { h: 'Época', t: cap(R.epoca) + '. Las señales de estación (lluvia, sequía, hojarasca, sonidos) deben coincidir en todos los planos de esa época.' },
          { h: 'Plates (fondos sin personaje)', t: 'Un fondo limpio por cada lugar y por cada hora, con la cámara fija. Se reutiliza en todos los planos de ese lugar. Son ' + E.lugares.length + ' lugares; las horas se fijan en la etapa de luz.' }];
        return { titulo: 'Mundo y set', secciones: secs,
          cjd: cjd('Congelar la geografía y la dirección de pantalla antes del primer plano.', 'Dejar que cada generación invente su fondo (descartado: causó 42 de las 57 observaciones al corte v7 de Balam); cámara móvil (descartado: el motor no obedece bien los movimientos de cámara).', 'Reglas de puesta en escena de Balam, secciones 1 y 2; estrategia del set del 29 de noviembre de 2026.', 'Si el generador respeta el lado del cuadro aun con un fondo fijo. Se prueba con un plano antes de generar la obra.') };
      },
      auditoria: 'Revisa el mundo de este audiovisual: si la geografía es coherente, si la dirección de pantalla se mantiene, si lo que llega de afuera está bien planteado y qué lugares faltan o sobran.' },

    { id: 'personajes', nombre: 'Personajes', intro: 'La identidad del personaje se fija una vez y se repite en cada plano. El motor rellena con sus propios supuestos todo lo que no se dice.',
      preguntas: [
        { id: 'nombre', texto: '¿Quién es tu protagonista? Dime su nombre y qué es: persona, animal u objeto.' },
        { id: 'rasgos', texto: 'Descríbelo en tres rasgos que nunca deben cambiar entre planos. Incluye su color exacto.' },
        { id: 'marca', texto: '¿Tiene una marca propia que lo haga reconocible aunque cambie la luz o la edad? Si no, dime «propón una».' },
        { id: 'nopuede', texto: '¿Qué no puede hacer? Por ejemplo hablar, llorar, ponerse de pie en dos patas.' },
        { id: 'crece', texto: '¿Cambia de edad o de tamaño durante la historia?', opciones: [
          { v: 'si', et: 'Sí', pal: ['si', 'sí', 'crece', 'cambia', 'envejece'] }, { v: 'no', et: 'No', pal: ['no', 'igual', 'nada'] }] }
      ],
      proponer: function (E) {
        var R = E.resp, t = norm(R.nombre), animal = tiene(t, ['animal', 'jaguar', 'perro', 'gato', 'tapir', 'oso', 'lobo', 'zorro', 'venado', 'ave', 'pajaro', 'caballo', 'cachorro', 'conejo', 'raton', 'leon', 'tigre', 'mono']);
        var objeto = !animal && tiene(t, ['objeto', 'robot', 'carro', 'coche', 'barco', 'cosa', 'lampara', 'juguete']);
        var tipo = animal ? 'animal' : objeto ? 'objeto' : 'persona';
        var nombre = String(R.nombre).split(/,|\s+es\s+|\s+un\s+|\s+una\s+/)[0].trim() || 'el personaje';
        var propone = tiene(R.marca, ['propon', 'propón', 'no', 'ninguna']);
        var marca = propone ? (tipo === 'animal' ? 'a small distinctive patch or split mark above the right eye' : tipo === 'persona' ? 'a small scar or distinctive accessory, always on the same side' : 'a distinctive dent or marking on the same side') : R.marca;
        E.ficha = { nombre: nombre, tipo: tipo, rasgos: R.rasgos, marca: marca, nopuede: R.nopuede, crece: R.crece === 'si' };
        var secs = [{ h: 'Ficha de identidad', tabla: [['Campo', 'Valor'], ['Nombre', nombre], ['Tipo', tipo], ['Tres rasgos fijos', R.rasgos], ['Marca propia', (propone ? 'Propuesta: ' : '') + marca], ['Lo que no puede hacer', R.nopuede], ['Cambia de edad o tamaño', R.crece === 'si' ? 'Sí' : 'No']] },
          { h: 'Cómo se repite', t: 'Esta ficha va completa en cada plano, porque el texto del plano manda sobre la ficha. El color se escribe siempre con su nombre exacto: en Balam el pelaje salía azul, amarillo o naranja según la generación.' },
          { h: 'Bloque de prohibiciones que se pega al final de cada plano', t: M.PROHIB[tipo].replace('{el}', tipo === 'animal' ? 'he' : 'the character').replace('{su}', 'His') }];
        if (R.crece === 'si') secs.push({ h: 'Cambio de tamaño', t: 'Para que se lea el crecimiento, recomiendo un objeto fijo del mundo como vara de medir (una piedra, una puerta) que aparezca antes y después, y la misma marca propia en todas las edades.' });
        secs.push({ h: 'Más de un personaje en cuadro', t: 'Si dos personajes comparten plano y el generador los confunde, se genera cada uno solo sobre fondo azul liso (el amarillo y el naranja pierden con el verde) y se juntan con llave de color en el editor.' });
        return { titulo: 'Personajes', secciones: secs,
          cjd: cjd('Fijar la identidad para que no cambie entre generaciones.', 'Dejar la ficha solo en la plataforma (descartado: guardar un campo no actualiza el otro y el texto del plano manda); describir solo con adjetivos (descartado: el motor tiende a lo tierno).', 'Instrucciones de producción generativa, reglas 1, 3 y 4 y principios 10 y 12; revisión del corte v7 de Balam.', 'Si la marca propia sobrevive a los cambios de luz y de edad. Se comprueba con una hoja modelo.') };
      },
      auditoria: 'Revisa la ficha de este personaje: si sus rasgos bastan para mantener la identidad entre planos, si la marca propia es distinguible y qué le falta para que no se confunda con otro.' },

    { id: 'luz', nombre: 'Luz', intro: 'La luz sigue la hora, y la hora queda fija por lugar. Eso evita que la luz cambie entre generaciones.',
      preguntas: [
        { id: 'horas', texto: '¿En qué momentos del día ocurre la historia? Nómbralos en orden: amanecer, mañana, mediodía, tarde, atardecer, noche, lluvia o fuego.' },
        { id: 'temperamento', texto: 'Si hubiera un solo momento donde la luz dejara de ser realista y siguiera el ánimo, ¿cuál sería? Si ninguno, dime «ninguno».' }
      ],
      proponer: function (E) {
        var R = E.resp, hs = M.horasEnTexto(R.horas); if (!hs.length) hs = [M.HORAS[1]];
        E.horas = hs.map(function (h) { return h.id; });
        var casa = E.resp.casa || 'izquierda', L = M.lados(casa);
        var ning = tiene(R.temperamento, ['ninguno', 'ninguna', 'nada', 'no']);
        var secs = [{ h: 'Luz por hora, con la casa a la ' + casa, tabla: [['Hora', 'Fuente y tonos']].concat(hs.map(function (h) { return [cap(h.nombre), h.es.replace('desde el lado de la casa', 'desde la ' + casa).replace('del lado opuesto a la casa', 'desde la ' + M.opuestoEs(casa)).replace('un poco del lado de la casa', 'un poco desde la ' + casa)]; })) },
          { h: 'Luz de continuidad y luz por temperamento', t: ning ? 'Toda la obra usa luz de continuidad: imita una fuente concreta. Los efectos se guardan para los puntos de giro, y tu obra no necesita ninguno.' : 'Luz de continuidad en toda la obra, salvo un único momento con luz por temperamento: ' + R.temperamento + '. Si todo es espectacular, nada lo es; por eso solo uno.' }];
        if (hs.some(function (h) { return h.id === 'noche' || h.id === 'fuego'; })) secs.push({ h: 'El paso de la noche', t: 'Recomiendo contarlo con los ojos: primer plano de los ojos que se cierran en unos tres segundos, negro de uno a dos segundos, ojos que se abren siempre a una hora nueva. Se usa como máximo tres veces; la tercera queda para el salto grande.' });
        return { titulo: 'Luz', secciones: secs,
          cjd: cjd('Que la luz obedezca la hora y no cambie entre planos.', 'Describir la luz por estado de ánimo en cada plano (descartado: cambia entre generaciones); una sola luz plana (descartado: no ayuda a leer el tiempo).', 'Composición de Fritz Lang y el reflector natural de Bitzer (1912); reglas de puesta en escena de Balam, sección 5.', 'Si el generador mantiene el lado del sol. Se verifica en cada plan con la compuerta de continuidad.') };
      },
      auditoria: 'Revisa el plan de luz de este audiovisual: si la luz sigue la hora, si la dirección de la fuente es coherente con la geografía y si el momento de luz por temperamento está justificado.' },

    { id: 'acciones', nombre: 'Acciones', accion: true, intro: 'Ahora las acciones, una por una. Cada una termina en uno o varios planos con encuadre, duración, luz y prompt.' },

    { id: 'sonido', nombre: 'Sonido y silencio', intro: 'El sonido afirma presencia y el silencio dice ausencia. Aquí se decide qué se oye y qué deja de oírse.',
      preguntas: [
        { id: 'oye', texto: '¿Qué se oye en cada lugar? Dime un sonido por lugar.' },
        { id: 'calla', texto: '¿Hay algún sonido que se oye al principio y deja de oírse en un momento clave? ¿Cuál y cuándo? Si no hay, dime «ninguno».' }
      ],
      proponer: function (E) {
        var R = E.resp, ning = tiene(R.calla, ['ninguno', 'ninguna', 'nada', 'no']);
        return { titulo: 'Sonido y silencio', secciones: [
          { h: 'Qué se oye', t: cap(R.oye) },
          { h: 'Lo que deja de oírse', t: ning ? 'Tu obra no usa un sonido que se apague. Recomiendo considerar uno: un sonido que se oyó al principio y deja de oírse mata a un personaje mejor que la imagen.' : cap(R.calla) + '. El silencio de ese momento se cuenta con dos planos iguales: el primero con el sonido dibujado en el aire y el segundo sin él.' },
          { h: 'Cierre', t: 'El último negro se deja en silencio. Cada plano lleva anotado su sonido para el montaje.' }],
          cjd: cjd('Dar al sonido el peso de la mitad de la información.', 'Música continua de fondo (descartado: cubre el silencio que dice ausencia).', 'Composición de Fritz Lang y reglas de puesta en escena de Balam, sección 7.', 'Si el sonido que se apaga se nota sin explicación. Se prueba con el primer lector.') };
      },
      auditoria: 'Revisa el diseño sonoro de este audiovisual: dónde el sonido afirma presencia, dónde el silencio dice ausencia y qué falta.' }
  ];

  var PREGUNTAS_ACCION = [
    { id: 'texto', texto: 'Cuéntame lo que pasa en esta acción. Una sola cosa por acción.' },
    { id: 'lugar', texto: '¿En qué lugar ocurre?', desde: 'lugares' },
    { id: 'hora', texto: '¿A qué hora?', desde: 'horas' },
    { id: 'tipo', texto: '¿Qué tipo de momento es?', opciones: M.TIPOS.map(function (t) { return { v: t.id, et: cap(t.nombre), pal: t.pal }; }) },
    { id: 'lado', texto: '¿Sale de casa o vuelve a ella?', solo: 'recorrido', opciones: [{ v: 'salir', et: 'Sale', pal: ['sale', 'salir', 'salida', 'va'] }, { v: 'volver', et: 'Vuelve', pal: ['vuelve', 'volver', 'regresa', 'regreso'] }] },
    { id: 'ojo', texto: '¿Qué gesto ocular tiene? Un solo gesto por plano.', solo: 'descubrimiento', opciones: M.OJOS.map(function (o) { return { v: o.id, et: o.es.split(' (')[0], pal: o.pal.concat([o.id]) }; }) },
    { id: 'estado', texto: 'Dime cómo empieza y cómo termina el personaje. Por ejemplo: empieza quieto, termina mirando a la derecha.' }
  ];

  window.CIA = window.CIA || {};
  CIA.guion = { ETAPAS: ETAPAS, PREGUNTAS_ACCION: PREGUNTAS_ACCION, analizarTexto: analizarTexto, lista: lista, cjd: cjd, cap: cap };
})();
