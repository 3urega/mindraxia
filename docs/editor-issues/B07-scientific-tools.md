# B07 — Referencias, imágenes y herramientas científicas

**Estado del bloque:** Done  
**Dependencias:** B04, B06  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Recuperar y unificar referencias, imágenes, Plotly y GeoGebra.

## Issues

| ID | Título | Estado |
|---|---|---|
| B07-01 | Integración del selector de referencias | Done — panel Referencias, Herramientas, `/`, overlay + picker |
| B07-02 | Referencias locales | Done — pestaña Referencias y Citar desde Entidades |
| B07-03 | Referencias externas | Done — `ReferenceSelectorModal` global |
| B07-04 | Referencias incrustadas | Done — `embed` + `ReferencePreviewPanel` en overlay |
| B07-05 | Imágenes | Done — Herramientas, `/`, overlay, subida en Entidades y visual |
| B07-06 | Plotly | Done — 2D/3D con/sin ancla, inserción y overlay |
| B07-07 | GeoGebra | Done — snippet `geogebra:id`, overlay material ID |
| B07-08 | Navegador de entidades | Done — pestaña Entidades |

## Tanda 1 (Referencias)

- [`EditorReferencesPanel`](../../src/components/editor/EditorReferencesPanel.tsx), [`editor-local-anchors.ts`](../../src/lib/editor-local-anchors.ts), [`editor-structure-scroll.ts`](../../src/lib/editor-structure-scroll.ts).

## Tanda 2 (Plotly con ancla)

- [`editor-chart-compose.ts`](../../src/lib/editor-chart-compose.ts), snippets `plotly2dAnchor` / `plotly3dAnchor`, overlay chart.

## Tanda 3 (Entidades)

- [`editor-document-entities.ts`](../../src/lib/editor-document-entities.ts), [`EditorEntitiesPanel`](../../src/components/editor/EditorEntitiesPanel.tsx).

## Validación

- `pnpm test` — local-anchors, document-entities, chart-compose, reference-insert, session.
- Manual: matriz B07-01…08 en `/admin/posts/[id]/visual` (referencias, embed, imágenes, Plotly, GeoGebra, entidades, guardar/sync anclas).

## Criterio de cierre

Cumplido: las funcionalidades científicas existentes son accesibles desde `/visual` con los mismos contratos de markdown, BD y renderizado.

## Fuera de alcance (B08+)

- Pestaña **Relacionados** del panel lateral (placeholder).
- Retirada del editor clásico y metadatos de post integrados en `/visual`.