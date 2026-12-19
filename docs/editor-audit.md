# Auditoría del editor actual (Fase 0)

**Estado:** Primer entregable de [`docs/editor-implementation.md`](editor-implementation.md)  
**Fecha:** 2026-12-19  
**Alcance:** inspección de código. No incluye reescritura del editor.

Este informe describe el sistema real. La propuesta de integración respeta [`docs/harness.md`](harness.md) y [`docs/editor-spec.md`](editor-spec.md).

---

## 1. Arquitectura actual

El contenido vive en `Post.content` como Markdown. El editor no persiste un AST ni un segundo formato.

```
Páginas admin (new / [id])
  └─ MarkdownEditor  (estado: string)
        ├─ textarea (fuente)
        ├─ MarkdownRenderer (preview; mismo motor que el blog)
        ├─ ReferenceSelectorModal
        └─ ImageUploader (montado, sin control que lo abra)

Guardar → POST /api/posts  o  PUT /api/posts/[id]
  └─ Post.content
        └─ syncPostEquations / Images / Definitions / Theorems / Proofs
```

### 1.1 Páginas

| Página | Contrato con el editor |
|---|---|
| `src/app/admin/posts/new/page.tsx` | `value`, `onChange`, `onSave`, `onSaveAndContinue`, `saving`. **No** pasa `postId` ni `currentPostSlug` |
| `src/app/admin/posts/[id]/page.tsx` | Lo mismo, más `postId` y `currentPostSlug={slug}` |

Validación de página: título ≥ 3, slug `^[a-z0-9-]+$`, contenido ≥ 10. Crear usa `POST /api/posts`; editar usa `PUT /api/posts/[id]`. Relacionados y asociados viven fuera del editor.

### 1.2 MarkdownEditor

Archivo: `src/components/MarkdownEditor.tsx` (~1985 líneas).

- Estado documental: el string `value` del padre.
- Vistas: `edit` | `preview` | `split` (por defecto `split`).
- Inserción: `insertText` y `applyFormat` sobre `selectionStart` / `selectionEnd` del textarea.
- Preview: `<MarkdownRenderer content={value} currentSlug={currentPostSlug} enableLineMapping={view === 'split'} />`.
- Sync cursor → preview: `useEditorPreviewSync`, solo en split.

### 1.3 MarkdownRenderer

Archivo: `src/components/MarkdownRenderer.tsx`. Único motor de presentación. El blog público lo usa a través de `MarkdownRendererWithExpandables`.

Pipeline:

1. Extraer anclas y referencias con los `extract*` de `src/lib/*-anchors.ts`.
2. Preprocesar: secciones, ecuaciones, imágenes, definiciones, teoremas, demostraciones, desplegables.
3. Sustituir `==texto==` y `::texto::` por placeholders de resaltado.
4. `react-markdown` + `remark-gfm` + `remark-math` + `rehype-katex`.
5. Los fences especiales (`math-anchor:`, `definition-anchor:`, `plotly2d`, `geogebra:`, etc.) se convierten en componentes `*Anchor`, Plotly o GeoGebra.

El preprocesado **reescribe** el Markdown antes de parsearlo. El AST de remark describe el texto preprocesado, no el original.

### 1.4 Parsers y sync

| Tipo | Parser | Sync |
|---|---|---|
| Ecuación | `markdown-anchors.ts` | `sync-equations.ts` |
| Imagen | `image-anchors.ts` | `sync-images.ts` |
| Definición | `definition-anchors.ts` | `sync-definitions.ts` |
| Teorema | `theorem-anchors.ts` | `sync-theorems.ts` |
| Demostración | `proof-anchors.ts` | `sync-proofs.ts` |
| Sección | `section-anchors.ts` | no hay tabla |
| Desplegable | `expandable-anchors.ts` | no hay tabla |

Los `extract*` devuelven `fullMatch` (el fragmento original) y metadatos. **No devuelven offset de inicio ni de fin.** Los regex recorren el documento con `exec`, así que el índice existe en tiempo de parseo (`match.index`) pero hoy se descarta.

Los syncs hacen upsert por `(postId, anchorId)` y borran huérfanos. Un fallo de sync no revierte el guardado del post.

### 1.5 Contratos de API que el editor no debe romper

- `POST /api/posts` y `PUT /api/posts/[id]`: el cuerpo lleva `content` completo.
- `GET /api/posts/[id]`, `/equations`, `/images`, `/definitions`, `/theorems`.
- Listados globales `/api/equations`, `/api/images`, `/api/definitions`, `/api/theorems`.
- `POST /api/posts/[id]/images` para subir ficheros (requiere `postId`).
- Relacionados: `/api/posts/[id]/related` (fuera del editor).

