# CineIA Studio

Taller de creación audiovisual con inteligencia artificial. De una idea a una obra que otros entienden.

Autor: Carlos Eduardo Bustos Hernández · Escuela de Diseño del Instituto Nacional de Bellas Artes (EDINBA).

## Qué hay aquí

| Ruta | Qué es |
|---|---|
| `index.html` | La app: una sola barra (Inicio, El libro, Auditar mi guion, Cómic, Prueba piloto 01) que muestra cada sección bajo la misma navegación. Enlaces profundos: `#libro/pre-03`. |
| `app/` | `shell.js` y `shell.css`, la navegación de `index.html`. |
| `inicio/` | La página de presentación de siempre: método, los cinco Espacios, la obra de ejemplo, biblioteca y origen. |
| `entrega/` | Entrega: lista de lo que tiene la pieza, ficha con nota de uso de IA, descarga del .txt de guion y auditoría, y enlace a la carpeta de Drive del taller (se cambia en `entrega/entrega.js`). |
| `guion/` | Auditoría del guion: arma el texto para llevarlo a Gemini, ChatGPT o Claude, sin cuenta ni llave. |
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

## Lector de «The Eternal One · Las vidas de John»

`comic/the-eternal-one/` es el cómic de 64 páginas en un lector web: la página da la vuelta al darle clic y la música cambia según el tramo de la historia (la campana, el tema de John y la marcha de la Sombra). El tema de Ella está pendiente y el de la campana es una maqueta sintetizada.
