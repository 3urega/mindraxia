# B06 — Herramientas de escritura

**Estado del bloque:** In Review  
**Dependencias:** B04, B05 (Done)  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Hacer natural y rápida la creación de contenido científico.

## Auditoría B06-07 — clásico vs editor `/visual`

| Categoría | En [`MarkdownEditor.tsx`](../../src/components/MarkdownEditor.tsx) | En `/visual` (esta tanda) | Más adelante |
|-----------|------------------------------------------------------------------|---------------------------|--------------|
| Prosa / estructura | section, subsection, expand | Sí (Herramientas) | — |
| Entidades ancla | def/thm/prf (+ descripción) | Sí + `openEdit` tras insertar | variantes numeradas sin ancla |
| Matemáticas | ~25 plantillas + posicionar cursor | **10 plantillas** curadas en `editor-insert-snippets` | resto B06-05; deduplicar strings en clásico |
| Gráficos | plotly2d/3d, geogebra, con ancla | plotly2d, plotly3d, geogebra mínimos + overlay B04 | anclas plotly → B07 |
| Imagen | plantilla + ImageUploader | plantilla + subir imagen | — |
| Referencias | ReferenceSelectorModal | modal + `buildReferenceSnippet` | pestaña Referencias → B07-01 |

El editor clásico **no** se refactoriza en esta tanda; las plantillas viven en `src/lib` para el panel Herramientas.

## Issues

| ID | Título | Estado |
|---|---|---|
| B06-01 | Menú de inserción `/` | Proposed |
| B06-02 | Herramientas de formato | Proposed |
| B06-03 | Atajos de teclado | Proposed |
| B06-04 | Inserción de estructuras | In Review |
| B06-05 | Inserción de estructuras matemáticas | In Review (plantillas curadas) |
| B06-06 | Inserción de entidades científicas | In Review (`openEdit` automático) |
| B06-07 | Recuperación de funciones existentes | In Review (modal ref + subida imagen) |

## Implementado

### Slice insertar (MVP)

- [`document-insert.ts`](../../src/lib/document-insert.ts), `insertAfterSelected`.
- [`EditorWritingTools.tsx`](../../src/components/editor/EditorWritingTools.tsx), [`EditorDocumentArea.tsx`](../../src/components/editor/EditorDocumentArea.tsx).

### Tanda científica

- [`editor-insert-snippets.ts`](../../src/lib/editor-insert-snippets.ts) — grupos estructura, entidades, matemáticas, gráficos, medios; flag `openEditAfter`.
- [`reference-insert.ts`](../../src/lib/reference-insert.ts) — `buildReferenceSnippet`, `buildImageAnchorMarkdown`.
- `insertAfterSelected(snippet, { openEdit })` + `beginEditForBlock` en [`document-session.ts`](../../src/lib/document-session.ts).
- [`ReferenceSelectorModal`](../../src/components/ReferenceSelectorModal.tsx) y [`ImageUploader`](../../src/components/ImageUploader.tsx) en [`visual/page.tsx`](../../src/app/admin/posts/[id]/visual/page.tsx).

## Criterio de cierre del bloque (completo B06)

Menú `/`, formato rich, atajos documentados y portar el catálogo LaTeX restante sin depender del editor clásico.

## Validación

- `pnpm test` — `reference-insert`, `insertAfterSelected` + `openEdit`.
- Manual: ecuación ancla → overlay → aplicar → guardar.
- Manual: referencia desde modal → editar texto del enlace.
- Manual: subir imagen con ancla; Plotly/GeoGebra insertados y editables (B04-09).
- Manual: alternar Visual / Markdown tras insertar; contenido y dirty coherentes.

**B06 no se marca Done** hasta cerrar B06-01/02/03 y validación manual del slice ampliado.