# B02 — Fundamentos y arquitectura de edición

**Estado del bloque:** Done  
**Dependencias:** B01 cerrado  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)

## Objetivo

Establecer la infraestructura para editar visualmente un documento sin perder la correspondencia con su Markdown original.

El sistema de posiciones no sirve solo para sustituir texto. Debe conservar la correspondencia entre el conocimiento original y sus representaciones visuales, como base de futuras digresiones, zoom, reutilización y navegación.

## Precisión transversal

Los rangos `start` y `end` se refieren siempre al Markdown original. Nunca al texto preprocesado ni al HTML.

## Issues autorizados

### B02-01 — Definir el modelo de estado documental

- **Estado:** In Review
- **Objetivo:** un único estado Markdown, con edición y cambios pendientes.
- **Archivos previstos:** `src/lib/document-session.ts`; sin cambios de API ni Prisma.
- **Dependencias:** B01.
- **Aceptación:** el documento se representa como string Markdown; no hay segundo almacenamiento persistente; los cambios se notifican al editor.
- **Pruebas:** cargar un documento, modificar el string, comprobar que el valor notificado es el Markdown completo.
- **Riesgos:** introducir un AST persistente o un formato paralelo.

### B02-02 — Identificación de bloques

- **Estado:** In Review
- **Objetivo:** representación común de elementos editables, con contexto y procedencia.
- **Archivos previstos:** `src/lib/document-blocks.ts`; extender `src/lib/*-anchors.ts`.
- **Dependencias:** B02-01.
- **Aceptación:** cada bloque expone tipo, posición original, contenedor, ancla si existe y capacidad de edición. Se identifican párrafo, título, ecuación, definición, teorema, demostración, imagen, gráfico, referencia y desplegable.
- **Pruebas:** fixture con cada tipo; teorema con fórmulas internas; dos anclas distintas conservan identidad.
- **Riesgos:** parser paralelo que contradiga al renderer.

### B02-03 — Correspondencia con el código fuente

- **Estado:** In Review
- **Objetivo:** mapa de posiciones entre Markdown original, Markdown preprocesado, nodos del AST y elementos renderizados.
- **Archivos previstos:** `src/lib/source-map.ts`, `src/lib/markdown-preprocess.ts`; extractores con `match.index`; `MarkdownRenderer` reutiliza el preprocesado compartido.
- **Dependencias:** B02-02.
- **Aceptación:** `content.slice(start, end)` es el fragmento original. El mapa cubre transformaciones que insertan, eliminan o sustituyen texto. Prohibido reconstruir desde HTML. No hay un segundo parser incompatible con `MarkdownRenderer`.
- **Pruebas:** ecuación anclada, `$$` suelta, `$inline$`, definición, párrafo repetido, dos ecuaciones idénticas, caracteres especiales.
- **Riesgos:** usar posiciones del texto preprocesado como si fueran del original.

### B02-04 — Sistema de actualización de fragmentos

- **Estado:** In Review
- **Objetivo:** sustituir solo `[start, end)`.
- **Archivos previstos:** `src/lib/document-edit.ts`.
- **Dependencias:** B02-03.
- **Aceptación:** se sustituye el intervalo exacto; el exterior no cambia; tras cada modificación se recalculan posiciones; no se usan rangos obsoletos; los bloques anidados se conservan; varias sustituciones simultáneas no desplazan mal los índices.
- **Pruebas:** dos ediciones seguidas; dos reemplazos simultáneos; editar una fórmula interna de un teorema.
- **Riesgos:** solapamientos o índices desfasados.

### B02-05 — Sistema de selección y contexto

- **Estado:** In Review
- **Objetivo:** seleccionar un bloque, abrir y cerrar edición contextual, conservar su identidad.
- **Archivos previstos:** `src/lib/document-session.ts`.
- **Dependencias:** B02-03.
- **Aceptación:** hay un bloque seleccionado identificable; se puede abrir y cerrar el contexto; un cambio de selección no aplica cambios pendientes sin control. Las anclas usan su identificador. Los bloques sin ancla usan identidad contextual recalculada tras el parsing. No se introducen IDs persistentes en base de datos.
- **Pruebas:** seleccionar la segunda de dos ecuaciones iguales; cambiar de bloque con cambios pendientes; reparsear tras editar y recuperar la misma ancla.
- **Riesgos:** tratar la posición como identidad permanente.

