## Why

Los parciales no deben ser una entidad docente creada y publicada manualmente. La experiencia esperada es que cada estudiante pueda iniciar una simulacion dinamica construida desde el banco de preguntas disponible.

## What Changes

- **BREAKING**: se elimina la entidad `exams` y la administracion docente de parciales.
- **BREAKING**: se elimina la entidad `exam_questions` como lista de preguntas asociada a un parcial.
- Se introduce una simulacion dinamica que toma preguntas del banco con esta composicion: 5 de `Interpretación teórica`, 1 de `Corrección de código` y 1 de `Implementar nueva característica`.
- Cada intento de estudiante guarda las preguntas sorteadas como snapshot para conservar lo que se rindio aunque el banco cambie despues.
- Las respuestas, eventos de integridad, capturas y reportes docentes pasan a depender de la sesion dinamica, no de un parcial.
- El panel docente deja de mostrar creacion/edicion de parciales y se enfoca en banco de preguntas y entregas de simulaciones.

## Capabilities

### New Capabilities
- `dynamic-question-bank-simulation`: cubre el armado, rendida y revision de simulaciones dinamicas generadas desde el banco.

### Modified Capabilities

## Impact

- PocketBase schema: reemplazo de `exams`/`exam_questions` por `simulation_sessions`/`simulation_questions`.
- Data layer y tipos de `lib/pocketbase`.
- Pantallas de alumno para iniciar/rendir simulacion.
- Panel docente y reportes de entregas.
- Tests e2e y fixture de PocketBase.
