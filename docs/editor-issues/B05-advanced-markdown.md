# B05 — Modo avanzado de edición Markdown

**Estado del bloque:** Done  
**Dependencias:** B02, B03 (Done)  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Acceso completo al Markdown y LaTeX originales en la ruta `/admin/posts/[id]/visual`, sincronizado con `document-session` y la edición contextual (B04).

## Decisión B05-01 — CodeMirror 6

- **Deps:** `@codemirror/state`, `@codemirror/view`, `@codemirror/lang-markdown`, `@codemirror/commands`, `@codemirror/language`, `@lezer/highlight`.
- CM6 es **solo la vista de edición de texto** del documento completo. La fuente de verdad sigue siendo `session.getState().markdown` vía `setMarkdown`; no hay segundo modelo de contenido.
- La edición contextual por bloques (overlays B04) **no** usa CodeMirror.

## Issues

| ID | Título | Estado |
|---|---|---|
| B05-01 | Evaluación e integración de CodeMirror 6 | Done |
| B05-02 | Editor Markdown | Done |
| B05-03 | Soporte LaTeX | Done (resaltado `$` / `$$` en CM) |
| B05-04 | Soporte de sintaxis Mindraxia | Done (decoraciones UI; sin parser nuevo) |
| B05-05 | Sincronización con documento visual | Done |
| B05-06 | Navegación entre modos | Done |

### B05-05b — Seguimiento (no Slice A)

- Scroll / cursor al bloque seleccionado al cambiar de modo (mapa líneas ↔ offsets).
- Autocompletado y plantillas desde `MarkdownEditor.tsx` (mejora incremental).

## Implementado (Slice A + B)

- [`FullMarkdownEditor.tsx`](../../src/components/editor/FullMarkdownEditor.tsx) — numeración de líneas, GFM/markdown, debounce 200 ms → `setMarkdown`.
- [`editor-cm-theme.ts`](../../src/lib/editor-cm-theme.ts), [`editor-cm-mindraxia-highlight.ts`](../../src/lib/editor-cm-mindraxia-highlight.ts).
- Toggle **Visual / Markdown** en [`EditorHeader.tsx`](../../src/components/editor/EditorHeader.tsx); pane CM en [`visual/page.tsx`](../../src/app/admin/posts/[id]/visual/page.tsx).
- Guard: overlay contextual pendiente → confirmar y `cancel` antes de cambiar modo.
- Enlace **Editor clásico** (`/admin/posts/[id]`) conservado hasta B08; aviso si hay cambios sin guardar.
- `beforeunload` si dirty en la ruta visual.

## Criterio de cierre

Se puede alternar entre edición visual y Markdown completo sin perder contenido ni alterar involuntariamente la estructura.

## Validación

- `pnpm test` (incl. `setMarkdown recalcula bloques`).
- Manual: Visual → Markdown → añadir párrafo → Visual; overlay abierto bloquea o cancela; guardar y sync de anclas.