---

## 2. Funcionalidades que deben preservarse

- Markdown como única fuente de verdad.
- Formatos actuales de anclas y referencias (`$${#eq:…}$$`, `:::definition`, `{{eq:…}}`, `|embed`, etc.).
- Preview fiel al blog, con KaTeX, anclas numeradas, Plotly y GeoGebra.
- Plantillas de inserción que ya existen (aunque algunas no tengan botón).
- Selector de referencias (ecuaciones, imágenes, definiciones, teoremas).
- Subida de imágenes cuando hay `postId`.
- Guardado, publicación, borradores, `authorId`, posts asociados y relacionados.
- Compatibilidad con todos los posts ya guardados.

Funciones del editor actual que hay que conservar o recuperar:

**Con control visible:** negrita, cursiva, subrayado, tachado, resaltado amarillo/rosa, listas, enlace, select de expresiones LaTeX, select de anclas, select de estructura, select de gráficos, guardar / guardar y continuar.

**Sin control visible (código muerto o inaccesible):** fórmula inline/bloque, `\tag`, integral, matriz 2×2, `align`, `cases`, sumatoria, ecuación con nombre, fracción compleja, plantillas de imagen, código, encabezados, `ImageUploader`. El drawer «Herramientas» está vacío. Las referencias solo se abren desde el botón flotante, que aparece al hacer scroll.

---

## 3. Componentes reutilizables

| Componente | Uso en el nuevo editor |
|---|---|
| `MarkdownRenderer` | Vista visual del documento. No crear un segundo renderer |
| `MarkdownRendererWithExpandables` | Índice y control de desplegables, si el shell visual lo necesita |
| `*Anchor` / `*Reference` | Presentación de entidades y enlaces |
| `PlotlyDiagram` / GeoGebra en el renderer | Gráficos |
| `src/lib/*-anchors.ts` | Identificar bloques científicos y su `fullMatch`. Extender para devolver rangos; no duplicar regex |
| `normalizeAnchorId` | Seguir usándola en cualquier enlace o búsqueda |
| `sync-*.ts` | Siguen disparándose al guardar el Markdown completo |
| `ReferenceSelectorModal` | Selector de referencias; hay que poder abrirlo sin depender del scroll |
| `ImageUploader` | Subida; hay que darle un control de apertura |
| Páginas `new` y `[id]` | Mismos contratos `value` / `onChange` / guardado |
| `CategorySelector` | Metadatos; no forma parte del editor de contenido |

`useEditorPreviewSync` sirve al split actual. El editor visual no necesita esa sync de línea; sí necesita un mapa bloque ↔ rango de origen, que este hook no proporciona.

---

## 4. Componentes que requieren refactorización

1. **`MarkdownEditor.tsx`** — monolito. Mezcla toolbar, plantillas, preview, modales y guardado. El nuevo shell debe sustituir la experiencia, no el contrato con las páginas.
2. **Mapeo de origen** — `getLineRangeForText` busca la primera aparición del texto renderizado. Falla con párrafos repetidos, con el preprocesado y con KaTeX (el texto visible no es el Markdown).
3. **`*-anchors.ts`** — añadir `start`/`end` (o equivalente) sin cambiar la sintaxis ni `fullMatch`.
4. **`ReferenceSelectorModal`** — reutilizar; corregir el acceso y la inconsistencia de referencias `eq` en edición (siempre escribe `slug/id` si hay `postId`).
5. **`ImageUploader`** — reutilizar; conectar un punto de entrada.
6. **Páginas de creación** — el primer guardado sigue siendo necesario para obtener `postId` antes de subir imágenes. El shell nuevo no debe cambiar ese contrato.

No hace falta refactorizar las APIs ni Prisma para la primera fase.

---

## 5. Riesgos técnicos

