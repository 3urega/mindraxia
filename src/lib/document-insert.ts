/**
 * Inserción de fragmentos Markdown tras un bloque (B06).
 */

import type { DocumentBlock, DocumentModel } from './document-blocks';

export function isBlockLevelSnippet(snippet: string): boolean {
  const trimmed = snippet.trimStart();
  return (
    trimmed.startsWith(':::') ||
    trimmed.startsWith('$$') ||
    trimmed.startsWith('```') ||
    trimmed.startsWith('[[') ||
    trimmed.startsWith('![')
  );
}

function separatorBefore(markdown: string, insertAt: number): string {
  if (insertAt <= 0) return '';
  const before = markdown.slice(0, insertAt);
  if (before.endsWith('\n\n')) return '';
  if (before.endsWith('\n')) return '\n';
  return '\n\n';
}

export function computeInsertOffset(markdown: string, block: DocumentBlock | null): number {
  return block ? block.end : markdown.length;
}

export function insertAfterBlock(
  markdown: string,
  block: DocumentBlock | null,
  snippet: string
): { markdown: string; insertStart: number; insertEnd: number } {
  const insertAt = computeInsertOffset(markdown, block);
  const sep = separatorBefore(markdown, insertAt);
  const trimmedSnippet = snippet.replace(/^\n+/, '');
  const insertStart = insertAt + sep.length;
  const insertEnd = insertStart + trimmedSnippet.length;
  const next = markdown.slice(0, insertAt) + sep + trimmedSnippet + markdown.slice(insertAt);
  return { markdown: next, insertStart, insertEnd };
}

/** Bloque que contiene el texto recién insertado (p. ej. para selección tras insertar). */
export function findInsertedBlockId(
  model: DocumentModel,
  insertStart: number,
  insertEnd: number
): string | null {
  const overlapping = model.blocks.find(
    (block) => block.start < insertEnd && block.end > insertStart
  );
  if (overlapping) return overlapping.id;

  const after = model.blocks.find((block) => block.start >= insertStart);
  return after?.id ?? null;
}

/** Sustituye un rango (p. ej. comando `/teor`) por un fragmento en la posición del cursor. */
export function insertAtRange(
  markdown: string,
  replaceFrom: number,
  replaceTo: number,
  snippet: string
): {
  markdown: string;
  insertText: string;
  cursor: number;
  insertStart: number;
  insertEnd: number;
} {
  const trimmedSnippet = snippet.replace(/^\n+/, '');
  const prefix = isBlockLevelSnippet(trimmedSnippet)
    ? separatorBefore(markdown, replaceFrom)
    : '';
  const insertText = prefix + trimmedSnippet;
  const insertStart = replaceFrom + prefix.length;
  const insertEnd = insertStart + trimmedSnippet.length;
  const cursor = replaceFrom + insertText.length;
  const next = markdown.slice(0, replaceFrom) + insertText + markdown.slice(replaceTo);
  return { markdown: next, insertText, cursor, insertStart, insertEnd };
}