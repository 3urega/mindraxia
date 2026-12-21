'use client';

import { useCallback, useState } from 'react';
import MarkdownRendererWithExpandables from '@/components/MarkdownRendererWithExpandables';
import { findBlockById } from '@/lib/document-blocks';
import { resolveBlockIdFromDomEvent, shouldIgnoreEditorSelection } from '@/lib/editor-selection';
import { useEditorDocumentSession } from './DocumentSessionProvider';
import type { Section } from '@/lib/section-anchors';

interface EditorDocumentPaneProps {
  content: string;
  currentSlug: string;
  selectedId: string | null;
  onSectionsChange?: (sections: Section[]) => void;
}

export default function EditorDocumentPane({
  content,
  currentSlug,
  selectedId,
  onSectionsChange,
}: EditorDocumentPaneProps) {
  const { session, refresh, anchorBlockIds, state } = useEditorDocumentSession();

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const blockId = resolveBlockIdFromDomEvent(event.target);
      if (blockId) {
        session.select(blockId);
        refresh();
      }
    },
    [session, refresh]
  );

  const handleDoubleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (shouldIgnoreEditorSelection(event.target)) return;
      const blockId = resolveBlockIdFromDomEvent(event.target);
      if (!blockId) return;
      const block = findBlockById(state.model, blockId);
      if (!block?.editable) return;
      session.openEdit(blockId);
      refresh();
    },
    [session, refresh, state.model]
  );

  return (
    <div
      id="editor-document-scroll"
      className="flex-1 overflow-y-auto"
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
    >
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <article
          className={`markdown-body editor-document-canvas rounded-xl border p-6 sm:p-10 transition-shadow ${
            selectedId ? 'editor-has-selection' : ''
          }`}
          style={{
            borderColor: 'var(--border-glow)',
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
            onSectionsChangeExternal={onSectionsChange}
          />
        </article>
      </div>
    </div>
  );
}