### B02-06 — Gestión de errores y estados

- **Estado:** In Review
- **Objetivo:** tratar parsing incompleto, LaTeX inválido, cambios pendientes y cancelación.
- **Archivos previstos:** `src/lib/document-session.ts`.
- **Dependencias:** B02-01, B02-05.
- **Aceptación:** un fragmento inválido o incompleto no corrompe el documento; la preview puede fallar sin invalidar el original; cancelar restaura el estado anterior. Se distinguen código incompleto, error de renderizado, documento válido, cambios pendientes, cambios aplicados y edición cancelada.
- **Pruebas:** `\frac{a}{` no pierde código; cancelar; bloque sin cierre.
- **Riesgos:** bloquear la escritura o aplicar un fragmento a medias.

## Pruebas de integridad mínimas

| Caso | Resultado esperado |
|---|---|
| Dos ecuaciones idénticas | Se edita la seleccionada |
| Dos anclas diferentes | Se conserva cada identidad |
| Fórmula con `align` | Se preserva todo el entorno |
| Teorema con fórmulas internas | No se confunden rangos |
| Referencias dentro de bloques | No se alteran |
| Texto con caracteres especiales | No se corrompen posiciones |
| Edición consecutiva de bloques | Rangos actualizados |
| Fórmula incompleta | No se pierde el código |
| Cancelación | Se recupera el contenido anterior |

## Criterio de cierre

Existe infraestructura capaz de identificar un elemento renderizado, localizar su fuente original y modificar exclusivamente ese fragmento. La batería de integridad debe pasar.

B02 no se cierra mientras B02-07 no esté validado.

## B02-07 — Hardening de correspondencia e identidad

**Estado:** Implementado — pendiente de revisión y cierre conjunto con B02  
**Dependencias:** B02-01 a B02-06

### Objetivo

Garantizar que el mapa de posiciones, la segmentación y la sesión de edición mantengan una relación coherente con el Markdown original incluso después de transformaciones y ediciones.

### Hallazgos que lo motivan

- En un fence `math-anchor`, el `a+b` interior se traduce hoy al inicio del bloque original, no a su posición real. El tramo transformado se trata como opaco.
- `replaceBlock` puede dejar `selectedId = 'equation:uno'` aunque ese id ya no exista.
- `documentValidityOf` clasifica el Markdown entero con reglas de llaves y delimitadores, así que un `{` en prosa puede marcar el documento como incompleto.
- `document-blocks.ts` combina parsers existentes con regex propias de `$$`, `$...$`, fences y títulos. Esa frontera no está documentada.

### Orden de trabajo (ejecutado)

1. B02-07-01 Correspondencia  
2. B02-07-02 Identidad  
3. B02-07-03 Pruebas  
4. B02-07-04 Segmentador (documentación)  
5. B02-07-05 Validez contextual  

### B02-07-01 — Correspondencia exacta, de bloque y sintética

