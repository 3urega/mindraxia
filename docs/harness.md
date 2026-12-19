# Contexto de evolución del producto

Mindraxia parte de una aplicación existente y funcional. Su evolución debe realizarse mediante refactorización incremental, no mediante una reconstrucción desde cero.

La visión y los principios de este documento definen el destino del producto, pero no implican la sustitución automática de la arquitectura actual.

## Principios de evolución

- Preservar las funcionalidades existentes siempre que sean compatibles con la visión del producto.
- Reutilizar los modelos, componentes, parsers, renderers y mecanismos de sincronización existentes.
- Extender las capacidades actuales antes de introducir sistemas paralelos.
- Mantener la compatibilidad con el contenido y los datos existentes.
- Evitar migraciones destructivas y garantizar la reversibilidad de los cambios cuando sea posible.
- Introducir nuevas entidades y relaciones únicamente cuando exista una necesidad de dominio justificada.
- Mantener las decisiones tecnológicas actuales salvo que exista una justificación técnica documentada para modificarlas.

## Restricciones tecnológicas

- Next.js 16 (App Router).
- React 19.
- TypeScript.
- Tailwind CSS v4.
- Prisma 5.19.1, sin actualización de versión.
- PostgreSQL.
- pnpm.
- Un único cliente Prisma.
- Un único motor de renderizado Markdown.

## Metodología

Toda evolución debe comenzar con una revisión del código y del modelo existentes.

Cada cambio debe identificar:

1. Estado actual.
2. Problema o limitación detectada.
3. Comportamiento deseado.
4. Componentes existentes que se reutilizan.
5. Componentes que necesitan modificarse.
6. Nuevos componentes o modelos, si son imprescindibles.
7. Compatibilidad con los datos y funcionalidades anteriores.
8. Criterios de validación.

La arquitectura futura debe surgir de la evolución del sistema real, no de imponer retrospectivamente una arquitectura ideal.
