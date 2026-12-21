# B04 — Edición contextual de contenido

**Estado del bloque:** Done  
**Dependencias:** B02 (Done), B03 (Done)  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Editar elementos renderizados desde la vista publicada. El documento renderizado es la interfaz de edición.

## Gestión de interacción (acordado)

- **Clic simple:** selección de bloque (B03).
- **Doble clic:** `session.openEdit(blockId)` si el bloque es `editable`.

## Orden de implementación (prioridad producto)

1. B04-11 — sistema común (overlay, apply/cancel, dirty).
2. **Bloques científicos:** B04-03 (ecuaciones) → B04-04 (definiciones) → B04-05 (teoremas) → B04-06 (demostraciones).
3. B04-07…10 — desplegables, imágenes, gráficos, referencias.
4. **Prosa estructural después:** B04-01 (párrafos), B04-02 (títulos).

## Issues

| ID | Título | Estado |
|---|---|---|
| B04-11 | Sistema común de edición contextual | Done |
| B04-03 | Editor contextual de ecuaciones | Done |
| B04-04 | Editor de definiciones | Done |
| B04-05 | Editor de teoremas | Done |
| B04-06 | Editor de demostraciones | Done |
| B04-01 | Editor contextual de párrafos | Done |
| B04-02 | Editor contextual de títulos | Done |
| B04-07 | Editor de desplegables | Done |
| B04-08 | Edición de imágenes | Done |
| B04-09 | Edición de gráficos | Done |
| B04-10 | Edición de referencias | Done |
| B04-12 | Edición por campos (sin envoltorio) | Done |

### B04-11 — Implementado

- **Archivos:** `ContextualEditOverlay.tsx`, `EditorDocumentPane.tsx` (doble clic), `visual/page.tsx` (overlay, dirty, `save({ contentOverride })`).
- **Aceptación:** borrador vía `updateDraft`; aplicar/cancelar enlazado a `document-session`; contenido canvas = `state.markdown`.

### B04-03 / B04-04…06 — Edición científica (ecuación, definición, teorema, demo)

- Doble clic → overlay por **campos** (B04-12).
- Ecuación ancla: ancla + título + LaTeX sin `$$` de envoltorio.
- Ecuación sin ancla: solo cuerpo `$$…$$`.
- Contenedores: ancla + título + cuerpo (prosa y `$$`); el sistema genera `:::…` o `$${#eq:…}` al aplicar.
- Aviso si cambia el id de ancla (referencias `{{…}}` pueden quedar huérfanas).

### B04-10 — Referencias

- Doble clic en el enlace (o panel estructura) → overlay: tipo fijo, slug destino, id ancla, texto, embed.
- **Buscar destino** vía `ReferenceSelectorModal` (eq, img, def, thm). **Demostraciones (`prf`):** solo manual.
- Ids de bloque `reference:@{start}` para referencias repetidas idénticas.

### B04-08 — Imágenes ancla

- Doble clic en la figura → overlay ancho: ancla, título, texto alternativo, URL; botón **Subir o reemplazar** (`ImageUploader`).
- Ensamblado `![alt](url){#img:…}` al aplicar; aviso si cambia el id (`{{img:…}}`).
- `buildEditorAnchorBlockIds.img` + `ImageAnchor` con `data-mindraxia-block-id`.

### B04-07 — Desplegables

- Doble clic en el desplegable (cabecera o borde) → overlay ancho con **título** + **contenido** y vista previa (`:::expand{Título}…:::` ensamblado al aplicar).
- Sin ancla; identidad de bloque por posición en el modelo (`expandable:block:@n`).

### B04-12 — Edición por campos (sin envoltorio)

- **Archivos:** [`editor-block-compose.ts`](../../src/lib/editor-block-compose.ts), `document-session.ts` (`editFields`, `updateEditFields`), [`ContextualEditOverlay.tsx`](../../src/components/editor/ContextualEditOverlay.tsx).
- **Tests:** `editor-block-compose.test.ts`, `document-session.test.ts`, `document-blocks.test.ts` (ecuaciones duplicadas vía `updateEditFields`).

### B04-01 — Párrafos

- Doble clic en párrafo (`p` / `div` con refs embed) → overlay **ancho** markdown + vista previa (`MarkdownRenderer` sin modo editor).
- Borrador vía `updateDraft` (sin `editFields`); `apply` sustituye solo el rango del bloque `paragraph`.
- Marcador DOM: `findBlockForAstPosition` en [`MarkdownRenderer.tsx`](../../src/components/MarkdownRenderer.tsx).

### B04-02 — Títulos ATX y marcadores de sección

- **Título ATX** (`heading`): campos nivel (H1–H6) + texto; ensamblado en [`editor-prose-compose.ts`](../../src/lib/editor-prose-compose.ts); doble clic en `h1`–`h6` con prioridad al bloque `heading` del modelo.
- **Marcador** (`section`): `[[section:…]]` / `[[subsection:…]]` vía `kind: sectionMarker`; edición desde panel **Estructura** o doble clic en `h2`/`h3` enlazados por `sectionsMap` si no hay línea ATX.
- Nota en overlay: el índice usa el marcador; no se sincroniza automáticamente con un `##` aparte.

### B04-09 — Gráficos (Plotly y GeoGebra)

- Doble clic en el gráfico o entrada en **Estructura** → overlay ancho.
- **Plotly** (`chart`): JSON del fence (`plotly2d` / `plotly3d` / variante `-anchor:`) + vista previa `PlotlyDiagram`.
- **GeoGebra** (`geogebra`): id de material (`geogebra:id` o cuerpo del fence) + iframe de previsualización.
- Compose en [`editor-chart-compose.ts`](../../src/lib/editor-chart-compose.ts); marcadores DOM en fences Plotly/GeoGebra del renderer.

## Requisito obligatorio (B04-03)

Doble clic en una ecuación ancla → editar LaTeX del cuerpo; metadatos en inputs. Aplicar o cancelar. Prohibido reconstruir LaTeX desde HTML. Vista previa KaTeX / bloque en el overlay mientras se editan los campos.

## Criterio de cierre del bloque completo

Los elementos principales se editan desde su representación renderizada (prosa, científicos, imágenes, referencias, desplegables y gráficos).

**Fuera de alcance B04 (deuda explícita):** inserción de bloques nuevos (párrafos, fences vacíos) — ver B06; enriquecimiento Plotly (anclas título en JSON) — ver B07.

## Validación

- `pnpm test`: **54** tests (prosa, gráficos, referencias, sesión).
- Manual Taylor: Teorema 2 / Definición 1 — comprobar que no aparece `:::` en el textarea; cambiar título y cuerpo; Ecuación 1 — solo LaTeX en cuerpo; guardar y sync.