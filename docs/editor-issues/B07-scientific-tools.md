# B07 — Referencias, imágenes y herramientas científicas

**Estado del bloque:** In Review (tanda 1: pestaña Referencias)  
**Dependencias:** B04, B06  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Recuperar y unificar referencias, imágenes, Plotly y GeoGebra.

## Issues

| ID | Título | Estado |
|---|---|---|
| B07-01 | Integración del selector de referencias | In Review — pestaña Referencias + `ReferenceSelectorModal` desde panel |
| B07-02 | Referencias locales | In Review — lista de anclas citables y acción Citar en el post actual |
| B07-03 | Referencias externas | Parcial — mismo modal global (Herramientas / menú `/` / panel) |
| B07-04 | Referencias incrustadas | Parcial — modal + edición contextual `embed` |
| B07-05 | Imágenes | Proposed |
| B07-06 | Plotly | Proposed |
| B07-07 | GeoGebra | Proposed |
| B07-08 | Navegador de entidades | Proposed |

## Tanda 1 (Referencias)

- Componente [`EditorReferencesPanel`](../../src/components/editor/EditorReferencesPanel.tsx): insertar vía modal, listar referencias del documento, anclas citables locales.
- Utilidades [`editor-local-anchors.ts`](../../src/lib/editor-local-anchors.ts), scroll compartido [`editor-structure-scroll.ts`](../../src/lib/editor-structure-scroll.ts).

## Criterio de cierre

Las funcionalidades científicas existentes están accesibles desde una experiencia unificada, con los mismos contratos de almacenamiento y renderizado.