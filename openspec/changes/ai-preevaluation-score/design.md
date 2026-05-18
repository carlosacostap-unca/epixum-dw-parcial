## Context

La preevaluacion con IA ya genera un resultado estructurado con resumen, fortalezas, aspectos a mejorar, observaciones por pregunta y advertencias. La nota sugerida debe integrarse a ese mismo flujo y conservar el encuadre de revision humana.

## Goals / Non-Goals

**Goals:**
- Incluir una nota numerica sugerida entre 0 y 10.
- Validar y mostrar la nota de forma clara en el reporte docente.
- Mantener la nota como recomendacion, no como calificacion oficial.

**Non-Goals:**
- Publicar la nota al estudiante.
- Guardar calificacion final docente.
- Crear rubricas configurables.

## Decisions

- Agregar campo `suggestedScore` number en `ai_preevaluations`. Alternativa: guardar solo dentro de `raw`; se descarta porque la UI necesita leerlo directamente.
- Solicitar `suggestedScore` en el JSON Schema de OpenAI con minimo 0 y maximo 10.
- Normalizar en servidor por seguridad antes de persistir.

## Risks / Trade-offs

- La nota puede ser imprecisa -> la UI la marca como sugerida y revisable.
- Preevaluaciones antiguas sin nota -> la UI muestra la nota solo si existe.
