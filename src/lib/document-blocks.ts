/**
 * Identificación de bloques editables sobre el Markdown original.
 * Reutiliza los parsers de anclas y el preprocesado de MarkdownRenderer.
 */

import { extractAnchors, extractReferences } from './markdown-anchors';
import { extractDefinitionAnchors, extractDefinitionReferences } from './definition-anchors';
import { extractTheoremAnchors, extractTheoremReferences } from './theorem-anchors';
import { extractProofAnchors, extractProofReferences } from './proof-anchors';
import { extractImageAnchors, extractImageReferences } from './image-anchors';
import { extractSections } from './section-anchors';
import { extractExpandableSections } from './expandable-anchors';
import { preprocessMarkdownWithMap } from './markdown-preprocess';
import {
  mapOriginalRangeToProcessed,
  mapProcessedRangeToOriginal,
  type SourceMap,
} from './source-map';

export type DocumentBlockType =
  | 'paragraph'
  | 'heading'
  | 'section'
  | 'equation'
  | 'definition'
  | 'theorem'
  | 'proof'
  | 'image'
  | 'chart'
  | 'geogebra'
  | 'reference'
  | 'expandable'
  | 'code';

export interface DocumentBlock {
  id: string;
  type: DocumentBlockType;
  start: number;
  end: number;
  source: string;
  anchorId?: string;
  parentId: string | null;
  editable: boolean;
  container: boolean;
  display?: boolean;
  processedStart: number;
  processedEnd: number;
}

export interface DocumentModel {
  markdown: string;
  processed: string;
  map: SourceMap;
  blocks: DocumentBlock[];
}

interface RawBlock {
  type: DocumentBlockType;
  start: number;
  end: number;
  anchorId?: string;
  container: boolean;
  display?: boolean;
  editable: boolean;
}

const CONTAINER_TYPES = new Set<DocumentBlockType>([
  'definition',
  'theorem',
  'proof',
  'expandable',
]);

