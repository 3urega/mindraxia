/**
 * Parse y serialización de referencias {{eq|def|thm|prf|img:…|texto|embed}} para edición contextual.
 */

export type ReferenceType = 'eq' | 'img' | 'def' | 'thm' | 'prf';

export interface ParsedReference {
  refType: ReferenceType;
  postSlug?: string;
  targetAnchorId: string;
  linkText: string;
  embed: boolean;
  fullMatch: string;
}

const REFERENCE_REGEX = /^\{\{(eq|img|def|thm|prf):([^}|]+)\|([^}|]+)(?:\|([^}]+))?\}\}$/;

export function parseReferenceBlock(source: string): ParsedReference | null {
  const trimmed = source.trim();
  const match = REFERENCE_REGEX.exec(trimmed);
  if (!match) return null;

  const [, refType, path, linkText, flag] = match;
  const parts = path.split('/').map((p) => p.trim());
  const embed = flag?.trim().toLowerCase() === 'embed';

  if (parts.length === 2) {
    return {
      refType: refType as ReferenceType,
      postSlug: parts[0],
      targetAnchorId: parts[1],
      linkText: linkText.trim(),
      embed,
      fullMatch: trimmed,
    };
  }

  return {
    refType: refType as ReferenceType,
    targetAnchorId: parts[0],
    linkText: linkText.trim(),
    embed,
    fullMatch: trimmed,
  };
}

export function serializeReference(fields: {
  refType: ReferenceType;
  postSlug?: string;
  targetAnchorId: string;
  linkText: string;
  embed: boolean;
}): string {
  const anchorId = fields.targetAnchorId.trim();
  const text = fields.linkText;
  const slug = fields.postSlug?.trim();
  const path = slug ? `${slug}/${anchorId}` : anchorId;
  const embedSuffix = fields.embed ? '|embed' : '';
  return `{{${fields.refType}:${path}|${text}${embedSuffix}}}`;
}

export function isValidReferenceDraft(draft: string): boolean {
  return parseReferenceBlock(draft) !== null;
}