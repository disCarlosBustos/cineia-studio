# Diseño del nivel 3 (de pago)

Estado: hoja de diseño. No hay código ni botones del nivel 3 en la app; aparece solo aquí.

## Qué es

El mismo trabajo del nivel 2, con un entrevistador de modelo de lenguaje incluido y una auditoría cruzada de los tres modelos de frontera (Claude, Gemini y ChatGPT) sin que el estudiante ponga llaves ni copie y pegue.

## Qué hace distinto

1. **Entrevistador incluido.** La persona no pone llave: el servicio la pone. Mismas reglas de dirección del proyecto, mismas compuertas «¿Estás de acuerdo o le cambias algo?».
2. **Auditoría por tres modelos.** Cada etapa se envía a los tres y la app devuelve un cuadro con coincidencias y discrepancias. Los modelos solo analizan: no reciben documentos del estudiante más allá del texto de la etapa, y no escriben en el proyecto.
3. **Láminas y hojas modelo** con cuota mensual, en lugar de la llave propia.

## Qué exige que hoy no existe

| Pieza | Por qué | Costo de operar |
|---|---|---|
| Servidor intermedio (funciones sin servidor) | Las llaves del servicio no pueden vivir en el navegador | Pago por uso |
| Identidad y cobro | Saber quién consumió y cobrar; Eduardo decide el modelo de cobro | Comisión del procesador |
| Cuotas y registro de consumo | Evitar que un estudiante agote el presupuesto del grupo | Mínimo |
| Privacidad | Aviso de qué texto sale a cada proveedor; sin guardar el proyecto en el servidor salvo que la persona lo pida | Revisión legal |
| Registro de autoría | La traza del nivel 1 se conserva y se firma con fecha | Mínimo |

## Decisión que corresponde a Eduardo

1. Quién paga: cada estudiante, la escuela por grupo, o Eduardo con tope. Recomendación: tope por grupo pagado por la escuela, para que el nivel 1 y 2 sigan siendo la puerta de entrada.
2. Si la auditoría de tres modelos es obligatoria u opcional por etapa. Recomendación: opcional y solo en tres puntos (idea, guion técnico, cierre), para contener el costo.

## Qué se reutiliza del nivel 1 y 2

Motor de preguntas, compuertas, panel de justificación de decisiones (CJD), traza, exportaciones y panel de miniaturas. Solo cambia de dónde sale el texto del entrevistador y quién paga las imágenes.

## Riesgos

- Costo impredecible si no hay cuotas.
- Dependencia de tres proveedores: si uno cambia su interfaz, la auditoría queda coja; la app debe mostrar cuál no respondió.
- Los modelos tienden a halagar: el aviso de cada auditoría debe pedir fallas, no aprobaciones.
