## Why

Los bloques de codigo ya se muestran separados, pero todavia requieren mayor legibilidad para leer HTML, CSS y JavaScript en consignas, respuestas y reportes.

## What Changes

- Agregar resaltado sintactico visual a los bloques de codigo.
- Inferir lenguaje cuando no venga indicado en el bloque cercado.
- Mantener el renderizado como texto seguro, sin ejecutar ni inyectar HTML.

## Capabilities

### New Capabilities
- `syntax-highlight-code-blocks`: resaltado sintactico de bloques de codigo en pantallas docentes y de estudiantes.

### Modified Capabilities

## Impact

- Componente compartido `FormattedContent`.
- Tests e2e para verificar tokens resaltados.
