# Mapa de la app

CineIA Studio, estado al 1 de diciembre de 2026, leído en el repositorio `disCarlosBustos/cineia-studio` (commit d51e2a0) y en los documentos del proyecto.

## Qué hay

| Pieza | Ruta | Qué hace hoy |
|---|---|---|
| Página de presentación | `index.html` | Método, cinco Espacios, obra de ejemplo, biblioteca. Dos botones llevan al libro y un enlace al cómic. |
| El libro | `studio/` | Tapa, cinco portadas animadas (Preproducción, Producción, Postproducción, Evaluación, Distribución) e interior. Solo Preproducción tiene contenido (secciones 01 a 08, con 06 a 08 de muestra). |
| Piloto 01 | `studio/piloto01/` | Las 25 secciones llenas con «El bosque cambia». Congelado. |
| Módulo de cómic | `comic/` | Siete fases con compuertas (`config.js`), mesa de composición, maniquíes, globos, Editor con doce principios, prompts, llave de Gemini, PDF del boceto y PDF final. |
| Versión 1 | `v1/` | Respaldo congelado de todo lo anterior. No se toca. |
| Imágenes y scripts | `assets/` | 50 imágenes, el intérprete `dc-mini.js`, `portada3d.js`, `pasos.js`, `vinetas.js`. |

## Qué se repite

- Tres cabeceras con tres marcas y tres formas de entrar: «Abrir la app», «Entrar a CineIA Studio» y «Cómic». El alumno no sabe si son una o tres aplicaciones.
- Las siete fases del cómic (`config.js`) y los cinco Espacios del libro describen el mismo flujo con otros nombres.
- La llave de Gemini vive solo en el cómic; el libro no la conoce.
- Cada módulo guarda su propio estado (IndexedDB del cómic, nada en el libro). No existe un proyecto único.

## Qué sobra

- Botones de acción de muestra en las secciones 06 a 08 del libro, que no hacen nada.
- «En construcción» en los Espacios II a V y «Videolección [POR GRABAR]» en las cinco portadas.
- El enlace «El libro» dentro del cómic y la marca del cómic, que sacan al usuario de lo que hace.

## Qué falta de tecnología

| Falta | Solución elegida | Dónde se evaluó |
|---|---|---|
| Voz sin servidor ni llave | Web Speech API del navegador (reconocimiento y síntesis) | `app/voz.js` |
| Entrevistador sin modelo de lenguaje | Guion de preguntas con las reglas de dirección y propuestas por reglas | `app/guion.js`, `app/motor.js` |
| Compuerta que bloquea el avance | Una compuerta por etapa; no se pasa sin resolverla | `app/entrevista.js` |
| Un solo proyecto | Estado único en el navegador, exportable como `.json`, que el cómic puede leer | `app/estado.js` |
| Llave y generación de imagen | Campo de llave, una generación y panel de miniaturas | `app/nivel2.js` |
| Captura de cara | MediaPipe Face Landmarker en el navegador | `lab/` |
| Traza de decisiones | Cada propuesta guarda qué hizo el usuario (aceptó, cambió) | `app/estado.js` |
| Cobro y servidor de Claude | Solo diseño, no se construye | `docs/diseno-nivel-3.md` |
