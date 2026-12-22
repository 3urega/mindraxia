/**
 * Inventario de entidades científicas ancladas del documento (pestaña Entidades, B07-08).
 */

import type { DocumentBlock } from './document-blocks';
import { parseEditableBlock } from './editor-block-compose';
import type { ReferenceType } from './editor-reference-compose';

export type DocumentEntityKind =
  | 'equation'
  | 'definition'
  | 'theorem'
  | 'proof'
  | 'image'
  | 'chart'
  | 'geogebra';

const ENTITY_KINDS = new Set<DocumentBlock['type']>([
  'equation',
  'definition',
  'theorem',
  'proof',
  'image',
  'chart',
  'geogebra',
]);

const KIND_TO_REF_TYPE: Partial<Record<DocumentEntityKind, ReferenceType>> = {
  equation: 'eq',
  definition: 'def',
  theorem: 'thm',
  proof: 'prf',
  image: 'img',
};

export interface DocumentScientificEntity {
  blockId: string;
  kind: DocumentEntityKind;
  anchorId: string;
  description: string;
  refType?: ReferenceType;
}

export const ENTITY_KIND_GROUP_LABELS: Record<DocumentEntityKind, string> = {
  equation: 'Ecuaciones',
  definition: 'Definiciones',
  theorem: 'Teoremas',
  proof: 'Demostraciones',
  image: 'Imágenes',
  chart: 'Gráficos',
  geogebra: 'GeoGebra',
};

export const ENTITY_GROUP_ORDER: DocumentEntityKind[] = [
  'equation',
  'definition',
  'theorem',
  'proof',
  'image',
  'chart',
  'geogebra',
];

function truncateLabel(text: string, max = 48): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  if (oneLine.length <= max) return oneLine;
  return `${oneLine.slice(0, max - 1)}…`;
}

function fallbackDescription(block: DocumentBlock): string {
  const src = block.source.trim();
  if (block.type === 'image') {
    const alt = src.match(/^!\[([^\]]*)\]/);
    if (alt?.[1]) return truncateLabel(alt[1] || block.anchorId || 'imagen');
  }
  if (block.type === 'chart' || block.type === 'geogebra') {
    return truncateLabel(block.anchorId ?? block.type);
  }
  const firstLine = src.split(/\r?\n/)[0] ?? '';
  return truncateLabel(firstLine || block.anchorId || block.id);
}

function descriptionForBlock(block: DocumentBlock): string {
  if (block.editable !== false) {
    const fields = parseEditableBlock(block.source, block.type);
    if (fields?.description?.trim()) {
      return truncateLabel(fields.description);
    }
  }
  return fallbackDescription(block);
}

export function listDocumentScientificEntities(
  blocks: DocumentBlock[]
): DocumentScientificEntity[] {
  const items: DocumentScientificEntity[] = [];
  for (const block of blocks) {
    if (!ENTITY_KINDS.has(block.type)) continue;
    const anchorId = block.anchorId?.trim();
    if (!anchorId) continue;
    const kind = block.type as DocumentEntityKind;
    items.push({
      blockId: block.id,
      kind,
      anchorId,
      description: descriptionForBlock(block),
      refType: KIND_TO_REF_TYPE[kind],
    });
  }
  return items;
}