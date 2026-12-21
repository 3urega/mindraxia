# B06 — Herramientas de escritura

**Estado del bloque:** In Review  
**Dependencias:** B04, B05 (Done)  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Hacer natural y rápida la creación de contenido científico.

## Slice MVP — insertar tras bloque seleccionado

Insertar contenido **después del bloque seleccionado** (documento o panel Estructura) sin recordar sintaxis Mindraxia. Misma operación sobre `document-session` en modo Visual y Markdown.

### Aceptación del slice

- Pestaña **Herramientas** en el panel lateral lista acciones de inserción.
- Sin bloque seleccionado: mensaje orientativo; botones deshabilitados.
- Con edición contextual abierta: no insertar (mensaje + deshabilitado).
- Tras insertar: markdown actualizado, bloque nuevo seleccionado en visual, `postDoc` sincronizado (dirty).
- Tipos incluidos: párrafo, `[[section:…]]` / `[[subsection:…]]`, `##` ATX, fence código vacío, plantillas `:::definition`, `:::theorem`, `:::proof`, `:::expand` (placeholders).

## Issues

| ID | Título | Estado |
|---|---|---|
| B06-01 | Menú de inserción `/` | Proposed (fase 2; panel Herramientas cubre slice) |
| B06-02 | Herramientas de formato | Proposed |
| B06-03 | Atajos de teclado | Proposed |
| B06-04 | Inserción de estructuras | In Review (párrafo, secciones, heading ATX, código) |
| B06-05 | Inserción de estructuras matemáticas | Proposed |
| B06-06 | Inserción de entidades científicas | In Review (plantillas mínimas def/thm/prf/expand) |
| B06-07 | Recuperación de funciones existentes | Proposed |

## Implementado (slice insertar)

- [`document-insert.ts`](../../src/lib/document-insert.ts) — offsets y separación de párrafos.
- [`editor-insert-snippets.ts`](../../src/lib/editor-insert-snippets.ts) — plantillas de texto.
- `document-session.insertAfterSelected` — rebuild + selección del bloque insertado.
- [`EditorWritingTools.tsx`](../../src/components/editor/EditorWritingTools.tsx) + pestaña en [`EditorSidePanel.tsx`](../../src/components/editor/EditorSidePanel.tsx).
- Layout compartido [`EditorDocumentArea.tsx`](../../src/components/editor/EditorDocumentArea.tsx) (mismo ancho Visual/Markdown).

## Criterio de cierre del bloque (completo B06)

Se puede escribir y estructurar documentos científicos sin recordar constantemente la sintaxis especial de Mindraxia (incluye menú `/`, formato rich, atajos, LaTeX y recuperación de `MarkdownEditor.tsx`).

## Validación

- `pnpm test` — `document-insert`, `insertAfterSelected`.
- Manual: seleccionar párrafo → Herramientas → Definición; comprobar en Visual y tras cambiar a Markdown; guardar post.