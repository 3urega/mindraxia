/**
 * Parse y serialización de bloques científicos para edición por campos (sin envoltorio en UI).
 */

import type { DocumentBlockType } from './document-blocks';
import { extractAnchors, normalizeAnchorId } from './markdown-anchors';
import { extractDefinitionAnchors } from './definition-anchors';
import { extractTheoremAnchors } from './theorem-anchors';
import { extractProofAnchors } from './proof-anchors';
import { extractExpandableSections } from './expandable-anchors';
import { extractImageAnchors } from './image-anchors';

export type EditableBlockKind =
  | 'definition'
  | 'theorem'
  | 'proof'
  | 'equationAnchored'
  | 'equationPlain'
  | 'expandable'
  | 'image';

export interface EditableBlockFields {
  kind: EditableBlockKind;
  /** Texto del identificador tal como se muestra al autor (vacío si no aplica). */
  anchorIdRaw: string;
  /** Título / descripción del bloque (campo descripción en markdown). */
  description: string;
  /** Cuerpo: markdown interior, LaTeX sin delimitadores, o URL de imagen. */
  body: string;
  /** Texto alternativo (solo imágenes ancla). */
  altText: string;
  /** Ancla normalizada al abrir la edición (para aviso de cambio). */
  initialNormalizedAnchorId: string;
}

const CONTAINER_PREFIX: Record<'definition' | 'theorem' | 'proof', string> = {
  definition: '#def:',
  theorem: '#thm:',
  proof: '#prf:',
};

function singleFullMatch<T extends { fullMatch: string }>(
  source: string,
  items: T[]
): T | undefined {
  const trimmed = source.trim();
  return items.find((item) => item.fullMatch.trim() === trimmed);
}

function parseContainer(
  source: string,
  kind: 'definition' | 'theorem' | 'proof',
  extract: (content: string) => Array<{
    anchorId: string;
    description?: string;
    content: string;
    fullMatch: string;
  }>
): EditableBlockFields | null {
  const anchor = singleFullMatch(source, extract(source));
  if (!anchor) return null;

  const prefix = CONTAINER_PREFIX[kind];
  const headerMatch = anchor.fullMatch.match(
    new RegExp(`^:::${kind}\\{${prefix.replace('#', '\\#')}([^}|]+)`)
  );
  const anchorIdRaw = headerMatch?.[1]?.trim() ?? anchor.anchorId;

  return {
    kind,
    anchorIdRaw,
    description: anchor.description ?? '',
    body: anchor.content,
    altText: '',
    initialNormalizedAnchorId: normalizeAnchorId(anchorIdRaw),
  };
}

export function parseEditableBlock(
  source: string,
  blockType: DocumentBlockType
): EditableBlockFields | null {
  switch (blockType) {
    case 'definition':
      return parseContainer(source, 'definition', extractDefinitionAnchors);
    case 'theorem':
      return parseContainer(source, 'theorem', extractTheoremAnchors);
    case 'proof':
      return parseContainer(source, 'proof', extractProofAnchors);
    case 'equation': {
      const anchored = singleFullMatch(source, extractAnchors(source));
      if (anchored) {
        const rawMatch = anchored.fullMatch.match(/\$\$\{#eq:([^}|]+)/);
        const anchorIdRaw = rawMatch?.[1]?.trim() ?? anchored.anchorId;
        return {
          kind: 'equationAnchored',
          anchorIdRaw,
          description: anchored.description ?? '',
          body: anchored.equation.trim(),
          altText: '',
          initialNormalizedAnchorId: normalizeAnchorId(anchorIdRaw),
        };
      }
      const plain = source.trim();
      if (/^\$\$[\s\S]*\$\$$/.test(plain)) {
        return {
          kind: 'equationPlain',
          anchorIdRaw: '',
          description: '',
          body: plain,
          altText: '',
          initialNormalizedAnchorId: '',
        };
      }
      return null;
    }
    case 'expandable': {
      const section = singleFullMatch(source, extractExpandableSections(source));
      if (!section) return null;
      return {
        kind: 'expandable',
        anchorIdRaw: '',
        description: section.title,
        body: section.content,
        altText: '',
        initialNormalizedAnchorId: '',
      };
    }
    case 'image': {
      const image = singleFullMatch(source, extractImageAnchors(source));
      if (!image) return null;
      return {
        kind: 'image',
        anchorIdRaw: image.anchorId,
        description: image.description ?? '',
        body: image.imageUrl,
        altText: image.altText ?? '',
        initialNormalizedAnchorId: normalizeAnchorId(image.anchorId),
      };
    }
    default:
      return null;
  }
}

export function usesFieldEditor(blockType: DocumentBlockType, source: string): boolean {
  return parseEditableBlock(source, blockType) !== null;
}

function formatDescriptionSuffix(description: string): string {
  const trimmed = description.trim();
  return trimmed ? `|descripción: ${trimmed}` : '';
}

export function serializeEditableBlock(fields: EditableBlockFields): string {
  const anchorToken =
    fields.kind === 'image'
      ? normalizeAnchorId(fields.anchorIdRaw.trim())
      : fields.anchorIdRaw.trim();

  switch (fields.kind) {
    case 'definition':
    case 'theorem':
    case 'proof': {
      const prefix = CONTAINER_PREFIX[fields.kind];
      const header = `:::${fields.kind}{${prefix}${anchorToken}${formatDescriptionSuffix(fields.description)}}`;
      const body = fields.body.trim();
      return body ? `${header}\n${body}\n:::` : `${header}\n:::`;
    }
    case 'equationAnchored': {
      const header = '$$' + `{#eq:${anchorToken}${formatDescriptionSuffix(fields.description)}}`;
      const body = fields.body.trim();
      return `${header}\n${body}\n$$`;
    }
    case 'equationPlain':
      return fields.body.trim();
    case 'expandable': {
      const title = fields.description.trim();
      const body = fields.body.trim();
      return body ? `:::expand{${title}}\n${body}\n:::` : `:::expand{${title}}\n:::`;
    }
    case 'image': {
      const url = fields.body.trim();
      const alt = fields.altText;
      if (!anchorToken || !url) return fields.body;
      return `![${alt}](${url}){#img:${anchorToken}${formatDescriptionSuffix(fields.description)}}`;
    }
    default:
      return fields.body;
  }
}

export function anchorIdChanged(fields: EditableBlockFields): boolean {
  if (
    fields.kind === 'equationPlain' ||
    fields.kind === 'expandable' ||
    !fields.initialNormalizedAnchorId
  ) {
    return false;
  }
  return normalizeAnchorId(fields.anchorIdRaw) !== fields.initialNormalizedAnchorId;
}