/**
 * Parse y serialización de bloques científicos para edición por campos (sin envoltorio en UI).
 */

import type { DocumentBlockType } from './document-blocks';
import { extractAnchors, normalizeAnchorId } from './markdown-anchors';
import { extractDefinitionAnchors } from './definition-anchors';
import { extractTheoremAnchors } from './theorem-anchors';
import { extractProofAnchors } from './proof-anchors';

export type EditableBlockKind =
  | 'definition'
  | 'theorem'
  | 'proof'
  | 'equationAnchored'
  | 'equationPlain';

export interface EditableBlockFields {
  kind: EditableBlockKind;
  /** Texto del identificador tal como se muestra al autor (vacío si no aplica). */
  anchorIdRaw: string;
  /** Título / descripción del bloque (campo descripción en markdown). */
  description: string;
  /** Cuerpo: markdown interior o LaTeX sin delimitadores de ecuación ancla. */
  body: string;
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
          initialNormalizedAnchorId: '',
        };
      }
      return null;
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
  const anchorToken = fields.anchorIdRaw.trim();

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
    default:
      return fields.body;
  }
}

export function anchorIdChanged(fields: EditableBlockFields): boolean {
  if (fields.kind === 'equationPlain' || !fields.initialNormalizedAnchorId) return false;
  return normalizeAnchorId(fields.anchorIdRaw) !== fields.initialNormalizedAnchorId;
}