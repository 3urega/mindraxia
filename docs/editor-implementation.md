# Implementación del nuevo editor de Mindraxia

**Estado:** Plan de implementación  
**Especificación:** [`docs/editor-spec.md`](editor-spec.md)  
**Harness:** [`docs/harness.md`](harness.md)  
**Plan operativo por bloques:** [`docs/editor-implementation-plan.md`](editor-implementation-plan.md)  
**Idioma:** Español

El trabajo se ejecuta por bloques e issues según [`docs/editor-implementation-plan.md`](editor-implementation-plan.md). Este documento conserva el alcance técnico y las precisiones de edición contextual.

## Objetivo

Refactorizar la experiencia de edición de posts de Mindraxia para convertirla en un editor científico visual, con edición contextual del código fuente, manteniendo íntegramente la compatibilidad con el sistema de contenido existente.

No se trata de reconstruir la aplicación ni de sustituir el modelo de contenido.

El nuevo editor debe integrarse progresivamente sobre la arquitectura actual.

## 1. Reglas innegociables

- Next.js 16, React 19 y TypeScript.
- Prisma 5.19.1. No actualizar.
- PostgreSQL.
- pnpm.
- Markdown continúa siendo la fuente de verdad.
- Mantener un único MarkdownRenderer.
- Mantener un único cliente Prisma.
- No introducir un segundo sistema de almacenamiento de contenido.
- No modificar los formatos actuales de anclas y referencias.
- No romper las APIs existentes.
- No eliminar funcionalidades del editor anterior sin haber implementado y validado su sustitución.
- Mantener compatibilidad con todos los posts existentes.

## 2. Fase 0: auditoría obligatoria

Antes de programar:

1. Inspeccionar completamente MarkdownEditor.
2. Inspeccionar MarkdownRenderer y todos sus componentes especializados.
3. Revisar useEditorPreviewSync.
4. Revisar ReferenceSelectorModal e ImageUploader.
5. Inspeccionar todos los parsers y sincronizadores de anclas.
6. Revisar las páginas de creación y edición.
7. Documentar las funcionalidades actuales y sus contratos.
8. Identificar las dependencias entre componentes.

Entregar un informe de auditoría con:

- Arquitectura actual.
- Funcionalidades que deben preservarse.
- Componentes reutilizables.
- Componentes que requieren refactorización.
- Riesgos técnicos.
- Propuesta de integración.

No comenzar una reescritura antes de completar esta fase.

## 3. Nueva experiencia de usuario

El nuevo editor debe presentar el documento normalmente renderizado, con una apariencia próxima a su publicación definitiva.

No debe utilizar una vista partida obligatoria entre código y preview.

El usuario podrá seleccionar cualquier elemento y entrar en su modo de edición contextual.

Elementos previstos:

- Párrafos.
- Títulos.
- Ecuaciones.
- Definiciones.
- Teoremas.
- Demostraciones.
- Imágenes.
- Gráficos.
- Referencias.
- Desplegables.

Las ecuaciones deben aparecer normalmente renderizadas mediante KaTeX. Al editarlas, debe mostrarse el LaTeX original.

Los bloques científicos deben conservar sus delimitadores y metadatos originales.

El propio documento renderizado es la interfaz de edición. La edición contextual no es un botón de «Editar» en una barra: hacer clic sobre el elemento renderizado debe bastar.

### 3.1. Interacción directa con elementos renderizados

La representación visual del documento debe ser interactiva.

El usuario podrá hacer clic directamente sobre cualquier elemento para activar su edición contextual.

**Caso obligatorio: ecuaciones matemáticas**

1. La ecuación aparece normalmente renderizada mediante KaTeX.
2. Al hacer clic sobre ella, se activa inmediatamente el editor LaTeX.
3. El editor recupera el fragmento original de Markdown, incluyendo delimitadores, identificadores, descripciones y metadatos.
4. El usuario puede modificar libremente el LaTeX.
5. Se muestra una previsualización matemática durante la edición.
6. El usuario puede aplicar o cancelar los cambios.
7. Al aplicar, se actualiza exclusivamente el fragmento correspondiente del documento.

Está expresamente prohibido reconstruir el código LaTeX a partir del HTML renderizado.

Deben conservarse íntegramente los entornos matemáticos, las expresiones complejas, los saltos de línea y los identificadores originales.

