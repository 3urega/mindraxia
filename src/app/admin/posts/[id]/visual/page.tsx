'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { usePostDocument } from '@/lib/use-post-document';
import { DocumentSessionProvider, useEditorDocumentSession } from '@/components/editor/DocumentSessionProvider';
import EditorHeader, { type EditorViewMode } from '@/components/editor/EditorHeader';
import FullMarkdownEditor from '@/components/editor/FullMarkdownEditor';
import EditorDocumentArea from '@/components/editor/EditorDocumentArea';
import EditorDocumentPane from '@/components/editor/EditorDocumentPane';
import EditorSidePanel from '@/components/editor/EditorSidePanel';
import VisualEditorShell from '@/components/editor/VisualEditorShell';
import ContextualEditOverlay from '@/components/editor/ContextualEditOverlay';
import type { InsertSnippetOptions } from '@/components/editor/EditorWritingTools';
import ReferenceSelectorModal from '@/components/ReferenceSelectorModal';
import ImageUploader from '@/components/ImageUploader';
import { findBlockById } from '@/lib/document-blocks';
import { findInsertedBlockId, insertAtRange } from '@/lib/document-insert';
import type { SlashSpecialPayload } from '@/lib/editor-cm-slash-menu';
import { buildImageAnchorMarkdown, buildReferenceSnippet } from '@/lib/reference-insert';
import type { Section } from '@/lib/section-anchors';

export default function VisualEditorPage() {
  const params = useParams();
  const postId = params.id as string;
  const postDoc = usePostDocument(postId);
  const [sections, setSections] = useState<Section[]>([]);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  if (postDoc.loading) {
    return <p className="py-12 text-center text-text-secondary">Cargando editor visual…</p>;
  }

  if (!postDoc.post) {
    return (
      <div className="rounded-lg border p-6 text-red-300" style={{ borderColor: 'rgba(239,68,68,0.4)' }}>
        {postDoc.error || 'No se pudo cargar el post'}
      </div>
    );
  }

  return (
    <DocumentSessionProvider markdown={postDoc.content}>
      <VisualEditorContent
        postId={postId}
        postDoc={postDoc}
        sections={sections}
        setSections={setSections}
        mobilePanelOpen={mobilePanelOpen}
        onMobilePanelOpen={() => setMobilePanelOpen(true)}
        onMobilePanelClose={() => setMobilePanelOpen(false)}
      />
    </DocumentSessionProvider>
  );
}