1. **El AST de remark no apunta al Markdown original.** El preprocesado convierte `$${#eq:id}…$$` en un fence `math-anchor:`. Las posiciones de remark son del texto ya transformado. Un mapa de bloques debe construirse sobre el original, reutilizando los `extract*` actuales.
2. **Párrafos y títulos no tienen parser propio.** Hoy solo existen como Markdown estándar. Segmentarlos exige reglas alineadas con el renderer (párrafos separados por línea en blanco, `#` de título), no un dialecto nuevo.
3. **Edición contextual vs. fuente.** Si al editar un párrafo se reescribe el documento entero con un serializador, se pueden alterar delimitadores, espacios o anclas. Hay que sustituir solo el rango `[start, end)`.
4. **Ecuaciones sin ancla.** `$$…$$` y `$…$` las pinta remark-math. No pasan por `extractAnchors`. El editor contextual de ecuaciones debe cubrir ambos casos: display suelto y ecuación anclada.
5. **Referencias inline.** `{{eq:…}}` vive dentro de un párrafo. Seleccionar «el párrafo» y seleccionar «la referencia» son dos rangos distintos.
6. **Creación sin `postId`.** Referencias del propio post e imágenes no están disponibles hasta el primer guardado.
7. **CodeMirror 6 no está en el proyecto.** Introducirlo es una dependencia nueva. Encaja en el modo avanzado y en la edición contextual de código; no debe convertirse en un segundo modelo de contenido.
8. **Doble editor durante la transición.** Hay que poder volver al textarea actual hasta superar las pruebas de compatibilidad.
9. **KaTeX y selección.** Un clic sobre una fórmula renderizada debe resolver el bloque `$$` o `$` de origen, no el HTML de KaTeX.

---

## 6. Propuesta de integración

### 6.1 Principio

Un solo string Markdown. La vista visual y el modo avanzado leen y escriben ese string. El renderer sigue siendo `MarkdownRenderer`. El guardado sigue enviando `content` completo a las APIs actuales.

### 6.2 Mapa de bloques (pieza nueva, imprescindible)

Nuevo módulo, por ejemplo `src/lib/document-blocks.ts`, que:

1. Recorre el Markdown original.
2. Localiza primero los bloques científicos con los parsers existentes, conservando `match.index` y `fullMatch.length`.
3. En los huecos restantes, segmenta títulos y párrafos con las mismas convenciones que el renderer.
4. Devuelve una lista ordenada:

```ts
type DocumentBlock = {
  id: string;
  type: 'paragraph' | 'heading' | 'equation' | 'definition' | 'theorem' | 'proof' | 'image' | 'chart' | 'reference' | 'expandable' | 'section';
  start: number;
  end: number;
  source: string; // content.slice(start, end)
};
```

No es un parser paralelo de anclas: reutiliza los regex y `normalizeAnchorId` ya existentes. No sustituye a `MarkdownRenderer`.

Sustituir un bloque:

```ts
content.slice(0, start) + nextSource + content.slice(end)
```

Así el resto del documento no se reconstruye.

### 6.3 Shell visual (primera implementación funcional)

Según el plan: shell visual + edición contextual de **párrafos y ecuaciones**.

- Vista por defecto: documento renderizado con `MarkdownRenderer`. El documento renderizado es la interfaz de edición.
- Clic directo en un párrafo o en una ecuación → editor contextual del fragmento original. No hace falta un botón de «Editar».
- Clic en una fórmula KaTeX: abre el editor LaTeX con el Markdown original (delimitadores, ancla, descripción). Prohibido reconstruir el LaTeX desde el HTML.
- Durante la edición de la fórmula se muestra previsualización KaTeX. El autor aplica o cancela. Al aplicar solo se sustituye el rango del bloque.
- Cada bloque conserva `start`/`end`, tipo e identidad, para no perder procedencia (base futura de digresiones).
- Modo avanzado: Markdown completo. CodeMirror 6 es la candidata; el textarea actual puede servir de puente hasta evaluarla.
- El editor anterior permanece accesible (flag o pestaña) hasta validar compatibilidad.

Las páginas `new` y `[id]` siguen pasando `value` / `onChange`. El shell nuevo puede vivir dentro de `MarkdownEditor` o al lado, sin cambiar el guardado.

### 6.4 Fases siguientes (no ahora)

1. Resto de bloques: títulos, definiciones, teoremas, demostraciones, imágenes, gráficos, referencias, desplegables.
2. Herramientas contextuales: `/`, formato, plantillas, referencias, anclas, imágenes, Plotly, GeoGebra, índice.
3. Recuperar funciones huérfanas del editor actual.
4. Digresiones y composición: no implementar; no cerrar el mapa de bloques a un único documento plano.

### 6.5 Evaluación de CodeMirror 6

Adecuada para el modo avanzado (resaltado, atajos, LaTeX) y para el editor contextual de código. No debe renderizar el documento publicado: eso sigue siendo `MarkdownRenderer` + KaTeX. Decisión de dependencia: posponerla a la fase del modo avanzado si el primer shell puede validar párrafos y ecuaciones con un editor de fragmento más simple.

---

## 7. Plantilla del harness aplicada a este cambio

