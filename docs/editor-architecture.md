# Arquitectura del nuevo editor

**Estado:** B02 implementado, pendiente de validación  
**Plan:** [`docs/editor-implementation-plan.md`](editor-implementation-plan.md)  
**Auditoría:** [`docs/editor-audit.md`](editor-audit.md)

## Principio

El Markdown original es la única fuente de verdad. No hay AST persistente ni segundo almacén.

Los rangos `start`/`end` se refieren siempre al Markdown original. Nunca al texto preprocesado ni al HTML de KaTeX.

Este mapa no sirve solo para sustituir texto. Es la correspondencia entre el conocimiento original y sus representaciones visuales, base de futuras digresiones, zoom y reutilización.

## Piezas

| Módulo | Responsabilidad |
|---|---|
| `src/lib/source-map.ts` | Mapa original ↔ preprocesado. Cubre inserciones, borrados y sustituciones |
| `src/lib/markdown-preprocess.ts` | Mismo pipeline que `MarkdownRenderer`, más el mapa |
| `src/lib/document-blocks.ts` | Identifica bloques, contexto, ancla, contenedor y capacidad de edición |
| `src/lib/document-edit.ts` | Sustituye `[start, end)` y aplica varias sustituciones desde el final |
| `src/lib/document-session.ts` | Estado, selección, borrador pendiente, aplicar y cancelar |

`MarkdownRenderer` consume `preprocessMarkdown()`. El texto preprocesado no cambia.

## Identidad

- Con ancla: `tipo:anchorId` (`equation:energia`, `theorem:pitagoras`).
- Sin ancla: identidad contextual `tipo:block:@n` o `tipo:inline:@n`, recalculada tras cada parsing.
- La posición no es identidad permanente.
- No hay IDs nuevos en base de datos.

## Correspondencia

1. Los `extract*` conservan `match.index` como `start`/`end` originales.
2. El preprocesado produce un mapa por segmentos.
3. Un offset del texto preprocesado, o una posición del AST, se traduce al rango original.
4. Un elemento renderizado se resolverá en B03/B04 a través de esa posición preprocesada.

## Edición

- El documento confirmado no cambia mientras hay un borrador pendiente.
- Aplicar sustituye solo el fragmento y recalcula bloques.
- Cancelar restaura el snapshot.
- Una fórmula incompleta (`\frac{a}{`) puede fallar en preview sin invalidar ni perder el código.

## Harness

1. **Estado actual:** Markdown en `Post.content`; renderer con preprocesado; parsers sin rangos.
2. **Problema:** no había correspondencia fiable entre lo renderizado y el original.
3. **Deseado:** identificar un bloque, localizar su fuente y sustituir solo ese fragmento.
4. **Reutilizado:** parsers, `normalizeAnchorId`, pipeline de preprocesado, `MarkdownRenderer`.
5. **Modificado:** extractores (añaden rangos), preprocess (mapa), renderer (pipeline compartido).
6. **Nuevo:** mapa de posiciones, modelo de bloques, sesión documental.
7. **Compatibilidad:** formatos de anclas intactos; posts existentes se parsean igual.
8. **Validación:** `pnpm test` (23 pruebas de integridad, incluido B02-07).

## Correspondencia en el mapa (`source-map.ts`)

Cada tramo del texto preprocesado lleva un `CorrespondenceKind`:

| Tipo | Significado | Ejemplo |
|------|-------------|---------|
| `exact` | Offset procesado → carácter único en el original | `a+b` dentro de un fence `math-anchor` |
| `block` | Sin posición interior fiable; todo el tramo cae en un rango original | Replacements sin partes detalladas |
| `synthetic` | Generado en preprocess; no hay origen carácter a carácter | `` ```math-anchor:id ``, wrappers de resaltado |

`mapProcessedOffsetToMeta` expone el tipo. Los offsets sintéticos **no** se devuelven como exactos. Los espacios eliminados por `trim()` en fences no reciben correspondencia exacta (solo el cuerpo recortado).

## Segmentador vs remark (`document-blocks.ts`)

El modelo de bloques **no** usa el AST de remark. Fuentes:

| Estructura | Detección | Notas |
|------------|-----------|--------|
| Definición / teorema / prueba / ecuación / imagen anclada | `extract*` en `*-anchors.ts` | Misma regex que sync y renderer |
| Sección `[[section:]]` | `extractSections` | Preprocess la convierte en `##` |
| Expandible | `extractExpandableSections` | |
| Referencias `{{eq:…}}` etc. | `extract*References` | Tipo `reference` |
| Bloque código / Plotly / GeoGebra | `FENCE_REGEX` sobre original | Etiqueta `code`, `chart`, `geogebra` |
| Display `$$…$$` e inline `$…$` | Regex propias en `document-blocks.ts` | Pueden diferir de remark en casos límite |
| Títulos `#` | `HEADING_REGEX` | Tras preprocess de secciones |
| Párrafos | Heurística por líneas no reclamadas | No es un parser markdown completo |

**Regla ante divergencia:** el Markdown original y el pipeline de `MarkdownRenderer` prevalecen. El segmentador sirve para editar por rangos en el original; no define un dialecto nuevo. Una reescritura del segmentador sobre el AST queda fuera de B02-07.

## Limitaciones actuales

- UI shell y selección: `src/components/editor/` + `/admin/posts/[id]/visual` (B03). Edición contextual: B04.
- Párrafos y delimitadores `$`/`$$` en el segmentador pueden no coincidir con remark en casos raros (véase tabla anterior).
- Modo Markdown completo en `/visual` (B05): CodeMirror 6 + `document-session`; ver [`editor-issues/B05-advanced-markdown.md`](editor-issues/B05-advanced-markdown.md).
