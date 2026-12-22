# Mindraxia — Plan de implementación del nuevo editor

**Estado:** Plan de desarrollo  
**Idioma:** Español  
**Especificación funcional:** `docs/editor-spec.md`  
**Harness de desarrollo:** `docs/harness.md`  
**Documento de planificación:** `docs/editor-implementation-plan.md`

---

# 1. Objetivo del plan

Organizar la refactorización del editor de Mindraxia en bloques de desarrollo independientes.

Cada bloque debe dividirse en issues pequeños, concretos y verificables.

El objetivo es permitir que un agente de desarrollo pueda trabajar progresivamente, manteniendo el control sobre la arquitectura y evitando cambios demasiado grandes o difíciles de validar.

## 1.1. Organización del trabajo

La jerarquía será:

- Proyecto: Nuevo editor de Mindraxia.
  - Bloques: unidades funcionales de desarrollo.
    - Issues: tareas concretas de implementación.
      - Criterios de aceptación.
      - Pruebas.
      - Dependencias.
      - Archivos afectados.

## 1.2. Reglas de ejecución

1. El agente debe analizar cada bloque antes de descomponerlo.
2. Cada bloque debe dividirse en issues suficientemente pequeños para poder implementarse y revisarse individualmente.
3. Los issues deben tener objetivos concretos y criterios de aceptación verificables.
4. No deben introducirse cambios que pertenezcan a bloques posteriores sin justificación.
5. Cada issue debe dejar el código en un estado funcional.
6. No se debe avanzar automáticamente al siguiente bloque sin validar el actual.
7. Los cambios deben documentarse.
8. Se deben reutilizar los componentes y contratos existentes.
9. No se deben crear abstracciones anticipadamente sin una necesidad técnica justificada.
10. Las funcionalidades existentes deben mantenerse operativas durante toda la transición.

---

# 2. Bloques de desarrollo

# B01 — Auditoría del sistema actual

**Objetivo:** conocer con precisión el funcionamiento del editor existente y establecer los contratos que deben preservarse.

No se permite comenzar la sustitución del editor antes de completar este bloque.

### Issues

**B01-01 — Auditoría de MarkdownEditor**
- Inspeccionar el componente completo.
- Identificar estados, props, callbacks y funcionalidades.
- Identificar funciones utilizadas y funciones sin controles asociados.
- Documentar sus dependencias.

**B01-02 — Auditoría de MarkdownRenderer**
- Inspeccionar el pipeline completo.
- Identificar plugins, componentes especializados y mecanismos de renderizado.
- Documentar cómo se procesan las posiciones de origen.
- Identificar las posibilidades de interacción con los nodos renderizados.

**B01-03 — Auditoría del sistema de anclas**
- Revisar parsers.
- Revisar normalización de identificadores.
- Revisar sincronizadores.
- Documentar contratos y formatos existentes.

**B01-04 — Auditoría de referencias**
- Revisar ReferenceSelectorModal.
- Revisar referencias locales y externas.
- Revisar referencias incrustadas.
- Identificar inconsistencias actuales.

**B01-05 — Auditoría de imágenes y gráficos**
- Revisar ImageUploader.
- Revisar Plotly 2D/3D.
- Revisar GeoGebra.
- Identificar funcionalidades incompletas.

**B01-06 — Auditoría de creación y edición**
- Revisar páginas de creación y edición.
- Revisar APIs POST y PUT.
- Revisar validaciones.
- Revisar guardado, publicación y eliminación.
- Revisar relaciones entre posts.

**B01-07 — Informe de arquitectura actual**
Entregar un documento consolidado que incluya:
- Arquitectura actual.
- Componentes reutilizables.
- Contratos que deben mantenerse.
- Problemas detectados.
- Riesgos.
- Propuesta de integración.

**Criterio de finalización**

La auditoría debe permitir implementar el nuevo editor sin asumir comportamientos que no hayan sido comprobados en el repositorio.

---

# B02 — Fundamentos y arquitectura de edición

**Objetivo:** establecer la infraestructura necesaria para editar visualmente un documento sin perder la correspondencia con su Markdown original.

### Issues

**B02-01 — Definir el modelo de estado documental**
- Establecer cómo se representa el Markdown original.
- Definir el estado de edición.
- Definir el estado de modificaciones pendientes.
- Definir cómo se notifican los cambios al resto del editor.

No introducir un segundo almacenamiento persistente.

**B02-02 — Identificación de bloques**
- Identificar los diferentes tipos de elementos.
- Aprovechar el AST y el pipeline existente.
- Establecer una representación común de los elementos editables.

