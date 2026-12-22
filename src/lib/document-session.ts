/**
 * Estado documental del editor.
 * Un único string Markdown. Sin almacenamiento persistente paralelo.
 */

import katex from 'katex';
import {
  findBlockById,
  identifyDocumentBlocks,
  resolveSelectionAfterEdit,
  type DocumentBlockType,
  type DocumentModel,
} from './document-blocks';
import { applyOriginalReplacements, replaceOriginalRange } from './document-edit';
import { findInsertedBlockId, insertAfterBlock } from './document-insert';
import {
  type EditableBlockFields,
  parseEditableBlock,
  serializeEditableBlock,
} from './editor-block-compose';
import { extractImageAnchors } from './image-anchors';
import { isValidReferenceDraft } from './editor-reference-compose';
import { isValidSectionDraft } from './editor-prose-compose';
import {
  isValidChartJson,
  parseChartFence,
  parseGeogebraFence,
  resolveGeogebraMaterialId,
} from './editor-chart-compose';

export type { EditableBlockFields } from './editor-block-compose';

export type DocumentValidity = 'valid' | 'incomplete' | 'invalid';
export type PreviewStatus = 'idle' | 'valid' | 'incomplete' | 'render-error';
export type EditLifecycle = 'idle' | 'pending' | 'applied' | 'cancelled';

export interface PendingEdit {
  blockId: string;
  originalSource: string;
  draft: string;
  snapshotMarkdown: string;
  editFields?: EditableBlockFields;
}

export interface DocumentSessionState {
  markdown: string;
  model: DocumentModel;
  selectedId: string | null;
  pending: PendingEdit | null;
  lifecycle: EditLifecycle;
  previewStatus: PreviewStatus;
  documentValidity: DocumentValidity;
}

export interface DocumentSession {
  getState: () => DocumentSessionState;
  setMarkdown: (markdown: string) => DocumentSessionState;
  select: (blockId: string | null) => DocumentSessionState;
  openEdit: (blockId?: string) => DocumentSessionState;
  updateDraft: (draft: string) => DocumentSessionState;
  updateEditFields: (
    partial: Partial<
      Pick<
        EditableBlockFields,
        | 'anchorIdRaw'
        | 'description'
        | 'body'
        | 'altText'
        | 'refType'
        | 'postSlug'
        | 'embed'
        | 'headingLevel'
        | 'sectionLevel'
        | 'chartLanguage'
        | 'geogebraMaterialId'
      >
    >
  ) => DocumentSessionState;
  apply: () => DocumentSessionState;
  cancel: () => DocumentSessionState;
  replaceBlock: (blockId: string, nextSource: string) => DocumentSessionState;
  replaceRanges: (replacements: Array<{ start: number; end: number; next: string }>) => DocumentSessionState;
  insertAfterSelected: (
    snippet: string,
    options?: { openEdit?: boolean }
  ) => DocumentSessionState;
}

function countUnescaped(source: string, token: string): number {
  return source.split(token).length - 1;
}

export function classifyDraft(draft: string): { validity: DocumentValidity; previewStatus: PreviewStatus } {
  const openBraces = (draft.match(/\{/g) || []).length;
  const closeBraces = (draft.match(/\}/g) || []).length;
  const displayDelimiters = countUnescaped(draft, '$$');
  const beginEnv = (draft.match(/\\begin\{[^}]+\}/g) || []).length;
  const endEnv = (draft.match(/\\end\{[^}]+\}/g) || []).length;

  if (openBraces !== closeBraces || displayDelimiters % 2 !== 0 || beginEnv !== endEnv || /\\[a-zA-Z]+\{[^}]*$/.test(draft)) {
    return { validity: 'incomplete', previewStatus: 'incomplete' };
  }

  return { validity: 'valid', previewStatus: 'valid' };
}