Este mismo principio de edición sobre la fuente original se aplicará a los demás bloques científicos.

La interacción debe ser natural: hacer clic sobre un elemento renderizado debe ser suficiente para entrar en su modo de edición, sin tener que buscar previamente una opción en una barra de herramientas.

### 3.2. Contexto y procedencia de los elementos

Cada bloque editable debe mantener una correspondencia verificable con su posición en el Markdown original.

Esta información debe permitir futuras capacidades de navegación y exploración, como iniciar una digresión desde un elemento concreto.

No es necesario implementar ahora el sistema de digresiones, pero la arquitectura de edición no debe perder la identidad ni la procedencia de los elementos.

## 4. Edición avanzada

Debe existir un modo para editar el Markdown completo.

Evaluar CodeMirror 6 como tecnología candidata.

El modo avanzado debe:

- Mostrar el contenido original.
- Proporcionar resaltado de sintaxis.
- Facilitar la edición LaTeX.
- Incorporar atajos de teclado.
- Mantener sincronización con el documento visual.

Ambos modos deben modificar el mismo estado documental.

## 5. Arquitectura de edición

Diseñar un mecanismo capaz de identificar los elementos del documento y sus posiciones exactas en el Markdown original.

Debe permitir:

- Identificar el tipo de bloque.
- Conservar su rango de origen.
- Conservar su identidad y procedencia, de forma verificable respecto al Markdown original.
- Seleccionarlo en la vista renderizada.
- Abrir su editor contextual al hacer clic sobre el elemento renderizado.
- Previsualizar el cambio, y aplicar o cancelar.
- Sustituir únicamente el fragmento correspondiente.
- Actualizar el documento sin modificar innecesariamente otros bloques.

Investigar cómo aprovechar el AST y la información de posiciones de origen del pipeline actual.

No crear un parser paralelo que contradiga las reglas de MarkdownRenderer.

## 6. Herramientas

Incorporar progresivamente:

- Menú de inserción `/`.
- Herramientas de formato.
- Inserción de ecuaciones.
- Plantillas de definiciones, teoremas y demostraciones.
- Selector de referencias.
- Navegador de anclas.
- Subida de imágenes.
- Plotly 2D/3D.
- GeoGebra.
- Estructura e índice del documento.

Auditar las funciones existentes que actualmente no tienen controles y recuperarlas cuando proceda.

## 7. Guardado y compatibilidad

Conservar el flujo de creación y edición actual.

El nuevo editor debe seguir utilizando los contratos de las APIs existentes.

Al guardar:

- Persistir el Markdown en Post.content.
- Mantener la sincronización de anclas.
- Mantener el authorId.
- Preservar el comportamiento de publicación y borradores.
- Conservar las relaciones de posts asociados y relacionados.
- Mantener las validaciones actuales.

No introducir guardado parcial incompatible con el sistema actual.

Si se propone autoguardado, deberá diseñarse de forma independiente y segura, sin modificar silenciosamente el contrato existente.

## 8. Preparación para la evolución futura

La experiencia debe permitir incorporar posteriormente:

- Digresiones desde cualquier punto del documento.
- Navegación jerárquica y multinivel.
- Reutilización de fragmentos de conocimiento.
- Composición de documentos.
- Perspectivas diferentes sobre un mismo tema.

Estas capacidades no deben implementarse todavía, pero la nueva arquitectura no debe impedirlas.

## 9. Estrategia de entrega

Trabajar mediante fases pequeñas y verificables.

Cada fase debe incluir:

- Cambios realizados.
- Archivos afectados.
- Decisiones arquitectónicas.
- Pruebas ejecutadas.
- Funcionalidades preservadas.
- Problemas pendientes.

No eliminar el editor anterior hasta que el nuevo haya superado las pruebas de compatibilidad.

## 10. Primer entregable

Completar la auditoría y presentar la propuesta técnica detallada de implementación.

No comenzar todavía la sustitución completa del editor.

La primera implementación funcional deberá centrarse en el shell visual y la edición contextual de párrafos y ecuaciones, utilizando el renderer existente.

En esa primera implementación, el clic sobre una fórmula renderizada debe abrir directamente su editor LaTeX con el código original, mostrar previsualización mientras se edita, y permitir aplicar o cancelar. Cada bloque editado debe conservar su rango e identidad de origen.
