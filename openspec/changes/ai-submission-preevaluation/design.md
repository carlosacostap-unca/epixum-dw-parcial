## Context

La app ya guarda sesiones dinamicas, preguntas snapshot, respuestas del estudiante, eventos de integridad y notas docentes. El docente abre un reporte de entrega donde revisa esa evidencia. La nueva preevaluacion debe vivir en ese reporte y usar un endpoint server-side para no exponer la API Key de OpenAI en el navegador.

## Goals / Non-Goals

**Goals:**
- Generar una preevaluacion por entrega con IA, a pedido del docente.
- Guardar resultados estructurados para que puedan consultarse sin recalcular.
- Incluir el enunciado, respuesta, solucion esperada y categoria cuando esten disponibles.
- Presentar la salida como ayuda revisable, no como nota final.

**Non-Goals:**
- Calificar automaticamente o bloquear entregas.
- Ejecutar preevaluaciones masivas.
- Exponer soluciones del banco a estudiantes.

## Decisions

- Usar una coleccion `ai_preevaluations` relacionada a `simulation_sessions`. Alternativa: guardar JSON dentro de la sesion. Se descarta para mantener historial, timestamps, modelo usado y resultados separados de la entrega.
- Generar desde un endpoint `POST /api/simulations/[sessionId]/preevaluate` que valida al docente, lee la entrega con privilegios administrativos y llama a OpenAI. Alternativa: llamada directa desde el cliente; se descarta porque expondria credenciales y datos privados.
- Usar salida JSON estructurada con la Responses API y modelo `gpt-5.4-mini`. Alternativa: texto libre; se descarta porque complica render y persistencia.
- Usar la solucion del banco solo en el servidor y en el prompt de evaluacion. La UI docente ve la preevaluacion, pero los estudiantes nunca acceden a esa coleccion.

## Risks / Trade-offs

- API Key ausente o error externo -> mostrar error claro y no modificar la entrega.
- Respuesta IA imprecisa -> copy visible de que es preevaluacion revisable por el docente.
- Costos por regeneracion -> solo generar bajo accion explicita del docente.
- Entregas extensas -> limitar el prompt a los campos necesarios y pedir salida concisa.
