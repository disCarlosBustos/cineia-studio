# CineIA Studio

Taller de creación audiovisual con inteligencia artificial. De una idea a una obra que otros entienden.

Autor: Carlos Eduardo Bustos Hernández · Escuela de Diseño del Instituto Nacional de Bellas Artes (EDINBA).

## Qué hay aquí

| Ruta | Qué es |
|---|---|
| `index.html` | La app: una sola barra con Entrevista, Cómic, Libro, Laboratorio de actor, Niveles y llave, y Acerca. Guarda y abre el proyecto completo en un archivo. |
| `presentacion/` | La página de presentación anterior (método, los cinco Espacios, obra de ejemplo, biblioteca y origen), ahora dentro de «Acerca». |
| `app/` | Código de la app: `entrevista.js` (entrevistador sin modelo de lenguaje, con compuerta «¿Estás de acuerdo o le cambias algo?»), `motor.js` y `guion.js` (reglas de dirección del proyecto), `voz.js` (dictado y lectura en voz alta del navegador), `nivel2.js` (llave propia de Gemini u OpenAI, láminas y miniaturas), `estado.js` (proyecto en el navegador), `shell.js` (navegación). |
| `lab/` | Laboratorio de actor (prototipo): cámara web, rostro con MediaPipe Face Landmarker en el navegador, una toma por línea, repetir un segmento, comparar tomas, imitar el gesto de un clip y exportar los gestos con tiempos para Blender. |
| `docs/` | Mapa de la app, lo aprendido, evaluación de herramientas y diseño del nivel 3 (de pago, aún sin construir). |
| `v1/` | La versión anterior, congelada. |
| `studio/` | El libro de CineIA Studio: tapa, portadas de los cinco Espacios (Preproducción, Producción, Postproducción, Evaluación, Distribución) y el interior de cada uno. |
| `studio/piloto01/` | Prueba piloto 01 (19 de noviembre de 2026), congelada: las 25 secciones llenas con «El bosque cambia», con sus subtítulos (`bosque-cambia.srt`) y su lista de edición (`bosque-cambia.edl`). |
| `comic/` | Módulo de cómic (fase 3): mesa de composición con viñetas, maniquíes y globos que se mueven con el ratón; el Editor arma el primer boceto con las viñetas y explica cada decisión; prompts para copiar; llave opcional de Gemini; compuertas de auditoría; PDF del boceto con prompts y PDF final. |
| `comic/config.js` | Modelos, precios, enlaces y las siete fases con sus compuertas. Se edita aquí cuando Google cambie nombres o precios. |
| `assets/img/` | Imágenes: bocetos, láminas de escenario, hojas modelo y capas de las portadas. |
| `assets/js/dc-mini.js` | Intérprete mínimo de las plantillas del libro. |
| `assets/js/portada3d.js` | Relieve y animación de las portadas de capítulo. |
| `assets/js/pasos.js` | Contenido de cada sección del interior de los cinco capítulos. |
| `assets/js/vinetas.js` | Las 72 viñetas de «El bosque cambia», tomadas de la hoja de desglose. |

Es un sitio estático: no necesita instalar nada. Se publica con GitHub Pages desde la rama `main`.

## Módulo de cómic

Se abre en `comic/` y no necesita instalar nada. El alumno puede empezar con la obra de ejemplo, con sus propias viñetas o con una página en blanco. El proyecto se guarda solo en su navegador y se puede descargar como `.json` para seguir en otra computadora.

Las viñetas se traen como una lista en `.json`, con los mismos campos que `assets/js/vinetas.js`: `n`, `acto`, `bloque`, `verso`, `ve`, `micro`, `funcion`, `intensidad`, `plano`, `emocion` y `dura`. Puede venir sola o como `{ "titulo": …, "vinetas": […], "personajes": […] }`.

La llave de la API de Gemini es opcional. Se guarda solo en el navegador del alumno (en la sesión, o en el equipo si lo pide), no se muestra de vuelta y solo viaja a Google. Sin llave, el módulo da los prompts para pegarlos en la app gratuita de Gemini o en ChatGPT.

Tipografías del módulo: Comic Neue y Bangers, con licencia SIL Open Font License, copiadas de Google Fonts en `comic/fonts/`.

## Los tres niveles

1. **Nivel 1, gratuito:** sin servidor ni llave. Entrevista por voz o por escrito; la app propone encuadre, plano, duración, luz y escenario, y cada propuesta termina en una compuerta que hay que resolver.
2. **Nivel 2:** la persona pone su propia llave de Gemini u OpenAI (solo se guarda en su navegador) y la app genera láminas y hojas modelo.
3. **Nivel 3, de pago:** solo existe su hoja de diseño en `docs/diseno-nivel-3.md`.

## Lo que sigue

- El guía con voz (dictado, respuesta de la IA, lectura en voz alta y capa invisible de transcripción) irá en una función de servidor, para que la clave de API nunca quede en el código público.
- Que los estados (aprobado, pendiente, 45 de 72) salgan de los datos de la obra y no de texto fijo.
- Activar los botones de acción, la traza de decisiones y el módulo de cámara.

Las cinco portadas de los Espacios están animadas: I, II, III y V sobre un mapa de profundidad, con capas o luz propia, y IV con video. Desde el 22 de noviembre de 2026:

- I · Preproducción: el pintor de la cueva y el bisonte de ocho patas (Chauvet), con la llama que se mece y la luz de la antorcha que parpadea.
- II · Producción: Reynaud y Paulin en el Museo Grévin (1892).
- III · Postproducción: la cámara multiplano (1937), con los vidrios que se deslizan a distinta velocidad.
- IV · Evaluación: la función de los Lumière (1895).
- V · Distribución: plantilla de casa productora; en la pantalla, el ident de CineIAStudio como ejemplo. Méliès y Star Film quedan como antecedente en la sección 01.

## Nota de uso de IA

Este sitio se desarrolló con asistencia de inteligencia artificial (imágenes de GPT; código y textos con Claude), bajo la dirección, revisión y aprobación del autor. Carlos Eduardo Bustos Hernández.