1. **Estado actual:** editor split con textarea + preview; Markdown en `Post.content`; anclas sincronizadas al guardar.
2. **Problema:** la escritura no es visual; el código y el preview están partidos; faltan controles; no hay mapa fiable bloque ↔ origen.
3. **Comportamiento deseado:** documento renderizado, edición contextual del fuente, modo Markdown completo, mismos formatos y APIs.
4. **Se reutiliza:** renderer, parsers, syncs, modal de referencias, uploader, páginas y APIs.
5. **Se modifica:** `MarkdownEditor` (shell), parsers de anclas (añadir rangos), acceso a referencias e imágenes.
6. **Nuevo imprescindible:** mapa de bloques con rangos sobre el Markdown original. CodeMirror solo si se confirma en la fase avanzada.
7. **Compatibilidad:** posts existentes se abren igual; el Markdown no cambia de formato; el editor viejo no se borra hasta validar.
8. **Validación:** abrir posts actuales en el shell nuevo; clic en una fórmula renderizada abre el LaTeX original; previsualizar, aplicar y cancelar; editar un párrafo; guardar; comprobar preview público, anclas en BD y referencias `{{eq:…}}`.

---

## 8. Conclusión

La Fase 0 está completa. No se ha empezado la sustitución del editor.

La primera implementación funcional puede hacerse sin tocar el modelo de contenido: shell visual con `MarkdownRenderer`, mapa de bloques sobre el Markdown original, y edición contextual de párrafos y ecuaciones. El clic sobre una fórmula renderizada debe abrir su LaTeX original, con previsualización y aplicar/cancelar. Cada bloque debe conservar su procedencia. El resto de tipos de bloque y las herramientas se incorporan después, reutilizando lo que ya existe.

---

## 9. Evidencias de la auditoría

**Fecha de cierre documental:** 2026-12-19  
**Validación del usuario:** conclusiones arquitectónicas aprobadas.  
**Reproducción:** `pnpm exec tsx scripts/b01-audit-evidence.ts`

### 9.1. Dos ecuaciones idénticas

Documento de prueba:

```md
Antes

$$
a^2+b^2=c^2
$$

Medio

$$
a^2+b^2=c^2
$$
```

`indexOf('a^2+b^2=c^2')` devuelve `10`. La segunda aparición está en `36`. `getLineRangeForText` se queda con la primera coincidencia (`MarkdownRenderer.tsx`, búsqueda `indexOf`). No hay identidad posicional.

### 9.2. Los parsers descartan `match.index`

`extractAnchors` sobre dos anclas distintas devolvió solo estas claves: `anchorId`, `description`, `equation`, `fullMatch`. No hay `start` ni `end`. El mismo patrón aparece en `extractDefinitionAnchors`. El índice existe durante `regex.exec` (`match.index`) y hoy se tira.

### 9.3. El preprocesado altera el texto

Fixture con sección, resaltado, ecuación anclada, definición, referencia e imagen:

| Medida | Valor |
|---|---|
| Longitud original | 256 |
| Longitud preprocesada | 278 |
| Delta | +22 |
| `$${#eq:energia` en el original | sí |
| `$${#eq:energia` tras preprocesar | no |
| Fence `math-anchor:energia` | sí |
| `[[section:Introducción]]` tras preprocesar | no; pasa a `## Introducción` |

Las posiciones del AST de remark describen el texto de 278 caracteres, no el original de 256.

### 9.4. Otras evidencias de código

| Hallazgo | Evidencia |
|---|---|
| Markdown como única fuente | `Post.content`; páginas pasan `value` / `onChange` |
| `ImageUploader` sin apertura | No existe ninguna llamada a `setShowImageUploader(true)` |
| Referencias solo tras scroll | `setShowFloatingButton` depende de que la toolbar salga de vista; el modal se abre desde el botón flotante |
| Funciones sin control | `insertInlineFormula`, `insertBlockFormula`, `insertIntegral`, `insertAlignedEquations`, `insertCaseFunction`, `insertSummation`, `insertNamedEquation`, `insertComplexFraction`, `insertImageAnchor` están definidas y no se invocan desde la UI |
| CodeMirror ausente | `package.json` no incluye CodeMirror |
| Sync al guardar | `POST /api/posts` y `PUT /api/posts/[id]` llaman a los cinco `syncPost*` sobre `content` completo |
| Creación sin `postId` | `new/page.tsx` no pasa `postId` ni `currentPostSlug` |

### 9.5. Estado de B01

B01 queda cerrado. Las conclusiones arquitectónicas están validadas. La implementación del editor visual no forma parte de este bloque.
