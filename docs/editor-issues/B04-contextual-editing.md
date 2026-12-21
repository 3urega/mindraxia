# B04 — Edición contextual de contenido

**Estado del bloque:** In Review  
**Dependencias:** B02 (Done), B03 (Done)  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Editar elementos renderizados desde la vista publicada. El documento renderizado es la interfaz de edición.

## Gestión de interacción (acordado)

- **Clic simple:** selección de bloque (B03).
- **Doble clic:** `session.openEdit(blockId)` si el bloque es `editable`.

## Orden de implementación

1. B04-11 — sistema común (overlay, apply/cancel, dirty).
2. B04-03 — ecuaciones (slice vertical).
3. B04-01 … B04-10 — resto de tipos.

## Issues

| ID | Título | Estado |
|---|---|---|
| B04-11 | Sistema común de edición contextual | Done |
| B04-03 | Editor contextual de ecuaciones | Done |
| B04-01 | Editor contextual de párrafos | Proposed |
| B04-02 | Editor contextual de títulos | Proposed |
| B04-04 | Editor de definiciones | Proposed |
| B04-05 | Editor de teoremas | Proposed |
| B04-06 | Editor de demostraciones | Proposed |
| B04-07 | Editor de desplegables | Proposed |
| B04-08 | Edición de imágenes | Proposed |
| B04-09 | Edición de gráficos | Proposed |
| B04-10 | Edición de referencias | Proposed |

### B04-11 — Implementado

- **Archivos:** `ContextualEditOverlay.tsx`, `EditorDocumentPane.tsx` (doble clic), `visual/page.tsx` (overlay, dirty, `save({ contentOverride })`).
- **Aceptación:** borrador vía `updateDraft`; aplicar/cancelar enlazado a `document-session`; contenido canvas = `state.markdown`.

### B04-03 — Implementado (ecuaciones)

- **Aceptación:** doble clic en ecuación ancla abre overlay con `pending.draft === block.source` (Markdown `$$…$$` completo).
- Preview KaTeX en overlay; sin leer HTML renderizado.
- Test: `document-session.test.ts` «openEdit en ecuación ancla…».

## Requisito obligatorio (B04-03)

Doble clic en una ecuación → editor LaTeX con el código original. Previsualización durante la edición. Aplicar o cancelar. Prohibido reconstruir LaTeX desde HTML.

## Criterio de cierre del bloque completo

Los elementos principales se editan desde su representación renderizada. **Pendiente:** párrafos, títulos, defs, teoremas, etc. (B04-01…10).

## Validación

- `pnpm test`: **26/26**.
- Manual Taylor: doble clic Ecuación 1 → editar LaTeX → aplicar → guardar → ver blog y sync anclas.