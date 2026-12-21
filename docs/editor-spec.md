# Visión del nuevo editor de Mindraxia

**Estado:** Especificación funcional  
**Documento relacionado:** [`docs/vision.md`](vision.md) (sección 7)  
**Harness:** [`docs/harness.md`](harness.md)  
**Idioma:** Español

Este documento recoge las decisiones de producto del editor. Desarrolla la visión fundacional; no la sustituye. La implementación debe partir del editor y del renderer actuales, según [`docs/harness.md`](harness.md).

---

## 1. Propósito

El editor debe ser el principal instrumento para desarrollar y construir conocimiento dentro de Mindraxia.

No debe comportarse como un formulario tradicional de edición de artículos ni como un editor Markdown convencional.

Debe ofrecer una experiencia de escritura natural, visual y continua, manteniendo el control completo del autor sobre el contenido original.

## 2. Filosofía de edición

El editor seguirá tres principios fundamentales:

- **Control del contenido:** Markdown y LaTeX continúan siendo la fuente de verdad. El autor conserva el control sobre la sintaxis y las expresiones matemáticas.
- **Visualización continua:** el documento se presenta normalmente renderizado, con una apariencia próxima a su publicación definitiva.
- **Edición contextual:** el autor puede seleccionar cualquier elemento y acceder a su contenido original para modificarlo.

La experiencia será WYSIWYG con edición contextual del código fuente.

## 3. Experiencia de escritura

El documento se mostrará como un artículo terminado:

- Los párrafos aparecerán renderizados.
- Las ecuaciones se visualizarán mediante KaTeX.
- Los teoremas, definiciones y demostraciones tendrán su presentación definitiva.
- Las referencias aparecerán como enlaces.
- Los gráficos, imágenes y elementos interactivos se visualizarán directamente.

Al seleccionar un elemento, se podrá acceder a su edición específica.

El propio documento renderizado es la interfaz de edición. Hacer clic sobre un elemento renderizado debe bastar para entrar en su edición contextual, sin buscar antes una opción en una barra de herramientas.

En el **modo visual**, las ecuaciones ancla, definiciones, teoremas, demostraciones e **imágenes ancla** se editan por **campos** (ancla, título, cuerpo o alt/URL en imágenes): el sistema ensambla la sintaxis Mindraxia (`:::…`, `#eq:`, `![…]{#img:…}`, etc.) al aplicar. Las imágenes permiten **subir o reemplazar** archivo desde el overlay (mismo flujo que `ImageUploader` en admin). El overlay muestra **vista previa** (KaTeX, `MarkdownRenderer` o imagen) mientras se edita. Está prohibido reconstruir el LaTeX a partir del HTML de KaTeX. El **modo avanzado** (Markdown completo) conserva la fuente cruda.

Cada bloque editable conserva una correspondencia verificable con su posición en el Markdown original, para no perder identidad ni procedencia. Eso permitirá, más adelante, iniciar digresiones desde un elemento concreto.

### Edición contextual por tipo de elemento

| Elemento     | Comportamiento                       |
| ------------ | ------------------------------------ |
| Párrafo      | Markdown en overlay ancho con vista previa; `updateDraft` / apply por rango |
| Título       | ATX: nivel H1–H6 + texto (campos). Marcador `[[section:…]]` / `[[subsection:…]]` aparte; preview del preprocesado |
| Ecuación     | Campos ancla/título + LaTeX (cuerpo) |
| Definición   | Campos ancla/título + cuerpo Markdown |
| Teorema      | Campos ancla/título + cuerpo Markdown |
| Demostración | Campos ancla/título + cuerpo Markdown |
| Imagen       | Campos ancla/título/alt/URL; subida; vista previa |
| Gráfico      | Plotly: JSON del fence + preview; GeoGebra: id material + preview; doble clic o Estructura |
| Referencia   | Tipo fijo; destino (slug + id), texto, embed; buscador (no prf) |
| Desplegable  | Campos título + cuerpo Markdown      |

El sistema debe preservar el contenido original y evitar reconstrucciones innecesarias del documento.

## 4. Edición avanzada

En `/admin/posts/[id]/visual`, el modo **Markdown** (conmutador en la cabecera) edita el documento completo con CodeMirror 6; los cambios pasan por `document-session.setMarkdown` y comparten guardado con el modo visual.

La edición contextual (B04) y el Markdown completo leen y escriben el mismo `Post.content`; no hay segundo almacén.

El editor clásico (`/admin/posts/[id]` + `MarkdownEditor`) permanece como ruta legacy hasta integración B08.

## 5. Herramientas contextuales

Las herramientas aparecerán según el elemento seleccionado y el contexto de escritura.

Se contempla:

- Barra contextual de formato.
- Menú de inserción mediante `/`.
- Inserción de ecuaciones, definiciones, teoremas y demostraciones.
- Selector de referencias.
- Navegador de anclas.
- Inserción de imágenes.
- Herramientas para gráficos y GeoGebra.
- Consulta de documentos y entidades relacionadas.

No se pretende reproducir todas estas herramientas en una barra permanente.

## 6. Relación con el conocimiento multidimensional

El editor debe evolucionar para permitir crear exploraciones y digresiones desde cualquier punto del documento.

Debe facilitar:

- Crear una digresión desde un párrafo, concepto o entidad científica.
- Consultar y reutilizar contenido existente.
- Crear referencias e incrustaciones.
- Navegar entre el documento de origen y sus exploraciones.
- Componer nuevos documentos a partir de contenido previamente desarrollado.

Estas capacidades deben integrarse progresivamente, respetando la arquitectura existente.

## 7. Arquitectura y tecnología

La implementación debe partir del editor y renderer actuales.

Orientaciones iniciales:

- Evaluar CodeMirror 6 para edición contextual y avanzada.
- Mantener Markdown como fuente de verdad.
- Mantener KaTeX para matemáticas.
- Reutilizar MarkdownRenderer como motor de presentación.
- Incorporar un mecanismo de parsing que permita identificar bloques y sus rangos exactos de origen.
- Preservar el sistema actual de anclas, referencias y sincronización con PostgreSQL.

No se autoriza la sustitución del modelo de contenido ni del renderer sin una justificación técnica específica.

## 8. Criterio de aceptación

El nuevo editor debe permitir escribir y consultar un documento en su presentación final, entrar en el código original de cualquier elemento para modificarlo y continuar trabajando sin perder el contexto.

La experiencia debe ser adecuada tanto para artículos convencionales como para desarrollos científicos extensos, con fórmulas y demostraciones matemáticas complejas.
