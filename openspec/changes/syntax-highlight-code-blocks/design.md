## Context

El componente `FormattedContent` separa prosa y codigo, y renderiza bloques `pre > code`. Se necesita colorear sintaxis sin agregar dependencias nuevas ni convertir contenido del usuario en HTML ejecutable.

## Goals / Non-Goals

**Goals:**
- Colorear sintaxis de HTML, CSS y JavaScript/TypeScript.
- Mantener el contenido escapado por React.
- Funcionar con bloques cercados e inferidos.

**Non-Goals:**
- Implementar un parser completo de lenguajes.
- Agregar librerias externas de resaltado.
- Soportar todos los lenguajes posibles.

## Decisions

- Usar tokenizacion regex simple y segura. Alternativa: `highlight.js` o `shiki`; se descarta para evitar dependencias y red.
- Renderizar cada token como texto dentro de spans. React mantiene escapado el contenido.
- Inferir lenguaje por señales simples: etiquetas HTML, selectores CSS o sintaxis JS.

## Risks / Trade-offs

- La tokenizacion no cubre todos los casos extremos -> suficiente para ejemplos didacticos de HTML/CSS/JS.
- Lenguaje mal inferido -> el bloque sigue siendo legible aunque los colores no sean perfectos.
