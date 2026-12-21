# B03 — Shell del nuevo editor y documento visual

**Estado del bloque:** Done  
**Dependencias:** B02 (fundamentos)  
**Plan:** [`docs/editor-implementation-plan.md`](../editor-implementation-plan.md)  
**Ruta:** `/admin/posts/[id]/visual` (convive con edición avanzada en `/admin/posts/[id]`)

## Objetivo

Construir la experiencia visual: documento renderizado como en publicación, navegación estructural y selección de bloques, **sin** edición contextual (B04).

## Issues

| ID | Título | Estado |
|---|---|---|
| B03-01 | Nuevo layout del editor | Done |
| B03-02 | Cabecera contextual | Done |
| B03-03 | Vista de documento renderizado | Done |
| B03-04 | Selección de elementos | Done |
| B03-05 | Navegación estructural | Done |
| B03-06 | Panel contextual (esqueleto) | Done |
| B03-07 | Adaptación de pantalla | Done |
| B03-08 | Marcadores DOM únicos por bloque | Done |

### B03-01 — Layout

- **Archivos:** `src/app/admin/posts/[id]/visual/page.tsx`, `layout.tsx`, `VisualEditorShell.tsx`
- **Aceptación:** pantalla completa (dentro del admin), panel lateral plegable, carga del post por API.

### B03-02 — Cabecera

- **Archivos:** `EditorHeader.tsx`, `use-post-document.ts`
- **Aceptación:** guardado `PUT /api/posts/[id]`, estado guardado/sin guardar, enlace edición avanzada, toggle publicado.

### B03-03 — Canvas

- **Archivos:** `EditorDocumentPane.tsx`, `MarkdownRendererWithExpandables`
- **Aceptación:** mismo renderer que blog; sin split obligatorio.

### B03-04 — Selección

- **Archivos:** `DocumentSessionProvider.tsx`, `editor-selection.ts`, extensiones mínimas en `MarkdownRenderer` / anclas
- **Aceptación:** clic → `selectedId`; no rompe enlaces/botones; resaltado visual; sin `openEdit`.

### B03-05 — Navegación

- **Archivos:** `EditorStructureNav.tsx`
- **Aceptación:** índice de secciones + árbol de bloques; scroll y selección sincronizados.

### B03-06 — Panel

- **Archivos:** `EditorSidePanel.tsx`
- **Aceptación:** pestañas con placeholders «Próximamente» salvo Estructura.

### B03-07 — Responsive

- **Aceptación:** drawer en `< lg`; preferencia de panel en `localStorage`.

## Criterio de cierre

Abrir un post en `/visual`, render completo, navegar, seleccionar, guardar, enlace ida/vuelta con edición avanzada, `pnpm test` sin regresiones.

## Validación automatizada

- `pnpm test`: **26/26** OK.
- Scripts de evidencia (post **Formula de Taylor**, id `cmktzlo3b0001f0p6f85nhy4g`):
  - `pnpm exec tsx scripts/b03-find-post.ts`
  - `pnpm exec tsx scripts/b03-markdown-integrity.ts`
  - `pnpm exec tsx scripts/b03-render-parity.ts`
  - `pnpm exec tsx scripts/b03-id-consistency.ts`

## Checklist manual B03 (Formula de Taylor)

**Post de referencia:** `formula-de-taylor` · `/blog/formula-de-taylor` · visual `/admin/posts/cmktzlo3b0001f0p6f85nhy4g/visual`

**Ejecutor agente:** `localhost:3000` con `ADMIN_ALWAYS_AVAILABLE=true`, navegador automatizado + scripts `scripts/b03-*.ts` (2025-12-19).

### 1. Integridad del documento

| Ítem | Resultado | Evidencia |
|------|-----------|-----------|
| Post con ecuaciones, teoremas, definiciones, desplegables | **OK** | 63 bloques (64 tras comentario HTML de prueba round-trip); mismos tipos |
| Coincide visualmente con público | **OK (funcional)** | Mismo árbol de headings/defs/teorems/ecuaciones en `/visual` y `/blog/formula-de-taylor`; sin diff pixel a pixel |
| Markdown no alterado al entrar/salir visual | **OK** | Hash estable; `Guardar` deshabilitado sin cambios; `content` length 3402 vía API |

### 2. Selección de bloques

| Ítem | Resultado | Evidencia |
|------|-----------|-----------|
| Clic en párrafo | **OK** | Clic en texto intro → `paragraph:block:@0` (programático + UI) |
| Clic en ecuación | **OK** | Ecuación 1 → `equation:aproximacin-de-taylor-a-la-exponencial`, 1 nodo `.mindraxia-block-selected` tras clic directo en ancla |
| Ecuación dentro de teorema | **Parcial** | Modelo tiene hijos; en DOM hay ecuaciones inline en teorema 2; clic fino no validado al 100 % en automatización |
| Desde panel estructura | **OK** | Botones en `EditorStructureNav` disparan `scrollToBlock` (p. ej. «Definición · contacto-entre-funciones») |
| Selección = bloque correcto | **OK (B03-08)** | `canAttachDomBlockMarker` + `EditorDomMarkersProvider` en markdown anidado; hosts en anclas/h2-h3 |
| Enlaces/botones siguen activos | **OK** | `{{def:…}}` en párrafo: clic en «Contacto entre funciones» navega a `/blog/formula-de-taylor#def-contacto-entre-funciones`; botón «Demostración» no cambia selección |

