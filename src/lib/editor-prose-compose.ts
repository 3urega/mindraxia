/**
 * Parse y serialización de títulos ATX y marcadores de sección para edición contextual.
 */

const HEADING_LINE_REGEX = /^(#{1,6})[ \t]+(.+?)\s*$/;
const SECTION_MARKER_REGEX = /^\[\[(section|subsection):([^\]]+)\]\]\s*$/;

export interface ParsedHeading {
  level: number;
  title: string;
}

export interface ParsedSectionMarker {
  sectionLevel: 'section' | 'subsection';
  title: string;
}

export function parseHeadingBlock(source: string): ParsedHeading | null {
  const trimmed = source.trim();
  const match = HEADING_LINE_REGEX.exec(trimmed);
  if (!match) return null;
  return {
    level: match[1].length,
    title: match[2].trim(),
  };
}

export function serializeHeadingBlock(
  fields: { level: number; body: string },
  options?: { trailingNewline: boolean }
): string {
  const level = Math.min(6, Math.max(1, fields.level));
  const line = `${'#'.repeat(level)} ${fields.body.trim()}`;
  return options?.trailingNewline ? `${line}\n` : line;
}

export function parseSectionBlock(source: string): ParsedSectionMarker | null {
  const trimmed = source.trim();
  const match = SECTION_MARKER_REGEX.exec(trimmed);
  if (!match) return null;
  return {
    sectionLevel: match[1] as 'section' | 'subsection',
    title: match[2].trim(),
  };
}

export function serializeSectionBlock(fields: {
  sectionLevel: 'section' | 'subsection';
  body: string;
}): string {
  const tag = fields.sectionLevel === 'subsection' ? 'subsection' : 'section';
  return `[[${tag}:${fields.body.trim()}]]`;
}

export function isValidSectionDraft(draft: string): boolean {
  return parseSectionBlock(draft) !== null;
}