**B02-03 — Correspondencia con el código fuente**
- Registrar los rangos exactos de origen.
- Permitir localizar cada elemento en el Markdown.
- Mantener la correspondencia después de modificaciones.
- Evitar reconstruir el código desde HTML.

**B02-04 — Sistema de actualización de fragmentos**
- Implementar sustitución localizada de contenido.
- Preservar el resto del documento.
- Gestionar modificaciones sucesivas.
- Evitar solapamientos y referencias a posiciones obsoletas.

**B02-05 — Sistema de selección y contexto**
- Identificar el elemento seleccionado.
- Mantener su identidad durante la edición.
- Permitir abrir y cerrar el modo contextual.
- Gestionar la pérdida de selección y los cambios de contexto.

**B02-06 — Gestión de errores y estados**
- Errores de parsing.
- Bloques incompletos.
- Contenido temporalmente inválido.
- Cambios pendientes.
- Recuperación del estado anterior.

**Criterio de finalización**

Debe existir una infraestructura capaz de identificar un elemento renderizado, localizar su fuente original y modificar exclusivamente el fragmento correspondiente.

---

# B03 — Shell del nuevo editor y documento visual

**Objetivo:** construir la nueva experiencia de usuario sin modificar todavía el funcionamiento interno de todas las herramientas existentes.

### Issues

**B03-01 — Nuevo layout del editor**
- Pantalla completa.
- Cabecera propia.
- Zona central de documento.
- Panel lateral plegable.
- Identidad visual espacial de Mindraxia.

**B03-02 — Cabecera contextual**
- Título del documento.
- Estado de guardado.
- Acciones principales.
- Acceso a edición avanzada.
- Acciones de publicación.

**B03-03 — Vista de documento renderizado**
- Utilizar MarkdownRenderer existente.
- Presentar el documento con apariencia de publicación.
- Mantener todos los componentes especializados.
- Evitar una vista partida obligatoria.

**B03-04 — Selección de elementos**
- Detectar elementos interactivos.
- Mostrar el elemento seleccionado.
- Diferenciar selección y navegación.
- Evitar interferencias con enlaces y elementos interactivos del documento.

**B03-05 — Navegación estructural**
- Integrar el índice del documento.
- Navegar entre secciones.
- Mantener la posición de lectura.
- Resaltar el elemento seleccionado.

**B03-06 — Panel contextual**
Preparar un panel lateral con espacios para:
- Estructura.
- Herramientas.
- Referencias.
- Entidades científicas.
- Elementos relacionados.

**B03-07 — Adaptación de pantalla**
- Escritorio.
- Tablet.
- Paneles plegables.
- Comportamiento responsive.

**Criterio de finalización**

Se puede abrir un post en el nuevo entorno y visualizarlo correctamente, navegar por él y seleccionar sus elementos sin perder ninguna funcionalidad del renderer.

---

# B04 — Edición contextual de contenido

**Objetivo:** permitir editar directamente los elementos renderizados sin abandonar la experiencia visual.

Este bloque es uno de los más importantes del proyecto.

### Issues

**B04-01 — Editor contextual de párrafos**
- Seleccionar un párrafo.
- Abrir edición.
- Modificar su Markdown.
- Aplicar o cancelar.
- Actualizar el documento renderizado.

**B04-02 — Editor contextual de títulos**
- Editar texto.
- Modificar nivel.
- Preservar sintaxis.
- Actualizar índice y navegación.

**B04-03 — Editor contextual de ecuaciones**
Requisito obligatorio.

- Hacer clic sobre una ecuación renderizada.
- Abrir inmediatamente el editor LaTeX.
- Recuperar el código fuente original.
- Conservar delimitadores.
- Conservar identificadores y descripciones.
- Conservar entornos matemáticos.
- Mostrar previsualización KaTeX durante la edición.
- Aplicar cambios.
- Cancelar cambios.
- Gestionar errores de renderizado.

Está prohibido reconstruir LaTeX a partir del HTML de KaTeX.

**B04-04 — Editor de definiciones**
- Recuperar el bloque Markdown original.
- Editar contenido y metadatos.
- Mantener el ancla.
- Previsualizar.
- Aplicar o cancelar.

**B04-05 — Editor de teoremas**
- Mismas garantías que las definiciones.
- Preservar sintaxis y anclas.

**B04-06 — Editor de demostraciones**
- Recuperar el bloque original completo.
- Permitir demostraciones extensas.
- Preservar delimitadores y contenido matemático.

