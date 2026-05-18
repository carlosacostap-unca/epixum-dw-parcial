## Why

Los docentes necesitan una primera lectura asistida de cada entrega para priorizar revision y detectar puntos fuertes o debiles sin convertir la IA en una calificacion final.

## What Changes

- Agregar una preevaluacion con IA para entregas de simulaciones ya recibidas.
- Permitir que el docente genere o regenere la preevaluacion desde el reporte de entrega.
- Guardar la preevaluacion en PocketBase con resumen, observaciones por pregunta, sugerencias y advertencias.
- Mostrar claramente que la preevaluacion es asistencia docente y requiere revision humana.

## Capabilities

### New Capabilities
- `ai-submission-preevaluation`: generacion, persistencia y visualizacion de preevaluaciones asistidas por IA para entregas.

### Modified Capabilities

## Impact

- Nuevo endpoint server-side que llama a OpenAI con `OPENAI_API_KEY`.
- Nueva coleccion PocketBase para resultados de preevaluacion.
- Actualizacion del reporte docente de entrega.
- Tests e2e y documentacion de schema.
