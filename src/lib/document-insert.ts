/**
 * Inserción de fragmentos Markdown tras un bloque (B06).
 */

import type { DocumentBlock, DocumentModel } from './document-blocks';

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