**B04-07 — Editor de desplegables**
- Modificar título.
- Modificar contenido.
- Preservar estructura.

**B04-08 — Edición de imágenes**
- Modificar texto alternativo.
- Modificar URL.
- Modificar metadatos y ancla.
- Previsualizar.

**B04-09 — Edición de gráficos**
- Abrir configuración original.
- Modificar contenido JSON.
- Mostrar preview.
- Aplicar o cancelar.

**B04-10 — Edición de referencias**
- Mostrar destino actual.
- Permitir modificar el texto.
- Permitir cambiar destino.
- Preservar tipo de referencia y modalidad embed.

**B04-11 — Sistema común de edición contextual**
- Unificar apertura y cierre de editores.
- Gestionar cambios pendientes.
- Gestionar cancelaciones.
- Gestionar errores.
- Evitar pérdida accidental de modificaciones.

**Criterio de finalización**

Los elementos principales del documento pueden editarse haciendo clic sobre su representación renderizada.

Las fórmulas deben abrir directamente su editor LaTeX y preservar íntegramente el código original.

---

# B05 — Modo avanzado de edición Markdown

**Objetivo:** ofrecer acceso completo al documento original para usuarios que quieran trabajar directamente con Markdown y LaTeX.

### Issues

**B05-01 — Evaluación e integración de CodeMirror 6**
- Evaluar compatibilidad.
- Definir extensiones necesarias.
- Integrar sin sustituir el renderer.

**B05-02 — Editor Markdown**
- Resaltado de sintaxis.
- Numeración de líneas.
- Selección.
- Atajos.
- Indentación.

**B05-03 — Soporte LaTeX**
- Resaltado matemático.
- Reconocimiento de entornos.
- Autocompletado.
- Gestión de delimitadores.

**B05-04 — Soporte de sintaxis Mindraxia**
Reconocer:
- Anclas.
- Referencias.
- Definiciones.
- Teoremas.
- Demostraciones.
- Secciones.
- Subsecciones.
- Desplegables.
- Plotly.
- GeoGebra.

**B05-05 — Sincronización con documento visual**
- Los cambios en código actualizan el documento.
- Mantener la selección.
- Mantener la posición de edición.
- Gestionar errores de parsing.

**B05-06 — Navegación entre modos**
- Entrar y salir del modo avanzado.
- Conservar cambios.
- Mantener el mismo estado documental.
- Evitar sobrescrituras.

**Criterio de finalización**

El usuario puede alternar entre edición visual y Markdown completo sin perder contenido ni modificar involuntariamente la estructura del documento.

---

# B06 — Herramientas de escritura

**Objetivo:** hacer natural y rápida la creación de contenido.

### Issues

