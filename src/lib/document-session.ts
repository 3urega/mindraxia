/**
 * Estado documental del editor.
 * Un único string Markdown. Sin almacenamiento persistente paralelo.
 */

import katex from 'katex';
import {
  findBlockById,
  identifyDocumentBlocks,
  resolveSelectionAfterEdit,
  type DocumentModel,
} from './document-blocks';
import { applyOriginalReplacements, replaceOriginalRange } from './document-edit';

export type DocumentValidity = 'valid' | 'incomplete' | 'invalid';
export type PreviewStatus = 'idle' | 'valid' | 'incomplete' | 'render-error';
export type EditLifecycle = 'idle' | 'pending' | 'applied' | 'cancelled';

export interface PendingEdit {
  blockId: string;
  originalSource: string;
  draft: string;
  snapshotMarkdown: string;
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
  apply: () => DocumentSessionState;
  cancel: () => DocumentSessionState;
  replaceBlock: (blockId: string, nextSource: string) => DocumentSessionState;
  replaceRanges: (replacements: Array<{ start: number; end: number; next: string }>) => DocumentSessionState;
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
      const block = findBlockById(state.model, targetId);
      if (!block || !block.editable) return state;
      state = {
        ...state,
        selectedId: block.id,
        pending: {
          blockId: block.id,
          originalSource: block.source,
          draft: block.source,
          snapshotMarkdown: state.markdown,
        },
        lifecycle: 'pending',
        previewStatus: previewLatex(block.source),
      };
      return state;
    },

    updateDraft(draft: string) {
      if (!state.pending) return state;
      state = {
        ...state,
        pending: { ...state.pending, draft },
        lifecycle: 'pending',
        previewStatus: previewLatex(draft),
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
  };

  return api;
}
