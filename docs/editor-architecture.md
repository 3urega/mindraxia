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
8. **Validación:** `pnpm test` (18 pruebas de integridad).

## Limitaciones actuales

- La UI visual de selección y edición contextual pertenece a B03/B04.
- El mapa actual trata un tramo transformado como opaco: recupera el bloque, no el interior conservado. B02-07 debe distinguir correspondencia exacta, de bloque y sintética.
- `replaceBlock` puede conservar un `selectedId` que ya no existe. B02-07 debe impedirlo.
- CodeMirror sigue fuera de este bloque.