**B06-01 — Menú de inserción /**
- Abrir mediante teclado.
- Filtrar opciones.
- Navegar con teclado.
- Insertar en la posición adecuada.

**B06-02 — Herramientas de formato**
- Negrita.
- Cursiva.
- Subrayado.
- Tachado.
- Resaltado.
- Enlaces.
- Listas.

**B06-03 — Atajos de teclado**
- Implementar atajos reales.
- Evitar conflictos con el navegador.
- Documentar combinaciones disponibles.

**B06-04 — Inserción de estructuras**
- Secciones.
- Subsecciones.
- Desplegables.
- Bloques de código.

**B06-05 — Inserción de estructuras matemáticas**
- Fórmula inline.
- Fórmula en bloque.
- Fracciones.
- Integrales.
- Sumatorios.
- Matrices.
- Sistemas de ecuaciones.
- Funciones a trozos.
- Entornos align.

Las plantillas deben conservar el control completo del LaTeX por parte del autor.

**B06-06 — Inserción de entidades científicas**
- Definición.
- Teorema.
- Demostración.
- Variantes con descripción.
- Selección automática de campos editables.

**B06-07 — Recuperación de funciones existentes**
Auditar las funciones actualmente sin controles y recuperar las que tengan sentido.

**Criterio de finalización**

El usuario puede escribir y estructurar documentos científicos sin tener que recordar constantemente la sintaxis especial de Mindraxia.

---

# B07 — Referencias, imágenes y herramientas científicas

**Objetivo:** recuperar y mejorar las capacidades específicas del sistema científico.

### Issues

**B07-01 — Integración del selector de referencias**
- Acceso desde el editor contextual.
- Acceso desde el menú de inserción.
- Acceso desde el panel lateral.

**B07-02 — Referencias locales**
- Consultar entidades del documento actual.
- Insertar referencias.
- Gestionar referencias entre entidades.

**B07-03 — Referencias externas**
- Buscar en otros posts.
- Filtrar por categoría y tipo.
- Buscar ecuaciones, definiciones, teoremas, demostraciones e imágenes.

**B07-04 — Referencias incrustadas**
- Mantener `|embed`.
- Previsualizar contenido incrustado.
- Conservar los formatos existentes.

**B07-05 — Imágenes**
- Activar ImageUploader.
- Subida de imágenes.
- Previsualización.
- Generación de Markdown con ancla.
- Compatibilidad con SVG y límites actuales.

**B07-06 — Plotly**
- Inserción 2D.
- Inserción 3D.
- Edición JSON.
- Previsualización.
- Anclas cuando corresponda.

**B07-07 — GeoGebra**
- Inserción de embeds.
- Edición del identificador.
- Previsualización.

**B07-08 — Navegador de entidades**
- Consultar las entidades presentes.
- Localizar su posición.
- Navegar hacia ellas.
- Mostrar información contextual.

**Criterio de finalización**

Todas las funcionalidades científicas existentes están accesibles desde una experiencia unificada y se conservan los contratos de almacenamiento y renderizado.

---

# B08 — Integración, guardado y compatibilidad

**Objetivo:** integrar el nuevo editor con toda la aplicación existente y garantizar que la transición no rompa funcionalidades.

### Issues

**B08-01 — Integración con creación de posts**
- Conservar formulario y validaciones.
- Integrar el nuevo editor.
- Mantener generación de slug.
- Mantener redirecciones.

**B08-02 — Integración con edición de posts**
- Cargar contenido existente.
- Integrar nuevo editor.
- Conservar acciones actuales.

**B08-03 — Guardado**
- Persistir en Post.content.
- Reutilizar POST y PUT.
- Mantener authorId.
- Mantener sincronización de anclas.

**B08-04 — Publicación y borradores**
- Mantener estados.
- Mantener validaciones.
- Mantener mensajes y redirecciones.

**B08-05 — Posts asociados**
- Mantener creación de hijos.
- Mantener restricciones actuales.
- Mantener listado y navegación.

**B08-06 — Posts relacionados**
- Mantener PostRelation.
- Mantener selector.
- Mantener persistencia independiente.

**B08-07 — Categorías, subcategorías y tags**
- Mantener selectores.
- Mantener creación.
- Mantener persistencia.

**B08-08 — Eliminación y cancelación**
- Mantener confirmaciones.
- Mantener comportamientos actuales.

**B08-09 — Pruebas de regresión**
Verificar:
- Creación.
- Edición.
- Publicación.
- Borradores.
- Referencias.
- Anclas.
- Imágenes.
- Gráficos.
- Asociados.
- Relacionados.
- Renderizado público.

**B08-10 — Retirada controlada del editor anterior**
- Comprobar equivalencia funcional.
- Comprobar compatibilidad.
- Eliminar únicamente código realmente obsoleto.
- No retirar componentes todavía utilizados.

**Criterio de finalización**

El nuevo editor puede sustituir al anterior sin alterar el comportamiento de la aplicación ni la representación de los artículos existentes.

---

# B09 — Preparación para la evolución multidimensional

**Objetivo:** asegurar que la arquitectura del nuevo editor puede evolucionar hacia el modelo de exploración del conocimiento de Mindraxia.

Este bloque no implementa todavía el sistema de digresiones.

### Issues

**B09-01 — Procedencia de los elementos**
- Mantener la identidad de cada bloque.
- Conocer su documento de origen.
- Conservar su ubicación en el contenido.

**B09-02 — Puntos de interacción**
- Identificar elementos desde los que podrá iniciarse una exploración.
- Exponer mecanismos de selección y contexto.
- Evitar dependencias con una jerarquía documental rígida.

**B09-03 — Preparación para contenido reutilizable**
- Identificar los límites entre bloques y documentos.
- Facilitar futuras referencias a fragmentos.
- Evitar duplicaciones de infraestructura.

**B09-04 — Preparación para navegación multinivel**
- Mantener contexto de origen.
- Permitir que el editor pueda integrarse en futuras capas de navegación.
- No implementar todavía sesiones de exploración ni digresiones.

**B09-05 — Documentación arquitectónica**
- Registrar decisiones.
- Registrar limitaciones.
- Identificar futuras extensiones.
- Actualizar documentación técnica.

**Criterio de finalización**

El nuevo editor está preparado para evolucionar hacia la navegación multidimensional de Mindraxia sin necesitar una reconstrucción de su infraestructura fundamental.

---

# 3. Protocolo de trabajo por bloques

Cada bloque debe seguir este procedimiento:

## Paso 1 — Análisis

El agente estudia el bloque y sus dependencias.

## Paso 2 — Descomposición

Propone issues individuales.

Cada issue debe contener:

- Identificador.
- Título.
- Objetivo.
- Descripción.
- Archivos afectados previstos.
- Dependencias.
- Criterios de aceptación.
- Pruebas necesarias.
- Riesgos.

## Paso 3 — Validación del plan

El usuario revisa y aprueba la descomposición antes de comenzar la implementación del bloque.

## Paso 4 — Implementación

El agente ejecuta los issues de acuerdo con sus dependencias.

Puede agrupar varios issues en una misma sesión si son compatibles, pero debe mantener su trazabilidad individual.

## Paso 5 — Validación

Ejecutar pruebas y comprobar criterios de aceptación.

## Paso 6 — Cierre

Entregar un informe con:
- Issues completados.
- Cambios realizados.
- Archivos afectados.
- Pruebas ejecutadas.
- Incidencias.
- Deuda técnica.
- Estado del bloque.

El bloque no se considera terminado hasta que sus criterios de aceptación estén satisfechos.

---

# 4. Gestión de issues

Los issues deben organizarse con identificadores estables:

- B01-01
- B01-02
- B02-01
- B02-02

Estados permitidos:

- Proposed.
- Ready.
- In Progress.
- Blocked.
- In Review.
- Done.

No marcar un issue como Done únicamente porque el código se haya escrito. Debe haber superado sus criterios de aceptación.

Los issues no deben ser excesivamente grandes ni dividirse artificialmente en tareas triviales sin valor verificable.

---

# 5. Documentación del progreso

Crear la siguiente estructura:

docs/
  editor-spec.md
  editor-implementation-plan.md
  editor-audit.md
  editor-architecture.md
  editor-issues/
    B01-audit.md
    B02-foundations.md
    B03-visual-editor.md
    B04-contextual-editing.md
    B05-advanced-markdown.md
    B06-writing-tools.md
    B07-scientific-tools.md
    B08-integration.md
    B09-future-readiness.md

Cada documento de bloque debe contener su descripción, issues, dependencias, estado y criterios de cierre.

El plan principal debe mantenerse actualizado.

---

# 6. Reglas de protección del proyecto

- No actualizar Prisma.
- No modificar formatos de anclas y referencias.
- No introducir almacenamiento alternativo.
- No crear renderers paralelos.
- No duplicar clientes de base de datos.
- No eliminar el editor anterior prematuramente.
- No introducir cambios de esquema sin justificación.
- No mezclar refactorizaciones no relacionadas con el objetivo.
- No implementar el sistema futuro de digresiones en este proyecto del editor.

---

# 7. Estado operativo

**B01 — Auditoría:** Done. Conclusiones aprobadas y evidencias en [`docs/editor-audit.md`](editor-audit.md).

**B02 — Fundamentos:** Done. Detalle en [`docs/editor-issues/B02-foundations.md`](editor-issues/B02-foundations.md).

**B03 — Shell visual:** Done. Ruta `/admin/posts/[id]/visual`. Detalle en [`docs/editor-issues/B03-visual-editor.md`](editor-issues/B03-visual-editor.md).

**B04 — Edición contextual:** Done (B04-01…12, overlay, tipos principales incl. Plotly/GeoGebra). Detalle en [`docs/editor-issues/B04-contextual-editing.md`](editor-issues/B04-contextual-editing.md).

**B05 — Modo avanzado Markdown:** Done. Toggle Visual/Markdown en `/visual`, CodeMirror 6 + sync `document-session`. Detalle en [`docs/editor-issues/B05-advanced-markdown.md`](editor-issues/B05-advanced-markdown.md).

**B06 — Herramientas de escritura:** Done. Panel Herramientas, menú `/` en Markdown, formato y atajos. Detalle en [`docs/editor-issues/B06-writing-tools.md`](editor-issues/B06-writing-tools.md).

**B07 — Referencias y herramientas científicas:** Done. Referencias, Plotly con ancla, entidades e imágenes en `/visual`. Detalle en [`docs/editor-issues/B07-scientific-tools.md`](editor-issues/B07-scientific-tools.md).

**B08 — Integración:** In Review (tandas metadatos + relaciones). Post, Relacionados y eliminación en `/visual`. Detalle en [`docs/editor-issues/B08-integration.md`](editor-issues/B08-integration.md).
