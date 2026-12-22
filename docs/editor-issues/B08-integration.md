# B08 — Integración, guardado y compatibilidad

**Estado del bloque:** In Review (tanda 1: metadatos)  
**Dependencias:** B03–B07  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Integrar el nuevo editor con la aplicación existente sin romper funcionalidades.

## Issues

| ID | Título | Estado |
|---|---|---|
| B08-01 | Integración con creación de posts | Proposed |
| B08-02 | Integración con edición de posts | In Review — `/visual` + metadatos en panel Post |
| B08-03 | Guardado | In Review — PUT completo vía `usePostDocument` + sesión |
| B08-04 | Publicación y borradores | In Review — checkbox en header + validaciones |
| B08-05 | Posts asociados | Proposed |
| B08-06 | Posts relacionados | Proposed |
| B08-07 | Categorías, subcategorías y tags | In Review — tab Post + `CategorySelector` |
| B08-08 | Eliminación y cancelación | Proposed |
| B08-09 | Pruebas de regresión | Proposed |
| B08-10 | Retirada controlada del editor anterior | Proposed |

## Tanda 1 (metadatos)

- [`use-post-document.ts`](../../src/lib/use-post-document.ts): setters, `isDirtyWithContent`, excerpt en PUT.
- [`EditorPostSettingsPanel.tsx`](../../src/components/editor/EditorPostSettingsPanel.tsx), tab **Post** en [`EditorSidePanel`](../../src/components/editor/EditorSidePanel.tsx).
- [`EditorHeader`](../../src/components/editor/EditorHeader.tsx): Guardar y salir, Volver a posts con confirmación.

## Validación (tanda 1)

- Manual: tab Post → cambiar título/tags/categorías → dirty → Guardar → recargar.
- Manual: Guardar y salir → `/admin/posts`.
- `pnpm test` sin regresiones.

## Criterio de cierre

El nuevo editor puede sustituir al anterior sin alterar el comportamiento de la aplicación ni los artículos existentes.