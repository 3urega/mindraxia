'use client';

import { useCallback, useState } from 'react';
import { useParams } from 'next/navigation';
import { usePostDocument } from '@/lib/use-post-document';
import { DocumentSessionProvider, useEditorDocumentSession } from '@/components/editor/DocumentSessionProvider';
import EditorHeader from '@/components/editor/EditorHeader';
import EditorDocumentPane from '@/components/editor/EditorDocumentPane';
import EditorSidePanel from '@/components/editor/EditorSidePanel';
import VisualEditorShell from '@/components/editor/VisualEditorShell';
import type { Section } from '@/lib/section-anchors';

export default function VisualEditorPage() {
  const params = useParams();
  const postId = params.id as string;
  const postDoc = usePostDocument(postId);
  const [sections, setSections] = useState<Section[]>([]);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  const handleSave = useCallback(async () => {
    await postDoc.save();
  }, [postDoc]);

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
        onSave={handleSave}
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
  onSave,
  mobilePanelOpen,
  onMobilePanelOpen,
  onMobilePanelClose,
}: {
  postId: string;
  postDoc: ReturnType<typeof usePostDocument>;
  sections: Section[];
  setSections: (sections: Section[]) => void;
  onSave: () => void;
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

  const sidePanel = (
    <EditorSidePanel
      sections={sections}
      blocks={state.model.blocks}
      selectedId={state.selectedId}
      onSelectBlock={handleSelectBlock}
      open
      onClose={onMobilePanelClose}
    />
  );

  return (
    <VisualEditorShell
      header={null}
      renderHeader={() => (
        <EditorHeader
          postId={postId}
          title={postDoc.title}
          slug={postDoc.slug}
          published={postDoc.published}
          onPublishedChange={postDoc.setPublished}
          isDirty={postDoc.isDirty}
          saving={postDoc.saving}
          saveMessage={postDoc.saveMessage}
          error={postDoc.error}
          onSave={onSave}
          onTogglePanel={onMobilePanelOpen}
          panelOpen={mobilePanelOpen}
        />
      )}
      documentPane={
        <EditorDocumentPane
          content={postDoc.content}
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
  );
}