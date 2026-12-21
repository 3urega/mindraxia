/**
 * Plantillas de inserción para el editor visual (texto Markdown crudo).
 */

export type InsertSnippetId =
  | 'paragraph'
  | 'section'
  | 'subsection'
  | 'heading2'
  | 'codeFence'
  | 'definition'
  | 'theorem'
  | 'proof'
  | 'expand';

export interface InsertSnippetAction {
  id: InsertSnippetId;
  label: string;
  description: string;
  snippet: string;
}

export const INSERT_SNIPPET_ACTIONS: InsertSnippetAction[] = [
  {
    id: 'paragraph',
    label: 'Párrafo',
    description: 'Nuevo párrafo de texto',
    snippet: 'Escribe aquí.',
  },
  {
    id: 'section',
    label: 'Sección',
    description: 'Marcador [[section:…]]',
    snippet: '[[section:Nueva sección]]',
  },
  {
    id: 'subsection',
    label: 'Subsección',
    description: 'Marcador [[subsection:…]]',
    snippet: '[[subsection:Nueva subsección]]',
  },
  {
    id: 'heading2',
    label: 'Título ATX',
    description: 'Encabezado ##',
    snippet: '## Título',
  },
  {
    id: 'codeFence',
    label: 'Bloque de código',
    description: 'Fence vacío',
    snippet: '```\n\n```',
  },
  {
    id: 'definition',
    label: 'Definición',
    description: 'Plantilla :::definition',
    snippet: ':::definition{#def:nueva|descripción: …}\nContenido de la definición.\n:::',
  },
  {
    id: 'theorem',
    label: 'Teorema',
    description: 'Plantilla :::theorem',
    snippet: ':::theorem{#thm:nuevo|descripción: …}\nEnunciado del teorema.\n:::',
  },
  {
    id: 'proof',
    label: 'Demostración',
    description: 'Plantilla :::proof',
    snippet: ':::proof{#prf:nueva|descripción: …}\nPasos de la demostración.\n:::',
  },
  {
    id: 'expand',
    label: 'Expandible',
    description: 'Plantilla :::expand',
    snippet: ':::expand{Título expandible}\nContenido oculto hasta expandir.\n:::',
  },
];

export function snippetById(id: InsertSnippetId): string {
  const action = INSERT_SNIPPET_ACTIONS.find((item) => item.id === id);
  return action?.snippet ?? '';
}