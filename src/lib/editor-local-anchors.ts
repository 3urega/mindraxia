/**
 * Anclas citables del post actual y referencias del documento (panel B07).
 */

import type { DocumentBlock } from './document-blocks';
import { parseReferenceBlock, type ReferenceType } from './editor-reference-compose';

const CITABLE_BLOCK_TYPES = new Set<DocumentBlock['type']>([
  'equation',
  'definition',
  'theorem',
  'proof',
  'image',
]);

const BLOCK_TO_REF_TYPE: Record<string, ReferenceType> = {
  equation: 'eq',
  definition: 'def',
  theorem: 'thm',
  proof: 'prf',
  image: 'img',
};

export interface CitableAnchorItem {
  blockId: string;
  refType: ReferenceType;
  anchorId: string;
  label: string;
}

export interface DocumentReferenceItem {
  blockId: string;
  refType: ReferenceType;
  targetAnchorId: string;
  linkText: string;
  embed: boolean;
  postSlug?: string;
}

function truncateLabel(text: string, max = 48): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  if (oneLine.length <= max) return oneLine;
  return `${oneLine.slice(0, max - 1)}…`;
}

function labelForAnchorBlock(block: DocumentBlock): string {
  const src = block.source.trim();
  if (block.type === 'image') {
    const alt = src.match(/^!\[([^\]]*)\]/);
    if (alt?.[1]) return truncateLabel(alt[1] || block.anchorId || 'imagen');
  }
  const firstLine = src.split(/\r?\n/)[0] ?? '';
  return truncateLabel(firstLine || block.anchorId || block.id);
}

export function listCitableAnchors(blocks: DocumentBlock[]): CitableAnchorItem[] {
  const items: CitableAnchorItem[] = [];
  for (const block of blocks) {
    if (!CITABLE_BLOCK_TYPES.has(block.type) || !block.anchorId?.trim()) continue;
    const refType = BLOCK_TO_REF_TYPE[block.type];
    if (!refType) continue;
    items.push({
      blockId: block.id,
      refType,
      anchorId: block.anchorId.trim(),
      label: labelForAnchorBlock(block),
    });
  }
  return items;
}

export function listDocumentReferences(blocks: DocumentBlock[]): DocumentReferenceItem[] {
  const items: DocumentReferenceItem[] = [];
  for (const block of blocks) {
    if (block.type !== 'reference') continue;
    const parsed = parseReferenceBlock(block.source);
    if (!parsed) continue;
    items.push({
      blockId: block.id,
      refType: parsed.refType,
      targetAnchorId: parsed.targetAnchorId,
      linkText: parsed.linkText,
      embed: parsed.embed,
      postSlug: parsed.postSlug,
    });
  }
  return items;
}

export const CITABLE_ANCHOR_GROUP_LABELS: Record<ReferenceType, string> = {
  eq: 'Ecuaciones',
  def: 'Definiciones',
  thm: 'Teoremas',
  prf: 'Demostraciones',
  img: 'Imágenes',
};

export const REFERENCE_TYPE_LABELS: Record<ReferenceType, string> = {
  eq: 'Ecuación',
  def: 'Definición',
  thm: 'Teorema',
  prf: 'Demostración',
  img: 'Imagen',
};