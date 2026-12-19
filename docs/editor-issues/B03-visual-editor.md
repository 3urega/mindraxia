# B03 — Shell del nuevo editor y documento visual

**Estado del bloque:** In Review  
**Dependencias:** B02 (fundamentos)  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)  
**Ruta:** `/admin/posts/[id]/visual` (convive con edición avanzada en `/admin/posts/[id]`)

## Objetivo

Construir la experiencia visual: documento renderizado como en publicación, navegación estructural y selección de bloques, **sin** edición contextual (B04).

## Issues

| ID | Título | Estado |
|---|---|---|
| B03-01 | Nuevo layout del editor | Done |
| B03-02 | Cabecera contextual | Done |
| B03-03 | Vista de documento renderizado | Done |
| B03-04 | Selección de elementos | Done |
| B03-05 | Navegación estructural | Done |
| B03-06 | Panel contextual (esqueleto) | Done |
| B03-07 | Adaptación de pantalla | Done |

### B03-01 — Layout

- **Archivos:** `src/app/admin/posts/[id]/visual/page.tsx`, `layout.tsx`, `VisualEditorShell.tsx`
- **Aceptación:** pantalla completa (dentro del admin), panel lateral plegable, carga del post por API.

### B03-02 — Cabecera

- **Archivos:** `EditorHeader.tsx`, `use-post-document.ts`
- **Aceptación:** guardado `PUT /api/posts/[id]`, estado guardado/sin guardar, enlace edición avanzada, toggle publicado.

### B03-03 — Canvas

- **Archivos:** `EditorDocumentPane.tsx`, `MarkdownRendererWithExpandables`
- **Aceptación:** mismo renderer que blog; sin split obligatorio.

### B03-04 — Selección

- **Archivos:** `DocumentSessionProvider.tsx`, `editor-selection.ts`, extensiones mínimas en `MarkdownRenderer` / anclas
- **Aceptación:** clic → `selectedId`; no rompe enlaces/botones; resaltado visual; sin `openEdit`.

### B03-05 — Navegación

- **Archivos:** `EditorStructureNav.tsx`
- **Aceptación:** índice de secciones + árbol de bloques; scroll y selección sincronizados.

### B03-06 — Panel

- **Archivos:** `EditorSidePanel.tsx`
- **Aceptación:** pestañas con placeholders «Próximamente» salvo Estructura.

### B03-07 — Responsive

- **Aceptación:** drawer en `< lg`; preferencia de panel en `localStorage`.

## Criterio de cierre

Abrir un post en `/visual`, render completo, navegar, seleccionar, guardar, enlace ida/vuelta con edición avanzada, `pnpm test` sin regresiones.

## Validación (implementación)

- `pnpm test`: **24/24** OK (incl. `editor-selection.test.ts`).
- Build: error TypeScript preexistente en `src/app/admin/posts/page.tsx` (no introducido por B03).
- Ruta: `/admin/posts/[id]/visual`; enlace «Editor visual» en edición avanzada.

## Deuda conocida

- Párrafos sin ancla: selección fiable vía árbol lateral y `findBlockForAstPosition` en `p`; pulir hit-test en casos límite en B04.

## Frontera B04

`openEdit`, borrador, apply/cancel y overlays de edición.