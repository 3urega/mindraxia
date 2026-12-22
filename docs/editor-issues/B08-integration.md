# B08 — Integración, guardado y compatibilidad

**Estado del bloque:** In Review (tandas 1–2)  
**Dependencias:** B03–B07  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Integrar el nuevo editor con la aplicación existente sin romper funcionalidades.

## Issues

| ID | Título | Estado |
|---|---|---|
| B08-01 | Integración con creación de posts | Proposed |
| B08-02 | Integración con edición de posts | Done — `/visual` + paneles Post y Relacionados |
| B08-03 | Guardado | Done — PUT vía `usePostDocument` + sesión |
| B08-04 | Publicación y borradores | Done — header + validaciones |
| B08-05 | Posts asociados | In Review — tab Relacionados, lista + crear hijo |
| B08-06 | Posts relacionados | In Review — `RelatedPostsSelector` en panel |
| B08-07 | Categorías, subcategorías y tags | Done — tab Post |
| B08-08 | Eliminación y cancelación | In Review — eliminar en panel; volver con confirm |
| B08-09 | Pruebas de regresión | Proposed |
| B08-10 | Retirada controlada del editor anterior | Proposed |

## Tanda 1 (metadatos)

- [`use-post-document.ts`](../../src/lib/use-post-document.ts), [`EditorPostSettingsPanel`](../../src/components/editor/EditorPostSettingsPanel.tsx), [`EditorHeader`](../../src/components/editor/EditorHeader.tsx).

## Tanda 2 (relaciones)

- Carga `parentPost`, `associatedPosts`, `deletePost` en [`use-post-document.ts`](../../src/lib/use-post-document.ts).
- [`EditorRelatedPanel`](../../src/components/editor/EditorRelatedPanel.tsx), tab **Relacionados** en [`EditorSidePanel`](../../src/components/editor/EditorSidePanel.tsx).

## Validación

- Manual tanda 2: `RelatedPostsSelector`, posts asociados, eliminar post.
- `pnpm test` sin regresiones.

## Criterio de cierre

El nuevo editor puede sustituir al anterior sin alterar el comportamiento de la aplicación ni los artículos existentes.