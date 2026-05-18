## Context

La implementacion actual usa `exams` como entidad principal: el docente crea, publica y edita parciales; `exam_questions` guarda preguntas del parcial; las sesiones, respuestas, eventos, capturas y notas cuelgan de ese parcial. El nuevo flujo elimina ese objeto docente y hace que el estudiante inicie una simulacion construida directamente desde el banco.

## Goals / Non-Goals

**Goals:**
- Quitar la creacion, edicion, publicacion y listado de parciales.
- Generar una simulacion de 7 preguntas desde categorias del banco.
- Persistir la seleccion de preguntas por sesion para que las respuestas y reportes sean estables.
- Mantener la revision docente de entregas y las senales de integridad.

**Non-Goals:**
- Crear configuracion docente para la composicion de la simulacion.
- Migrar historico de parciales existentes.
- Implementar correccion automatica o calificacion.

## Decisions

- Reemplazar `exams` por `simulation_sessions` con `teacher`, `student`, estado, fechas, modo de entrega y riesgo. Alternativa considerada: mantener `exam_sessions` sin `exam`; se descarta porque conservar el nombre `exam` mantiene ambiguedad justo en el concepto que se quiere retirar.
- Reemplazar `exam_questions` por `simulation_questions`, relacionadas a una sesion y a una pregunta del banco. Cada registro guarda `prompt`, `type` y `order` como snapshot. Alternativa considerada: responder directamente contra `question_bank_questions`; se descarta porque expondriamos soluciones o quedariamos acoplados a ediciones posteriores del banco.
- Usar una unica simulacion dinamica visible en el panel alumno. Al iniciar, se toma una muestra aleatoria por categoria entre preguntas propias de docentes. Alternativa considerada: permitir que el docente configure plantillas; queda fuera de alcance porque el pedido actual elimina el parcial como entidad.
- La revision docente lista sesiones por `teacher`, no por parcial. Asi un docente ve las entregas originadas en preguntas de su banco.

## Risks / Trade-offs

- Insuficientes preguntas por categoria -> mostrar bloqueo claro al estudiante antes de crear sesion.
- Preguntas de mas de un docente -> seleccionar un docente con banco suficiente para mantener una simulacion coherente y reportes claros.
- Datos historicos antiguos -> las colecciones viejas se eliminan del schema esperado, pero la migracion de datos historicos no forma parte de este cambio.
- Reglas PocketBase mas estrictas -> las relaciones de eventos y respuestas pasan por `session.teacher`/`session.student` para mantener aislamiento.
