# B04 — Edición contextual de contenido

**Estado del bloque:** Proposed  
**Dependencias:** B02, B03  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Editar elementos renderizados haciendo clic sobre ellos. El documento renderizado es la interfaz de edición.

## Issues

| ID | Título | Estado |
|---|---|---|
| B04-01 | Editor contextual de párrafos | Proposed |
| B04-02 | Editor contextual de títulos | Proposed |
| B04-03 | Editor contextual de ecuaciones | Proposed |
| B04-04 | Editor de definiciones | Proposed |
| B04-05 | Editor de teoremas | Proposed |
| B04-06 | Editor de demostraciones | Proposed |
| B04-07 | Editor de desplegables | Proposed |
| B04-08 | Edición de imágenes | Proposed |
| B04-09 | Edición de gráficos | Proposed |
| B04-10 | Edición de referencias | Proposed |
| B04-11 | Sistema común de edición contextual | Proposed |

## Requisito obligatorio (B04-03)

Clic en una ecuación KaTeX → editor LaTeX con el código original. Previsualización durante la edición. Aplicar o cancelar. Prohibido reconstruir LaTeX desde HTML.

## Criterio de cierre

Los elementos principales se editan desde su representación renderizada. Las fórmulas abren su editor LaTeX y conservan el código original.