- **Estado:** Done (pendiente validación)
- **Objetivo:** que el mapa distinga el tipo de correspondencia y no presente como exacta una posición que solo es de bloque.
- **Archivos previstos:** `src/lib/source-map.ts`, `src/lib/markdown-preprocess.ts`; el texto preprocesado no cambia.
- **Dependencias:** B02-03.
- **Diseño propuesto:**
  - `exact`: el carácter procesado tiene un origen inequívoco en el Markdown original. Ejemplo: `a+b` conservado dentro del fence.
  - `block`: el fragmento procesado representa un bloque original completo, sin posiciones interiores recuperables. Ejemplo: un tramo reescrito cuyo interior ya no es alineable carácter a carácter.
  - `synthetic`: contenido generado por el preprocesador que no existe en el original. Ejemplo: `` ```math-anchor:uno `` o `{{HIGHLIGHT_YELLOW_START}}`.
- **Aceptación:** la API devuelve `exact` \| `block` \| `synthetic` (`mapProcessedOffsetToMeta`). Un offset sintético no se presenta como exacto. Si el interior se conservó, se recupera su posición original. Si `trim()` eliminó caracteres, **no** se inventa correspondencia para esos caracteres. Tras reescritura opaca, `block`.
- **Pruebas:** ecuación anclada con `a+b` interior; sección `[[section:Nombre]]` cuyo título se conserva; resaltado `==texto==`; transformación que combine original conservado, inserción y sustitución.
- **Riesgos:** inventar una correspondencia carácter a carácter donde el preprocesador alteró el contenido (`trim()`, normalización de ids).

### B02-07-02 — Identidad de sesión sin ids obsoletos

- **Estado:** Done (pendiente validación)
- **Objetivo:** tras editar, la selección apunta al bloque resultante o a `null`. Nunca a un id inexistente.
- **Archivos previstos:** `src/lib/document-session.ts`, `src/lib/document-blocks.ts`.
- **Dependencias:** B02-05, B02-07-01 no es bloqueante, pero conviene cerrarlo antes.
- **Aceptación:** la identidad **no** depende solo del `source`. Se usan ancla (si única), tipo, `parentId`, rango editado y solapamiento. Dos bloques con el mismo contenido no se desambiguán por texto. Si persiste la ambigüedad, `selectedId = null`. `resolveSelectionAfterEdit` unifica `replaceBlock` y `apply`. Nunca conservar un id inexistente.
- **Pruebas:** quitar `$${#eq:uno}` y dejar `$$...$$`; comprobar que la selección no conserva `equation:uno`.
- **Riesgos:** reasignar la selección a otro bloque parecido.

### B02-07-03 — Pruebas de integración del hardening

- **Estado:** Done (pendiente validación)
- **Objetivo:** cubrir los casos límite que las 18 pruebas actuales no ejercitan.
- **Archivos previstos:** `src/lib/*.test.ts`.
- **Dependencias:** B02-07-01, B02-07-02.
- **Aceptación:** además de los casos anteriores, cada edición verifica integridad del string (`verifyReplacementIntegrity`: anterior, sustituido y posterior intactos; contenedor no alterado al editar hijo).
- **Riesgos:** dar por cerrado B02 solo porque aumente el número de pruebas.

### B02-07-04 — Límites del segmentador respecto a remark

- **Estado:** Done (documentación en `editor-architecture.md`; sin reescritura del parser)
- **Objetivo:** documentar qué reconoce `document-blocks.ts`, qué delega a los parsers existentes y qué ocurre si remark interpreta otra cosa.
- **Archivos previstos:** `docs/editor-architecture.md`. Sin reescribir ahora la segmentación sobre el AST.
- **Dependencias:** B02-02.
- **Aceptación:** queda escrito el inventario de estructuras, la fuente de cada una y la regla ante divergencia: el Markdown original y `MarkdownRenderer` prevalecen; el segmentador no introduce un dialecto nuevo.
- **Riesgos:** convertir las regex de párrafos y títulos en un parser paralelo.

### B02-07-05 — Validez contextual del contenido incompleto

- **Estado:** Done (pendiente validación)
- **Objetivo:** evaluar incompletitud según el fragmento en edición, no sobre el documento entero.
- **Archivos previstos:** `src/lib/document-session.ts`.
- **Dependencias:** B02-06.
- **Aceptación:** `documentValidity` describe el documento (hoy `valid` salvo reglas estructurales futuras). `previewStatus` / `classifyDraft` solo sobre el borrador en edición. Coexisten validez global y estado temporal del fragmento.
- **Pruebas:** documento con `{` en un párrafo; edición de fórmula incompleta.
- **Riesgos:** seguir usando `classifyDraft` sobre `Post.content` completo.

### Criterio de cierre de B02-07

Ninguna selección apunta a un bloque inexistente. Ningún rango se presenta como exacto cuando solo existe correspondencia de bloque. Las ediciones preservan el contenido exterior. Las pruebas cubren los casos descritos.

## Estado

**B02:** Done.  
**B02-07:** Cerrado con `pnpm test` 26/26 y shell B03 consumiendo `document-session` / `identifyDocumentBlocks`.  
**B03:** Done — ver [`B03-visual-editor.md`](B03-visual-editor.md).
