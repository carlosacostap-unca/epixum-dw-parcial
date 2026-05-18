## Why

La preevaluacion con IA ayuda a orientar la revision docente, pero falta una nota sugerida que resuma el desempeno de la entrega en una escala familiar para el docente.

## What Changes

- Agregar una nota sugerida por IA de 0 a 10 a cada preevaluacion.
- Persistir la nota junto al resto del resultado estructurado.
- Mostrarla en el reporte docente como sugerencia revisable, no como calificacion final.

## Capabilities

### New Capabilities
- `ai-preevaluation-score`: nota sugerida de 0 a 10 dentro de la preevaluacion asistida por IA.

### Modified Capabilities

## Impact

- Schema PocketBase `ai_preevaluations`.
- Tipos y helpers de datos.
- Endpoint de preevaluacion OpenAI.
- UI del reporte docente.
- Fixtures y tests e2e.
