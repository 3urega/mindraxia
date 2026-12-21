'use client';

import { useCallback, useRef } from 'react';
import MarkdownRendererWithExpandables from '@/components/MarkdownRendererWithExpandables';
import {
  resolveBlockIdForEdit,
  resolveBlockIdFromDomEvent,
  shouldIgnoreEditorSelection,
} from '@/lib/editor-selection';
import { useEditorDocumentSession } from './DocumentSessionProvider';
import EditorDocumentArea from './EditorDocumentArea';
import type { Section } from '@/lib/section-anchors';

interface EditorDocumentPaneProps {
  content: string;
  currentSlug: string;
  selectedId: string | null;
  onSectionsChange?: (sections: Section[]) => void;
}

const SINGLE_CLICK_DELAY_MS = 280;

export default function EditorDocumentPane({
  content,
  currentSlug,
  selectedId,
  onSectionsChange,
}: EditorDocumentPaneProps) {
  const { session, refresh, anchorBlockIds, state } = useEditorDocumentSession();
  const singleClickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSingleClickTimer = useCallback(() => {
    if (singleClickTimer.current) {
      clearTimeout(singleClickTimer.current);
      singleClickTimer.current = null;
    }
  }, []);

  const tryOpenEdit = useCallback(
    (blockId: string) => {
      session.openEdit(blockId);
      refresh();
    },
    [session, refresh]
  );

  const handleEditorActivateBlock = useCallback(
    (blockId: string) => {
      tryOpenEdit(blockId);
    },
    [tryOpenEdit]
  );

  const handlePointerUp = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (shouldIgnoreEditorSelection(event.target)) return;

      const model = session.getState().model;

      if (event.detail >= 2) {
        clearSingleClickTimer();
        event.preventDefault();
        const blockId = resolveBlockIdForEdit(event.target, model);
        if (blockId) tryOpenEdit(blockId);
        return;
      }

      if (event.detail !== 1) return;

      clearSingleClickTimer();
      const blockId = resolveBlockIdFromDomEvent(event.target);
      singleClickTimer.current = setTimeout(() => {
        singleClickTimer.current = null;
        if (blockId) {
          session.select(blockId);
          refresh();
        }
      }, SINGLE_CLICK_DELAY_MS);
    },
    [session, refresh, clearSingleClickTimer, tryOpenEdit]
  );

  const handleDoubleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (shouldIgnoreEditorSelection(event.target)) return;
      clearSingleClickTimer();
      event.preventDefault();
      const blockId = resolveBlockIdForEdit(event.target, session.getState().model);
      if (blockId) tryOpenEdit(blockId);
    },
    [session, clearSingleClickTimer, tryOpenEdit]
  );

  return (
    <EditorDocumentArea
      variant="visual"
      onPointerUp={handlePointerUp}
      onDoubleClick={handleDoubleClick}
    >
      <article
        className={`markdown-body editor-document-canvas w-full p-6 transition-shadow sm:p-10 ${
          selectedId ? 'editor-has-selection' : ''
        }`}
        style={{
          backgroundColor: 'rgba(26, 26, 46, 0.35)',
        }}
      >
        <MarkdownRendererWithExpandables
          content={content}
          currentSlug={currentSlug}
          editorMode
          documentModel={state.model}
          editorAnchorBlockIds={anchorBlockIds}
          selectedBlockId={selectedId}
          onEditorActivateBlock={handleEditorActivateBlock}
          onSectionsChangeExternal={onSectionsChange}
        />
      </article>
    </EditorDocumentArea>
  );
}