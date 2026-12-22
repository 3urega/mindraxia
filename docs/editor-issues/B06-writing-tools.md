# B06 — Herramientas de escritura

**Estado del bloque:** Done  
**Dependencias:** B04, B05 (Done)  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Hacer natural y rápida la creación de contenido científico.

## Issues

| ID | Título | Estado |
|---|---|---|
| B06-01 | Menú de inserción `/` | Done |
| B06-02 | Herramientas de formato | Done |
| B06-03 | Atajos de teclado | Done |
| B06-04 | Inserción de estructuras | Done |
| B06-05 | Inserción de estructuras matemáticas | Done (catálogo curado + LaTeX ampliado) |
| B06-06 | Inserción de entidades científicas | Done |
| B06-07 | Recuperación de funciones existentes | Done |

## Implementado

### Panel Herramientas (modo visual)

- [`document-insert.ts`](../../src/lib/document-insert.ts) — `insertAfterBlock`, `insertAtRange`.
- [`editor-insert-snippets.ts`](../../src/lib/editor-insert-snippets.ts) — grupos y plantillas.
- [`EditorWritingTools.tsx`](../../src/components/editor/EditorWritingTools.tsx).
- Referencias e imágenes vía modales en [`visual/page.tsx`](../../src/app/admin/posts/[id]/visual/page.tsx).

### Menú `/` (modo Markdown)

- [`editor-cm-slash-menu.ts`](../../src/lib/editor-cm-slash-menu.ts) — filtro, teclado, catálogo compartido.
- Integrado en [`FullMarkdownEditor.tsx`](../../src/components/editor/FullMarkdownEditor.tsx).

### Formato y atajos

- [`editor-markdown-format.ts`](../../src/lib/editor-markdown-format.ts), [`editor-cm-format.ts`](../../src/lib/editor-cm-format.ts).
- [`ProseFormatToolbar.tsx`](../../src/components/editor/ProseFormatToolbar.tsx) en overlay párrafo/título.
- Popover **Atajos** en [`EditorHeader.tsx`](../../src/components/editor/EditorHeader.tsx) (modo Markdown).

### Sesión

- `insertAfterSelected(snippet, { openEdit })`, `openEdit` automático al volver a Visual tras insertar en Markdown.

## Criterio de cierre

Cumplido: escritura y estructuración sin depender del editor clásico para el flujo diario en `/visual`.

## Validación

- `pnpm test` — insert, format, reference, session.
- Manual: `/` + Enter; Mod-b; overlay párrafo; referencia desde `/`; guardar y sync anclas.

## Fuera de alcance (B07+)

- Pestaña Referencias dedicada, plotly con ancla, deduplicar strings en `MarkdownEditor.tsx`, B05-05b scroll al cambiar modo.