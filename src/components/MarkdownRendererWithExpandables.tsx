'use client';

import { useState } from 'react';
import MarkdownRenderer from './MarkdownRenderer';
import ExpandableSectionsControl from './ExpandableSectionsControl';
import PostTableOfContents from './PostTableOfContents';
import { Section } from '@/lib/section-anchors';
import type { DocumentModel } from '@/lib/document-blocks';
import type { EditorAnchorBlockIds } from '@/lib/editor-selection';

interface MarkdownRendererWithExpandablesProps {
  content: string;
  currentSlug?: string;
  editorMode?: boolean;
  documentModel?: DocumentModel;
  editorAnchorBlockIds?: EditorAnchorBlockIds;
  selectedBlockId?: string | null;
  onEditorActivateBlock?: (blockId: string) => void;
  onSectionsChangeExternal?: (sections: Section[]) => void;
}

export default function MarkdownRendererWithExpandables({
  content,
  currentSlug,
  editorMode = false,
  documentModel,
  editorAnchorBlockIds,
  selectedBlockId = null,
  onEditorActivateBlock,
  onSectionsChangeExternal,
}: MarkdownRendererWithExpandablesProps) {
  const [expandableSectionIds, setExpandableSectionIds] = useState<string[]>([]);
  const [sections, setSections] = useState<Section[]>([]);

  const handleSectionsChange = (next: Section[]) => {
    setSections(next);
    onSectionsChangeExternal?.(next);
  };

  return (
    <>
      <ExpandableSectionsControl sectionIds={expandableSectionIds} />
      <MarkdownRenderer
        content={content}
        currentSlug={currentSlug}
        onExpandableSectionsChange={setExpandableSectionIds}
        onSectionsChange={handleSectionsChange}
        editorMode={editorMode}
        documentModel={documentModel}
        editorAnchorBlockIds={editorAnchorBlockIds}
        selectedBlockId={selectedBlockId}
        onEditorActivateBlock={onEditorActivateBlock}
      />
      {!editorMode && <PostTableOfContents sections={sections} currentSlug={currentSlug} />}
    </>
  );
}









