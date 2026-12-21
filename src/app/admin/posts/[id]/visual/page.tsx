'use client';

import { useCallback, useState } from 'react';
import { useParams } from 'next/navigation';
import { usePostDocument } from '@/lib/use-post-document';
import { DocumentSessionProvider, useEditorDocumentSession } from '@/components/editor/DocumentSessionProvider';
import EditorHeader from '@/components/editor/EditorHeader';
import EditorDocumentPane from '@/components/editor/EditorDocumentPane';
import EditorSidePanel from '@/components/editor/EditorSidePanel';
import VisualEditorShell from '@/components/editor/VisualEditorShell';
import ContextualEditOverlay from '@/components/editor/ContextualEditOverlay';
import { findBlockById } from '@/lib/document-blocks';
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

  const isDirty =
    state.markdown !== postDoc.persistedContent ||
    postDoc.published !== postDoc.persistedPublished;

  const handleSave = useCallback(async () => {
    const md = session.getState().markdown;
    await postDoc.save({ contentOverride: md });
  }, [session, postDoc]);

  const sidePanel = (
    <EditorSidePanel
      sections={sections}
      blocks={state.model.blocks}
      selectedId={state.selectedId}
      onSelectBlock={handleSelectBlock}
      onOpenBlockEdit={handleOpenBlockEdit}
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
          onTogglePanel={onMobilePanelOpen}
          panelOpen={mobilePanelOpen}
        />
      )}
      documentPane={
        <EditorDocumentPane
          content={state.markdown}
          currentSlug={postDoc.slug}
          selectedId={state.selectedId}
          onSectionsChange={setSections}
        />
      }
      sidePanel={sidePanel}
      mobilePanelOpen={mobilePanelOpen}
      onMobilePanelOpen={onMobilePanelOpen}
      onMobilePanelClose={onMobilePanelClose}
    />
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