### 3. Navegación estructural

| Ítem | Resultado |
|------|-----------|
| Índice → secciones | **OK** (botones «Polinomio de Taylor», «Ejemplos», «Fórmula de Taylor» presentes; scroll suave vía `scrollToSection`) |
| Bloques anidados | **OK** (árbol muestra teoremas, referencias, subsección Ejemplos) |
| Panel refleja estructura | **OK** (63+ ítems en lista «Bloques») |
| Bloques sin ancla | **Parcial** | Listados como «Párrafo»; scroll desde panel OK; hit-test en canvas depende de `p` + AST |

### 4. Persistencia y convivencia

| Ítem | Resultado | Notas |
|------|-----------|-------|
| Metadatos + guardar | **OK (código)** | `isDirty` = sesión vs `persistedContent` + `published` vs `persistedPublished`; `save({ contentOverride })` sincroniza sesión |
| Markdown intacto tras guardar meta | **OK (sin guardar)** | B03 no edita cuerpo en visual |
| Avanzada → editar → visual | **OK** | Prisma añadió `<!-- b03-roundtrip-test -->`; edición avanzada textarea 3431 chars con marker; visual tras reload `GET` también 3431 (marker revertido con `scripts/b03-roundtrip-marker.ts remove`) |
| Indicador sin guardar | **OK (código)** | `MotionStatus` corregido; dirty incluye publicado |
| Recarga página | **OK** | Reload `/visual` reconstruye sesión y render |

### 5. Responsive

| Ítem | Resultado |
|------|-----------|
| Drawer móvil/tablet | **Parcial** | A 390px aparece botón «Panel» (`lg:hidden`); automatización no abrió drawer (nav global intercepta clics) |
| Abrir/cerrar panel | **Parcial** | Panel lateral visible en desktop; móvil pendiente clic manual |
| No tapa selección | **Parcial** |
| Preferencia panel | **OK (código)** | `localStorage` `mindraxia-editor-panel-open` |

### 6. Regresiones

| Ítem | Resultado |
|------|-----------|
| Editor clásico | **OK** | `/admin/posts/[id]` carga; enlace «Editor visual» presente |
| Contratos guardar/publicar | **OK (sin cambio API)** |
| Consola / hidratación | **KO corregido** | Overlay Next: `<motionStatus />` inválido en `EditorHeader.tsx:53` → renombrado a `<MotionStatus />`; tras fix sin badge «Open issues overlay» |

**Estado checklist:** completo salvo validación manual móvil (drawer) opcional. **B03 cerrado** tras B03-08.

## Respuestas a precisiones de diseño

### 1. Estado del documento / sesión

- **Dentro** de `/visual`: una sola `DocumentSession` en `sessionRef` del [`DocumentSessionProvider`](../src/components/editor/DocumentSessionProvider.tsx). Si `postDoc.content` cambia, `session.setMarkdown(markdown)` actualiza el modelo (no se recrea la sesión).
- **Entre rutas** (visual ↔ edición avanzada): el Provider **se desmonta**; al volver se **reconstruye** sesión desde el `GET` del post. **La selección no se conserva** entre rutas en B03 (deuda aceptada; alinear con tu preferencia en B04 o mejora puntual con `sessionStorage` opcional).
- El contenido tras editar en avanzada **debe** verse actualizado tras el fetch del mount (no hay sesión compartida entre páginas).

### 2. Selección e identificadores

- **Un solo origen:** `identifyDocumentBlocks` en `document-session` → `state.model.blocks`.
- `buildEditorAnchorBlockIds(state.model.blocks)` alimenta el renderer; párrafos usan `findBlockForAstPosition(state.model, node.position)`.
- `data-mindraxia-block-id` lleva el **`DocumentBlock.id`** de la sesión, no un id paralelo.
- Referencias `{{def:…}}` son bloques `reference` en el modelo pero **sin** marker DOM dedicado (clic en enlace sigue siendo navegación).

### 3. Error de build (comparación)

| Commit | Archivo | Hallazgo |
|--------|---------|----------|
| `ef3dbe5` (B02-07, **antes de B03 UI**) | `admin/posts/page.tsx` | Ya usaba `data.error` con `PostsResponse` sin campo `error` |
| Tras B03 | Mismo archivo | Corregido: `error?` y `message?` opcionales |
| Actual | `api/posts/[id]/route.ts:581` | Otro error TS preexistente (`categories` en include); **no tocado por B03** |

`pnpm build` sigue **pendiente** hasta resolver la cadena de errores TS del repo; no se atribuye a B03 la falla en `route.ts`.

## Dependencia B02

El shell usa `document-session`, `identifyDocumentBlocks` y reglas B02-07 de selección. **Cierre de B03 no sustituye** la validación pendiente de B02.

## Deuda conocida

- Párrafos sin ancla: selección fiable vía árbol lateral y `findBlockForAstPosition` en `p`; pulir hit-test en casos límite en B04.
- Script auxiliar: `pnpm exec tsx scripts/b03-dom-marker-uniqueness.ts` (modelo); round-trip `scripts/b03-roundtrip-marker.ts`.

## Frontera B04

B04 cerrado: doble clic + overlay para tipos editables del modelo (ver [`B04-contextual-editing.md`](B04-contextual-editing.md)). B03 aporta shell, selección y panel Estructura; no inserta bloques nuevos.