/**
 * Scroll del documento visual hacia un bloque del modelo.
 */

import type { DocumentBlock } from './document-blocks';

export function scrollToEditorBlock(
  blockId: string,
  blocks: DocumentBlock[],
  options?: { behavior?: ScrollBehavior }
): void {
  if (typeof document === 'undefined') return;
  const behavior = options?.behavior ?? 'smooth';
  const block = blocks.find((candidate) => candidate.id === blockId);
  if (!block) return;

  if (block.type === 'section' && block.anchorId) {
    document.getElementById(block.anchorId)?.scrollIntoView({ behavior, block: 'start' });
    return;
  }

  document
    .querySelector(`[data-mindraxia-block-id="${blockId}"]`)
    ?.scrollIntoView({ behavior, block: 'center' });
}