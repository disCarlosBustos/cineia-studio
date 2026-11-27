/* config.js · Módulo de cómic de CineIA Studio
 * Todo lo que cambia con el tiempo vive aquí: modelos, precios, enlaces y fases.
 * Se edita a mano cuando Google cambie nombres o precios. Revisado el 26 de noviembre de 2026.
 */
window.CineIAComicConfig = {
  revisado: '26 de noviembre de 2026',

  modelos: {
    // Texto: Editor, auditorías y prueba de comprensión. Gratis en la capa gratuita de la API de Gemini.
    texto: 'gemini-flash-latest',
    // Imagen: no tiene capa gratuita en la API; pide facturación activa.
    imagen: 'gemini-3.1-flash-image',
    imagenEconomica: 'gemini-3.1-flash-lite-image',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/'
  },

  costos: {
    texto: 'Gratis en la capa gratuita de la API (con límite de solicitudes por minuto y por día).',
    imagen: 'Gemini 3.1 Flash Image: alrededor de 0.067 USD por imagen a 1K y 0.10 USD a 2K.',
    comic16: 'Un cómic de 16 páginas, ilustrado viñeta por viñeta con algunos reintentos: alrededor de 2 a 3 USD (40 a 60 pesos).',
    sinLlave: 'Sin llave el módulo funciona completo: genera los prompts y tú los pegas en la app gratuita de Gemini o en ChatGPT, que dan algunas imágenes al día sin pagar.'
  },

  enlaces: {
    llave: 'https://aistudio.google.com/apikey',
    gemini: 'https://gemini.google.com/app',
    chatgpt: 'https://chatgpt.com/',
    precios: 'https://ai.google.dev/gemini-api/docs/pricing',
    libro: '../studio/'
  },

  // El flujo completo de la obra. El módulo de cómic es la fase 3.
  fases: [
    { id: 'entrevista', libro: '../studio/#pre-01', n: 1, nombre: 'Entrevista', que: 'El guía conversa contigo y recoge la intención: qué quieres que sienta quien mira.',
      compuerta: 'Idea', pregunta: 'Cuéntame esta historia en tres frases, como si se la contaras a un amigo. Luego dime qué crees que quiere que sienta quien la vea.' },
    { id: 'argumento', libro: '../studio/#pre-03', n: 2, nombre: 'Argumento y letra', que: 'La historia en prosa y la letra de la canción, que ordena los bloques.',
      compuerta: 'Letra', pregunta: 'Lee esta letra sin contexto. ¿De qué trata? ¿Quién habla y a quién? ¿Qué cambia entre el principio y el final?' },
    { id: 'comic', libro: '../studio/#pre-05', n: 3, nombre: 'Cómic', que: 'El Editor arma el boceto con las viñetas; tú ajustas, ilustras y pruebas si se entiende.',
      compuerta: 'Primer lector', pregunta: '' },
    { id: 'literario', libro: '../studio/#pre-04', n: 4, nombre: 'Guion literario y canción', que: 'Con el cómic probado se escribe el guion literario definitivo y se produce la canción.',
      compuerta: 'Continuidad', pregunta: 'Compara este guion con el cómic. ¿Hay escenas que cambiaron de sentido, personajes que aparecen sin presentarse o saltos de tiempo que no se explican?' },
    { id: 'animatic', libro: '../studio/#pre-07', n: 5, nombre: 'Animatic', que: 'El cómic y la canción se montan solos: cada viñeta dura lo que dura su verso.',
      compuerta: 'Ritmo', pregunta: 'Mira este animatic una sola vez. Dime el minuto exacto en que te perdiste y el minuto en que te aburriste. No me digas lo que te gustó.' },
    { id: 'tecnico', libro: '../studio/#pre-09', n: 6, nombre: 'Guion técnico y storyboard', que: 'Las viñetas pasan a cuadro de 16:9, con plano, lente, duración y movimiento.',
      compuerta: 'Producción', pregunta: 'Eres productor. Revisa este storyboard y dime qué planos son caros o imposibles con video generativo, cuáles se pueden fusionar y cuántos segundos de video hay que generar en total.' },
    { id: 'produccion', libro: '../studio/#pro', n: 7, nombre: 'Producción', que: 'Se genera el video toma por toma, se monta y se mezcla con la canción.', compuerta: '', pregunta: '' }
  ],

  estilos: [
    { id: 'europeo', nombre: 'Línea clara y color plano', en: 'European ligne claire comic art, clean ink outlines, flat colors, soft shading' },
    { id: 'americano', nombre: 'Cómic americano en tinta', en: 'American comic book art, bold ink, dramatic blacks, rich colors' },
    { id: 'manga', nombre: 'Manga en blanco y negro', en: 'black and white manga art, screentones, expressive linework' },
    { id: 'acuarela', nombre: 'Acuarela de libro ilustrado', en: 'watercolor picture-book illustration, soft edges, paper texture' },
    { id: 'grabado', nombre: 'Grabado en sepia', en: 'sepia engraving style illustration, cross-hatching, aged paper' }
  ]
};
