# Evaluación de herramientas para el laboratorio de actor

Fecha: 1 de diciembre de 2026. Cada afirmación con fuente lleva su enlace; lo que no tiene fuente va marcado como criterio propio.

## Lo que usa el laboratorio hoy

**MediaPipe Face Landmarker (Google).** Corre en el navegador, sin servidor. Según la guía oficial, entrega una malla facial completa, puntajes de gestos (blendshapes) y matrices de transformación de la cabeza ([guía oficial](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker)). Un tercer modelo del paquete predice 52 puntajes de gestos ([descripción del modelo](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/index)). Se instala desde el paquete `@mediapipe/tasks-vision` ([guía para web](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js)). Los gestos «izquierdo» y «derecho» corresponden al rostro del sujeto, no al espectador, y una imagen espejada invierte esas salidas (misma guía). Por eso el laboratorio muestra la cámara en espejo pero guarda los datos sin espejar.

Decisión: es la base del laboratorio. Limitación asumida: solo reconoce rostros humanos, no el de un jaguar.

## Lo evaluado y descartado por ahora

**Kalidokit.** Calcula giros y gestos a partir de los puntos de MediaPipe para mover avatares VRM y Live2D ([repositorio](https://github.com/h030162/kalidokit)). Su propio README declara que está obsoleto y que sus soluciones se integran en MediaPipe ([README](https://cdn.jsdelivr.net/gh/yeemachine/kalidokit@main/README.md)). Decisión: no se usa. El laboratorio exporta los 52 gestos directamente, que es lo que ya consume un rig con claves de forma.

**three-vrm (pixiv).** Carga modelos VRM en three.js, licencia MIT ([repositorio](https://github.com/pixiv/three-vrm/)). Serviría para previsualizar el gesto sobre un avatar dentro de la página. Decisión: queda para la fase siguiente (cuerpo y escenario); hoy no aporta a la tarea de grabar, comparar y exportar tomas. Además un avatar VRM es humanoide, no un jaguar.

## LivePortrait (KwaiVGI), con atención a Balam

Qué es: animación de retratos a partir de un video guía; el repositorio oficial publica código y pesos con licencia MIT en Hugging Face ([modelo](https://huggingface.co/KwaiVGI/LivePortrait)). El 2 de agosto de 2024 sumó un modelo de animales ([README](https://huggingface.co/KwaiVGI/LivePortrait/raw/main/README.md)); sus pesos están en una carpeta aparte, `liveportrait_animals` ([archivos](https://huggingface.co/KwaiVGI/LivePortrait/tree/main)). El modo animales depende de X-Pose, que no admite macOS, así que ahí solo funciona el modo humanos ([repositorio espejo](https://github.com/JoshOohAhhAi/LivePortrait)).

Veredicto para el rostro de Balam (criterio propio, a verificar): vale una prueba, no una integración.
- Lo que promete: tomar la actuación grabada del actor como video guía y mover el rostro de una imagen de referencia del animal.
- Lo que no sabemos: el modo animales se presenta para gatos y perros; no encontré evidencia de que sirva para un jaguar fotorrealista, y la regla del proyecto es que el motor no obedece bien lo que no se ha visto en pantalla.
- Por qué no va en la página: necesita Python y tarjeta gráfica; no corre en GitHub Pages. Además, la licencia de los modelos auxiliares de detección (InsightFace) y de X-Pose debe revisarse antes de cualquier uso comercial; no lo verifiqué.
- Prueba recomendada, de bajo costo: un Space de Hugging Face con dos imágenes de Balam y un video del actor, sin pasar por la app. Si el resultado conserva la anatomía de cuatro patas y no «infla» el rostro, se documenta como plano de apoyo; si no, se descarta.

## Programas de escritorio: cuándo convienen más que el navegador

Esta tabla es criterio propio, no verificada en fuentes externas.

| Paso | Navegador (laboratorio) | Programa mejor |
|---|---|---|
| Captar el gesto de un actor humano y elegir tomas | Suficiente y gratuito | Reallusion iClone con complemento de rostro, si se quiere una captura más fina y retoque cuadro a cuadro; es de pago |
| Animar un jaguar en 3D | No | Blender (gratuito) o Maya (de pago): rig de cuatro patas y claves de forma; el JSON del laboratorio es la entrada |
| Corregir deformaciones de un plano generado | No | After Effects, herramienta Marioneta, ya prevista en el nivel 2 de intervención del proyecto |
| Montaje, ritmo, corte sobre acción | No | DaVinci Resolve (versión gratuita basta) o After Effects |
| Sonido: presencia y silencio | No | Audition para limpiar y mezclar; Resolve (Fairlight) también sirve |

Recomendación: para el curso, el laboratorio del navegador cubre la captura; Blender cubre la animación sin costo; el resto se usa solo donde el plano lo pida.

## Qué falta verificar

1. Que el archivo de modelo y la versión de MediaPipe cargados por la página sigan disponibles (la página usa la versión 0.10.14 fijada y el modelo `face_landmarker.task` de Google). Con internet y cámara reales, no solo con la cámara simulada con la que se probó.
2. LivePortrait con un jaguar, y la licencia de sus modelos auxiliares.
3. Importación del JSON en Blender: el formato está definido, pero no se ha probado dentro de Blender.