function VisualEditorContent({
  postId,
  postDoc,
  sections,
  setSections,
  mobilePanelOpen,
  onMobilePanelOpen,
  onMobilePanelClose,
}: {
  postId: string;
  postDoc: ReturnType<typeof usePostDocument>;
  sections: Section[];
  setSections: (sections: Section[]) => void;
  mobilePanelOpen: boolean;
  onMobilePanelOpen: () => void;
  onMobilePanelClose: () => void;
}) {
  const { state, session, refresh } = useEditorDocumentSession();
  const [viewMode, setViewMode] = useState<EditorViewMode>('visual');
  const [referenceModalOpen, setReferenceModalOpen] = useState(false);
  const [imageUploaderOpen, setImageUploaderOpen] = useState(false);
  const markdownInsertRangeRef = useRef<{ from: number; to: number } | null>(null);
  const pendingOpenEditBlockRef = useRef<string | null>(null);

  const handleSelectBlock = useCallback(
    (blockId: string) => {
      session.select(blockId);
      refresh();
    },
    [session, refresh]
  );

  const handleOpenBlockEdit = useCallback(
    (blockId: string) => {
      session.openEdit(blockId);
      refresh();
    },
    [session, refresh]
  );

  const handleApplyEdit = useCallback(() => {
    session.apply();
    refresh();
    postDoc.setContent(session.getState().markdown);
  }, [session, refresh, postDoc]);

  const handleCancelEdit = useCallback(() => {
    session.cancel();
    refresh();
  }, [session, refresh]);

  const handleDraftChange = useCallback(
    (draft: string) => {
      session.updateDraft(draft);
      refresh();
    },
    [session, refresh]
  );

  const handleEditFieldsChange = useCallback(
    (partial: Parameters<typeof session.updateEditFields>[0]) => {
      session.updateEditFields(partial);
      refresh();
    },
    [session, refresh]
  );

  const pending = state.pending;
  const pendingBlock = pending ? findBlockById(state.model, pending.blockId) : undefined;

  const isDirty = postDoc.isDirtyWithContent(state.markdown);

  const handleSave = useCallback(async () => {
    const md = session.getState().markdown;
    await postDoc.save({ contentOverride: md });
  }, [session, postDoc]);

  const handleSaveAndExit = useCallback(async () => {
    const md = session.getState().markdown;
    await postDoc.save({ contentOverride: md, redirectToList: true });
  }, [session, postDoc]);

  const handleMarkdownDocumentChange = useCallback(
    (markdown: string) => {
      session.setMarkdown(markdown);
      refresh();
      postDoc.setContent(markdown);
    },
    [session, refresh, postDoc]
  );

  const insertMarkdownAtRange = useCallback(
    (snippet: string, range: { from: number; to: number }, openEdit?: boolean) => {
      const base = session.getState().markdown;
      const { markdown, insertStart, insertEnd } = insertAtRange(
        base,
        range.from,
        range.to,
        snippet
      );
      session.setMarkdown(markdown);
      const blockId = findInsertedBlockId(session.getState().model, insertStart, insertEnd);
      if (blockId) session.select(blockId);
      refresh();
      postDoc.setContent(markdown);
      markdownInsertRangeRef.current = null;
      if (openEdit && blockId) {
        if (viewMode === 'visual') {
          session.openEdit(blockId);
          refresh();
        } else {
          pendingOpenEditBlockRef.current = blockId;
        }
      }
    },
    [session, refresh, postDoc, viewMode]
  );

  const handleInsertSnippet = useCallback(
    (snippet: string, options?: InsertSnippetOptions) => {
      if (!state.selectedId || state.pending) return;
      session.insertAfterSelected(snippet, { openEdit: options?.openEdit });
      refresh();
      postDoc.setContent(session.getState().markdown);
    },
    [session, refresh, postDoc, state.selectedId, state.pending]
  );

  const handleSlashSpecialAction = useCallback((payload: SlashSpecialPayload) => {
    markdownInsertRangeRef.current = {
      from: payload.replaceFrom,
      to: payload.replaceTo,
    };
    if (payload.kind === 'openReferences') setReferenceModalOpen(true);
    else setImageUploaderOpen(true);
  }, []);

  const handleReferenceSelect = useCallback(
    (
      refType: Parameters<typeof buildReferenceSnippet>[0]['refType'],
      anchorId: string,
      targetPostSlug: string,
      embed?: boolean
    ) => {
      const snippet = buildReferenceSnippet({
        refType,
        targetAnchorId: anchorId,
        postSlug: targetPostSlug,
        currentPostSlug: postDoc.slug,
        embed,
      });
      const range = markdownInsertRangeRef.current;
      if (range && viewMode === 'markdown') {
        insertMarkdownAtRange(snippet, range, true);
      } else {
        handleInsertSnippet(snippet, { openEdit: true });
      }
      setReferenceModalOpen(false);
    },
    [handleInsertSnippet, insertMarkdownAtRange, postDoc.slug, viewMode]
  );

  const handleCiteLocalAnchor = useCallback(
    (
      refType: Parameters<typeof buildReferenceSnippet>[0]['refType'],
      anchorId: string
    ) => {
      const snippet = buildReferenceSnippet({
        refType,
        targetAnchorId: anchorId,
        postSlug: postDoc.slug,
        currentPostSlug: postDoc.slug,
      });
      handleInsertSnippet(snippet, { openEdit: true });
    },
    [handleInsertSnippet, postDoc.slug]
  );

  const handleImageUploaded = useCallback(
    (url: string, alt: string, anchorId?: string, description?: string) => {
      const markdown = buildImageAnchorMarkdown(url, alt, anchorId, description);
      const range = markdownInsertRangeRef.current;
      if (range && viewMode === 'markdown') {
        insertMarkdownAtRange(markdown, range, Boolean(anchorId));
      } else {
        handleInsertSnippet(markdown, { openEdit: Boolean(anchorId) });
      }
      setImageUploaderOpen(false);
    },
    [handleInsertSnippet, insertMarkdownAtRange, viewMode]
  );

  const handleViewModeChange = useCallback(
    (next: EditorViewMode) => {
      if (next === viewMode) return;
      if (state.pending) {
        if (
          !window.confirm(
            'Hay una edición contextual abierta. Se cancelará al cambiar de modo. ¿Continuar?'
          )
        ) {
          return;
        }
        session.cancel();
        refresh();
      }
      setViewMode(next);
    },
    [viewMode, state.pending, session, refresh]
  );

  useEffect(() => {
    if (viewMode !== 'visual' || !pendingOpenEditBlockRef.current) return;
    const blockId = pendingOpenEditBlockRef.current;
    pendingOpenEditBlockRef.current = null;
    session.openEdit(blockId);
    refresh();
  }, [viewMode, session, refresh]);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const sidePanel = (
    <EditorSidePanel
      sections={sections}
      blocks={state.model.blocks}
      selectedId={state.selectedId}
      hasPendingEdit={Boolean(state.pending)}
      onSelectBlock={handleSelectBlock}
      onOpenBlockEdit={handleOpenBlockEdit}
      onInsertSnippet={handleInsertSnippet}
      onOpenReferences={() => {
        markdownInsertRangeRef.current = null;
        setReferenceModalOpen(true);
      }}
      onOpenImageUpload={() => {
        markdownInsertRangeRef.current = null;
        setImageUploaderOpen(true);
      }}
      onCiteLocalAnchor={handleCiteLocalAnchor}
      postSettings={{
        title: postDoc.title,
        slug: postDoc.slug,
        excerpt: postDoc.excerpt,
        tags: postDoc.tags,
        categoryIds: postDoc.categoryIds,
        subcategoryIds: postDoc.subcategoryIds,
        saving: postDoc.saving,
        onTitleChange: postDoc.handleTitleChange,
        onSlugChange: postDoc.setSlug,
        onExcerptChange: postDoc.setExcerpt,
        onTagsChange: postDoc.setTags,
        onCategoryIdsChange: postDoc.setCategoryIds,
        onSubcategoryIdsChange: postDoc.setSubcategoryIds,
      }}
      relatedSettings={{
        postId,
        parentPostId: postDoc.parentPostId,
        parentPost: postDoc.parentPost,
        associatedPosts: postDoc.associatedPosts,
        saving: postDoc.saving,
        onDelete: () => void postDoc.deletePost(),
      }}
      open
      onClose={onMobilePanelClose}
    />
  );

  return (
    <>
    <VisualEditorShell
      header={null}
      renderHeader={() => (
        <EditorHeader
          postId={postId}
          title={postDoc.title}
          slug={postDoc.slug}
          published={postDoc.published}
          onPublishedChange={postDoc.setPublished}
          isDirty={isDirty}
          saving={postDoc.saving}
          saveMessage={postDoc.saveMessage}
          error={postDoc.error}
          onSave={() => void handleSave()}
          onSaveAndExit={() => void handleSaveAndExit()}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
          onTogglePanel={onMobilePanelOpen}
          panelOpen={mobilePanelOpen}
        />
      )}
      documentPane={
        viewMode === 'visual' ? (
          <EditorDocumentPane
            content={state.markdown}
            currentSlug={postDoc.slug}
            selectedId={state.selectedId}
            onSectionsChange={setSections}
          />
        ) : (
          <EditorDocumentArea variant="markdown">
            <FullMarkdownEditor
              value={state.markdown}
              onChange={handleMarkdownDocumentChange}
              onSlashSpecialAction={handleSlashSpecialAction}
              className="h-full"
            />
          </EditorDocumentArea>
        )
      }
      sidePanel={sidePanel}
      mobilePanelOpen={mobilePanelOpen}
      onMobilePanelOpen={onMobilePanelOpen}
      onMobilePanelClose={onMobilePanelClose}
    />
    {referenceModalOpen && (
      <ReferenceSelectorModal
        postId={postId}
        currentPostSlug={postDoc.slug}
        onSelectEquation={(anchorId, targetSlug, embed) =>
          handleReferenceSelect('eq', anchorId, targetSlug, embed)
        }
        onSelectImage={(anchorId, targetSlug, embed) =>
          handleReferenceSelect('img', anchorId, targetSlug, embed)
        }
        onSelectDefinition={(anchorId, targetSlug, embed) =>
          handleReferenceSelect('def', anchorId, targetSlug, embed)
        }
        onSelectTheorem={(anchorId, targetSlug, embed) =>
          handleReferenceSelect('thm', anchorId, targetSlug, embed)
        }
        onClose={() => {
          markdownInsertRangeRef.current = null;
          setReferenceModalOpen(false);
        }}
      />
    )}
    {imageUploaderOpen && (
      <ImageUploader
        postId={postId}
        onSelect={handleImageUploaded}
        onClose={() => {
          markdownInsertRangeRef.current = null;
          setImageUploaderOpen(false);
        }}
      />
    )}
    {pending && pendingBlock && (
      <ContextualEditOverlay
        blockType={pendingBlock.type}
        draft={pending.draft}
        editFields={pending.editFields}
        previewStatus={state.previewStatus}
        postId={postId}
        currentPostSlug={postDoc.slug}
        onDraftChange={handleDraftChange}
        onEditFieldsChange={handleEditFieldsChange}
        onApply={handleApplyEdit}
        onCancel={handleCancelEdit}
      />
    )}
  </>
  );
}