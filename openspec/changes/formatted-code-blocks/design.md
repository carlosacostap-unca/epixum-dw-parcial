## Context

El contenido del banco y de las simulaciones se guarda como texto enriquecido simple en PocketBase. Algunas preguntas generadas contienen bloques de codigo delimitados con triple backtick y otras pueden incluir codigo sin delimitar.

## Goals / Non-Goals

**Goals:**
- Renderizar bloques cercados con triple backtick como codigo.
- Detectar bloques de codigo comunes sin cercar cuando ocupan lineas propias.
- Usar el mismo render en alumno y docente.

**Non-Goals:**
- Incorporar resaltado sintactico con dependencias nuevas.
- Convertir todo Markdown a HTML.
- Modificar el contenido guardado en la base.

## Decisions

- Crear `FormattedContent` como componente puro que parsea texto y devuelve parrafos y bloques `pre > code`. Alternativa: agregar una dependencia Markdown; se descarta para evitar ampliar superficie y porque solo se necesita separar codigo de texto.
- Soportar primero bloques cercados y luego heuristica de lineas de codigo. Alternativa: exigir formato manual en todas las preguntas; se descarta porque ya existen preguntas cargadas.
- Mantener estilos sobrios y legibles con scroll horizontal y tipografia monoespaciada.

## Risks / Trade-offs

- La heuristica puede clasificar alguna linea tecnica como codigo -> limitar a bloques de lineas o lineas muy claramente code-like.
- Sin resaltado por lenguaje -> usar etiqueta de lenguaje cuando exista en el fence.