export function previewLatex(draft: string): PreviewStatus {
  const classified = classifyDraft(draft);
  if (classified.previewStatus === 'incomplete') return 'incomplete';

  const looksLikeMath = /\$|\\begin\{|\\frac|\\sum|\\int/.test(draft);
  if (!looksLikeMath) return 'valid';

  try {
    const math = draft
      .replace(/^\$\$/, '')
      .replace(/\$\$$/, '')
      .replace(/^\$/, '')
      .replace(/\$$/, '')
      .replace(/^\$\$\{#eq:[^}]+\}/, '')
      .replace(/\|descripción:[^$]*\$\$?$/, '')
      .trim();
    katex.renderToString(math, { throwOnError: false, displayMode: true, strict: 'ignore' });
    return 'valid';
  } catch {
    return 'render-error';
  }
}

const CONTAINER_ANCHOR_PREFIX: Partial<Record<DocumentBlockType, string>> = {
  definition: '#def:',
  theorem: '#thm:',
  proof: '#prf:',
};

function previewContainerAnchor(
  draft: string,
  type: 'definition' | 'theorem' | 'proof'
): PreviewStatus {
  const prefix = CONTAINER_ANCHOR_PREFIX[type];
  if (!prefix) return 'valid';
  const trimmed = draft.trim();
  if (!trimmed.startsWith(`:::${type}{${prefix}`) || !trimmed.endsWith(':::')) {
    return 'incomplete';
  }
  return 'valid';
}

/** Estado de preview del borrador según el tipo de bloque en edición. */
export function previewDraftForBlock(blockType: DocumentBlockType, draft: string): PreviewStatus {
  if (blockType === 'equation') return previewLatex(draft);
  if (blockType === 'definition' || blockType === 'theorem' || blockType === 'proof') {
    return previewContainerAnchor(draft, blockType as 'definition' | 'theorem' | 'proof');
  }
  if (blockType === 'paragraph' || blockType === 'heading') {
    return classifyDraft(draft).previewStatus;
  }
  if (blockType === 'expandable') {
    const trimmed = draft.trim();
    if (!/^:::expand\{[^}]+\}[\s\S]*:::$/.test(trimmed)) return 'incomplete';
    return 'valid';
  }
  if (blockType === 'image') {
    const anchors = extractImageAnchors(draft);
    if (anchors.length !== 1 || !anchors[0].imageUrl.trim()) return 'incomplete';
    return 'valid';
  }
  if (blockType === 'reference') {
    if (!isValidReferenceDraft(draft)) return 'incomplete';
    return 'valid';
  }
  if (blockType === 'section') {
    if (!isValidSectionDraft(draft)) return 'incomplete';
    return 'valid';
  }
  if (blockType === 'chart') {
    const body = parseChartFence(draft)?.body ?? draft;
    if (!isValidChartJson(body)) return 'incomplete';
    return 'valid';
  }
  if (blockType === 'geogebra') {
    const fence = parseGeogebraFence(draft);
    if (!fence) return 'incomplete';
    if (!resolveGeogebraMaterialId(fence.language, fence.body)) return 'incomplete';
    return 'valid';
  }
  return 'valid';
}

/** Validez del documento completo (no confundir con el borrador temporal en edición). */
function documentValidityOf(_markdown: string): DocumentValidity {
  return 'valid';
}

function rebuild(markdown: string, selectedId: string | null, pending: PendingEdit | null, lifecycle: EditLifecycle, previewStatus: PreviewStatus): DocumentSessionState {
  const model = identifyDocumentBlocks(markdown);
  const selected = selectedId ? rematchSelection(model, selectedId) : null;
  return {
    markdown,
    model,
    selectedId: selected,
    pending,
    lifecycle,
    previewStatus,
    documentValidity: documentValidityOf(markdown),
  };
}

function rematchSelection(model: DocumentModel, selectedId: string): string | null {
  return findBlockById(model, selectedId)?.id ?? null;
}

function beginEditForBlock(
  current: DocumentSessionState,
  blockId: string
): DocumentSessionState {
  const block = findBlockById(current.model, blockId);
  if (!block || !block.editable) return current;

  const editFields = parseEditableBlock(block.source, block.type);
  const draft = editFields ? serializeEditableBlock(editFields) : block.source;

  return {
    ...current,
    selectedId: block.id,
    pending: {
      blockId: block.id,
      originalSource: block.source,
      draft,
      snapshotMarkdown: current.markdown,
      editFields: editFields ?? undefined,
    },
    lifecycle: 'pending',
    previewStatus: previewDraftForBlock(block.type, draft),
  };
}

export function createDocumentSession(initialMarkdown: string): DocumentSession {
  let state = rebuild(initialMarkdown, null, null, 'idle', 'idle');

  const api: DocumentSession = {
    getState: () => state,

    setMarkdown(markdown: string) {
      state = rebuild(markdown, state.selectedId, null, 'idle', 'idle');
      return state;
    },

    select(blockId: string | null) {
      if (state.pending && blockId !== state.pending.blockId) {
        return state;
      }
      const selectedId = blockId && findBlockById(state.model, blockId) ? blockId : null;
      state = { ...state, selectedId };
      return state;
    },

    openEdit(blockId?: string) {
      const targetId = blockId ?? state.selectedId;
      if (!targetId) return state;
      state = beginEditForBlock(state, targetId);
      return state;
    },

    updateDraft(draft: string) {
      if (!state.pending) return state;
      if (state.pending.editFields) return state;
      const block = findBlockById(state.model, state.pending.blockId);
      state = {
        ...state,
        pending: { ...state.pending, draft },
        lifecycle: 'pending',
        previewStatus: block ? previewDraftForBlock(block.type, draft) : 'valid',
      };
      return state;
    },

    updateEditFields(partial) {
      if (!state.pending?.editFields) return state;
      const block = findBlockById(state.model, state.pending.blockId);
      if (!block) return state;

      const editFields: EditableBlockFields = { ...state.pending.editFields, ...partial };
      const draft = serializeEditableBlock(editFields);

      state = {
        ...state,
        pending: { ...state.pending, editFields, draft },
        lifecycle: 'pending',
        previewStatus: previewDraftForBlock(block.type, draft),
      };
      return state;
    },

    apply() {
      if (!state.pending) return state;
      const block = findBlockById(state.model, state.pending.blockId);
      if (!block) {
        state = { ...state, pending: null, lifecycle: 'cancelled', previewStatus: 'idle' };
        return state;
      }

      const markdown = replaceOriginalRange(state.markdown, block.start, block.end, state.pending.draft);
      const previous = block;
      const nextModel = identifyDocumentBlocks(markdown);
      const selectedId = resolveSelectionAfterEdit(previous, nextModel.blocks, {
        editStart: block.start,
        editEndBefore: block.end,
      });
      state = {
        markdown,
        model: nextModel,
        selectedId,
        pending: null,
        lifecycle: 'applied',
        previewStatus: 'idle',
        documentValidity: documentValidityOf(markdown),
      };
      return state;
    },

    cancel() {
      if (!state.pending) return state;
      state = rebuild(state.pending.snapshotMarkdown, state.pending.blockId, null, 'cancelled', 'idle');
      return state;
    },

    replaceBlock(blockId: string, nextSource: string) {
      const block = findBlockById(state.model, blockId);
      if (!block) return state;
      const markdown = replaceOriginalRange(state.markdown, block.start, block.end, nextSource);
      const nextModel = identifyDocumentBlocks(markdown);
      const selectedId = resolveSelectionAfterEdit(block, nextModel.blocks, {
        editStart: block.start,
        editEndBefore: block.end,
      });
      state = {
        markdown,
        model: nextModel,
        selectedId,
        pending: null,
        lifecycle: 'applied',
        previewStatus: 'idle',
        documentValidity: documentValidityOf(markdown),
      };
      return state;
    },

    replaceRanges(replacements) {
      const markdown = applyOriginalReplacements(state.markdown, replacements);
      state = rebuild(markdown, state.selectedId, null, 'applied', 'idle');
      return state;
    },

    insertAfterSelected(snippet: string, options?: { openEdit?: boolean }) {
      if (state.pending) return state;
      const block = state.selectedId
        ? findBlockById(state.model, state.selectedId) ?? null
        : null;
      const { markdown, insertStart, insertEnd } = insertAfterBlock(
        state.markdown,
        block,
        snippet
      );
      const nextModel = identifyDocumentBlocks(markdown);
      const selectedId = findInsertedBlockId(nextModel, insertStart, insertEnd);
      state = {
        markdown,
        model: nextModel,
        selectedId,
        pending: null,
        lifecycle: 'applied',
        previewStatus: 'idle',
        documentValidity: documentValidityOf(markdown),
      };
      if (options?.openEdit && selectedId) {
        state = beginEditForBlock(state, selectedId);
      }
      return state;
    },
  };

  return api;
}