const FENCE_REGEX = /^```([^\n`]*)\r?\n([\s\S]*?)^```/gm;
const HEADING_REGEX = /^(#{1,6})[ \t]+(.+)$/gm;
const DISPLAY_MATH_REGEX = /\$\$([\s\S]*?)\$\$/g;
const INLINE_MATH_REGEX = /(?<!\$)\$(?!\$)([^$\n]+?)\$(?!\$)/g;

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && aEnd > bStart;
}

function containsRange(parent: RawBlock, child: RawBlock): boolean {
  return child.start >= parent.start && child.end <= parent.end && !(child.start === parent.start && child.end === parent.end);
}

function isClaimed(start: number, end: number, claimed: RawBlock[]): boolean {
  return claimed.some((block) => rangesOverlap(start, end, block.start, block.end));
}

function collectChartBlocks(content: string): RawBlock[] {
  const blocks: RawBlock[] = [];
  const re = new RegExp(FENCE_REGEX.source, FENCE_REGEX.flags);
  let match: RegExpExecArray | null;

  while ((match = re.exec(content)) !== null) {
    const language = match[1].trim();
    const start = match.index;
    const end = match.index + match[0].length;

    if (/^plotly2d(?:-anchor:.+)?$/.test(language) || /^plotly3d(?:-anchor:.+)?$/.test(language)) {
      const anchorMatch = language.match(/^plotly(?:2d|3d)-anchor:(.+)$/);
      blocks.push({
        type: 'chart',
        start,
        end,
        anchorId: anchorMatch?.[1],
        container: false,
        editable: true,
      });
    } else if (language === 'geogebra' || language.startsWith('geogebra:')) {
      blocks.push({
        type: 'geogebra',
        start,
        end,
        anchorId: language.startsWith('geogebra:') ? language.slice('geogebra:'.length) : undefined,
        container: false,
        editable: true,
      });
    } else if (
      !language.startsWith('math-anchor:') &&
      !language.startsWith('definition-anchor:') &&
      !language.startsWith('theorem-anchor:') &&
      !language.startsWith('proof-anchor:') &&
      !language.startsWith('expandable-section:')
    ) {
      blocks.push({
        type: 'code',
        start,
        end,
        container: false,
        editable: true,
      });
    }
  }

  return blocks;
}

function collectDisplayMath(content: string, claimed: RawBlock[]): RawBlock[] {
  const blocks: RawBlock[] = [];
  const re = new RegExp(DISPLAY_MATH_REGEX.source, DISPLAY_MATH_REGEX.flags);
  let match: RegExpExecArray | null;

  while ((match = re.exec(content)) !== null) {
    const start = match.index;
    const end = match.index + match[0].length;
    if (match[0].startsWith('$${#eq:')) continue;
    if (isClaimed(start, end, claimed.filter((block) => block.type === 'equation' && block.anchorId))) continue;
    blocks.push({
      type: 'equation',
      start,
      end,
      container: false,
      display: true,
      editable: true,
    });
  }

  return blocks;
}

function collectInlineMath(content: string, claimed: RawBlock[]): RawBlock[] {
  const blocks: RawBlock[] = [];
  const re = new RegExp(INLINE_MATH_REGEX.source, INLINE_MATH_REGEX.flags);
  let match: RegExpExecArray | null;

  while ((match = re.exec(content)) !== null) {
    const start = match.index;
    const end = match.index + match[0].length;
    if (isClaimed(start, end, claimed.filter((block) => block.type === 'equation' || block.type === 'code' || block.type === 'chart'))) {
      continue;
    }
    blocks.push({
      type: 'equation',
      start,
      end,
      container: false,
      display: false,
      editable: true,
    });
  }

  return blocks;
}

function collectTextBlocks(content: string, start: number, end: number, occupied: RawBlock[]): RawBlock[] {
  const blocks: RawBlock[] = [];
  const slice = content.slice(start, end);
  const headingRe = new RegExp(HEADING_REGEX.source, HEADING_REGEX.flags);
  const headingRanges: Array<{ start: number; end: number }> = [];
  let headingMatch: RegExpExecArray | null;

  while ((headingMatch = headingRe.exec(slice)) !== null) {
    const absStart = start + headingMatch.index;
    const absEnd = absStart + headingMatch[0].length;
    if (!isClaimed(absStart, absEnd, occupied)) {
      headingRanges.push({ start: absStart, end: absEnd });
      blocks.push({
        type: 'heading',
        start: absStart,
        end: absEnd,
        container: false,
        editable: true,
      });
    }
  }

  const localOccupied = [
    ...occupied.map((block) => ({ start: block.start, end: block.end })),
    ...headingRanges,
  ].sort((a, b) => a.start - b.start);

  let cursor = start;
  const flushParagraph = (from: number, to: number) => {
    const raw = content.slice(from, to);
    const trimmedStartOffset = raw.search(/\S/);
    if (trimmedStartOffset === -1) return;
    const trimmedEndOffset = raw.length - raw.trimEnd().length;
    const paragraphStart = from + trimmedStartOffset;
    const paragraphEnd = to - trimmedEndOffset;
    if (paragraphEnd <= paragraphStart) return;
    if (isClaimed(paragraphStart, paragraphEnd, occupied)) return;
    blocks.push({
      type: 'paragraph',
      start: paragraphStart,
      end: paragraphEnd,
      container: true,
      editable: true,
    });
  };

  const gaps: Array<{ start: number; end: number }> = [];
  for (const range of localOccupied) {
    if (range.end <= start || range.start >= end) continue;
    const gapEnd = Math.max(start, range.start);
    if (gapEnd > cursor) gaps.push({ start: cursor, end: gapEnd });
    cursor = Math.max(cursor, Math.min(end, range.end));
  }
  if (cursor < end) gaps.push({ start: cursor, end });

  for (const gap of gaps) {
    const text = content.slice(gap.start, gap.end);
    const parts = text.split(/\n[ \t]*\n/);
    let offset = gap.start;
    for (const part of parts) {
      const partStart = offset;
      const partEnd = offset + part.length;
      flushParagraph(partStart, partEnd);
      offset = partEnd;
      const separator = content.slice(offset, gap.end).match(/^\n[ \t]*\n/);
      if (separator) offset += separator[0].length;
    }
  }

  return blocks;
}

function assignIdentities(blocks: RawBlock[]): DocumentBlock[] {
  const unanchoredCount = new Map<string, number>();

  return blocks.map((block) => {
    let id: string;
    if (block.type === 'reference') {
      id = `reference:@${block.start}`;
    } else if (block.anchorId) {
      id = `${block.type}:${block.anchorId}`;
    } else {
      const key = `${block.type}:${block.display === false ? 'inline' : 'block'}`;
      const ordinal = unanchoredCount.get(key) ?? 0;
      unanchoredCount.set(key, ordinal + 1);
      id = `${key}:@${ordinal}`;
    }

    return {
      id,
      type: block.type,
      start: block.start,
      end: block.end,
      source: '',
      anchorId: block.anchorId,
      parentId: null,
      editable: block.editable,
      container: block.container,
      display: block.display,
      processedStart: 0,
      processedEnd: 0,
    };
  });
}

function assignParents(blocks: DocumentBlock[]): void {
  const containers = blocks
    .filter((block) => block.container)
    .sort((a, b) => (a.end - a.start) - (b.end - b.start));

  for (const block of blocks) {
    const parent = containers.find((candidate) =>
      candidate.id !== block.id &&
      block.start >= candidate.start &&
      block.end <= candidate.end
    );
    block.parentId = parent?.id ?? null;
  }
}

export function identifyDocumentBlocks(markdown: string): DocumentModel {
  const { processed, map } = preprocessMarkdownWithMap(markdown);
  const raw: RawBlock[] = [];

  for (const anchor of extractDefinitionAnchors(markdown)) {
    raw.push({ type: 'definition', start: anchor.start, end: anchor.end, anchorId: anchor.anchorId, container: true, editable: true });
  }
  for (const anchor of extractTheoremAnchors(markdown)) {
    raw.push({ type: 'theorem', start: anchor.start, end: anchor.end, anchorId: anchor.anchorId, container: true, editable: true });
  }
  for (const anchor of extractProofAnchors(markdown)) {
    raw.push({ type: 'proof', start: anchor.start, end: anchor.end, anchorId: anchor.anchorId, container: true, editable: true });
  }
  for (const section of extractExpandableSections(markdown)) {
    raw.push({ type: 'expandable', start: section.start, end: section.end, container: true, editable: true });
  }
  for (const anchor of extractAnchors(markdown)) {
    raw.push({ type: 'equation', start: anchor.start, end: anchor.end, anchorId: anchor.anchorId, container: false, display: true, editable: true });
  }
  for (const anchor of extractImageAnchors(markdown)) {
    raw.push({ type: 'image', start: anchor.start, end: anchor.end, anchorId: anchor.anchorId, container: false, editable: true });
  }
  for (const section of extractSections(markdown)) {
    raw.push({ type: 'section', start: section.start, end: section.end, anchorId: section.id, container: false, editable: true });
  }

  raw.push(...collectChartBlocks(markdown));

  const claimedForMath = raw.filter((block) =>
    block.type === 'equation' || block.type === 'code' || block.type === 'chart' || block.type === 'geogebra'
  );
  raw.push(...collectDisplayMath(markdown, claimedForMath));

  const structural = raw.filter((block) => CONTAINER_TYPES.has(block.type) || [
    'equation',
    'image',
    'section',
    'chart',
    'geogebra',
    'code',
  ].includes(block.type) && block.display !== false);

  const topLevel = structural
    .filter((block) => !structural.some((other) => other !== block && containsRange(other, block) && CONTAINER_TYPES.has(other.type)))
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const textBlocks: RawBlock[] = [];
  let cursor = 0;
  for (const block of topLevel) {
    if (block.start > cursor) {
      textBlocks.push(...collectTextBlocks(markdown, cursor, block.start, structural));
    }
    cursor = Math.max(cursor, block.end);
  }
  if (cursor < markdown.length) {
    textBlocks.push(...collectTextBlocks(markdown, cursor, markdown.length, structural));
  }

  raw.push(...textBlocks);

  const claimedForInline = raw.filter((block) => block.type === 'equation' || block.type === 'code' || block.type === 'chart');
  raw.push(...collectInlineMath(markdown, claimedForInline));

  const references = [
    ...extractReferences(markdown).map((ref) => ({ ...ref, kind: 'eq' })),
    ...extractDefinitionReferences(markdown).map((ref) => ({ ...ref, kind: 'def' })),
    ...extractTheoremReferences(markdown).map((ref) => ({ ...ref, kind: 'thm' })),
    ...extractProofReferences(markdown).map((ref) => ({ ...ref, kind: 'prf' })),
    ...extractImageReferences(markdown).map((ref) => ({ ...ref, kind: 'img' })),
  ];

  for (const ref of references) {
    raw.push({
      type: 'reference',
      start: ref.start,
      end: ref.end,
      anchorId: `${ref.kind}:${ref.postSlug ? `${ref.postSlug}/` : ''}${ref.anchorId}`,
      container: false,
      editable: true,
    });
  }

  raw.sort((a, b) => a.start - b.start || b.end - a.end);

  const blocks = assignIdentities(raw).map((block) => {
    const processedRange = mapOriginalRangeToProcessed(map, block.start, block.end);
    return {
      ...block,
      source: markdown.slice(block.start, block.end),
      processedStart: processedRange.start,
      processedEnd: processedRange.end,
    };
  });

  assignParents(blocks);

  return { markdown, processed, map, blocks };
}

export function findBlockById(model: DocumentModel, id: string): DocumentBlock | undefined {
  return model.blocks.find((block) => block.id === id);
}

export function findBlockAtOriginalOffset(model: DocumentModel, offset: number): DocumentBlock | undefined {
  const candidates = model.blocks
    .filter((block) => offset >= block.start && offset < block.end)
    .sort((a, b) => (a.end - a.start) - (b.end - b.start));
  return candidates[0];
}

export function findBlockAtProcessedOffset(model: DocumentModel, processedOffset: number): DocumentBlock | undefined {
  const original = mapProcessedRangeToOriginal(model.map, processedOffset, processedOffset + 1);
  return findBlockAtOriginalOffset(model, original.start);
}

export function findBlockForAstPosition(
  model: DocumentModel,
  position?: { start?: { offset?: number }; end?: { offset?: number } }
): DocumentBlock | undefined {
  const start = position?.start?.offset;
  const end = position?.end?.offset;
  if (start === undefined || end === undefined) return undefined;
  const original = mapProcessedRangeToOriginal(model.map, start, end);
  const exact = model.blocks.find((block) => block.start === original.start && block.end === original.end);
  if (exact) return exact;
  return findBlockAtOriginalOffset(model, original.start);
}

export interface BlockRematchContext {
  editStart: number;
  editEndBefore: number;
}

export function rematchBlockIdentity(
  previous: DocumentBlock,
  nextBlocks: DocumentBlock[],
  context?: BlockRematchContext
): DocumentBlock | undefined {
  const sameParent = (block: DocumentBlock) => block.parentId === previous.parentId;

  if (previous.anchorId) {
    const byAnchor = nextBlocks.filter(
      (block) => block.type === previous.type && block.anchorId === previous.anchorId
    );
    if (byAnchor.length === 1) return byAnchor[0];
    if (byAnchor.length > 1) return undefined;
  }

  const byId = nextBlocks.find((block) => block.id === previous.id && block.type === previous.type);
  if (byId && (!previous.anchorId || byId.anchorId === previous.anchorId)) {
    return byId;
  }

  if (context) {
    const atEditStart = nextBlocks.filter(
      (block) =>
        block.type === previous.type &&
        sameParent(block) &&
        block.start === context.editStart
    );
    if (atEditStart.length === 1) return atEditStart[0];

    const overlapping = nextBlocks.filter(
      (block) =>
        block.type === previous.type &&
        sameParent(block) &&
        rangesOverlap(block.start, block.end, context.editStart, context.editEndBefore)
    );
    if (overlapping.length === 1) return overlapping[0];
  }

  return undefined;
}

export function resolveSelectionAfterEdit(
  previous: DocumentBlock,
  nextBlocks: DocumentBlock[],
  context?: BlockRematchContext
): string | null {
  return rematchBlockIdentity(previous, nextBlocks, context)?.id ?? null;
}
