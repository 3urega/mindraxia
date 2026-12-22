'use client';

import { useState } from 'react';
import EditorStructureNav from './EditorStructureNav';
import EditorWritingTools, { type InsertSnippetOptions } from './EditorWritingTools';
import EditorReferencesPanel from './EditorReferencesPanel';
import EditorEntitiesPanel from './EditorEntitiesPanel';
import EditorPostSettingsPanel from './EditorPostSettingsPanel';
import type { ReferenceType } from '@/lib/editor-reference-compose';
import type { Section } from '@/lib/section-anchors';
import type { DocumentBlock } from '@/lib/document-blocks';

type PanelTab = 'structure' | 'tools' | 'references' | 'entities' | 'post' | 'related';

const TABS: Array<{ id: PanelTab; label: string }> = [
  { id: 'structure', label: 'Estructura' },
  { id: 'tools', label: 'Herramientas' },
  { id: 'references', label: 'Referencias' },
  { id: 'entities', label: 'Entidades' },
  { id: 'post', label: 'Post' },
  { id: 'related', label: 'Relacionados' },
];

interface EditorSidePanelProps {
  sections: Section[];
  blocks: DocumentBlock[];
  selectedId: string | null;
  hasPendingEdit?: boolean;
  onSelectBlock: (blockId: string) => void;
  onOpenBlockEdit?: (blockId: string) => void;
  onInsertSnippet?: (snippet: string, options?: InsertSnippetOptions) => void;
  onOpenReferences?: () => void;
  onOpenImageUpload?: () => void;
  onCiteLocalAnchor?: (refType: ReferenceType, anchorId: string) => void;
  postSettings?: {
    title: string;
    slug: string;
    excerpt: string;
    tags: string;
    categoryIds: string[];
    subcategoryIds: string[];
    saving: boolean;
    onTitleChange: (value: string) => void;
    onSlugChange: (value: string) => void;
    onExcerptChange: (value: string) => void;
    onTagsChange: (value: string) => void;
    onCategoryIdsChange: (ids: string[]) => void;
    onSubcategoryIdsChange: (ids: string[]) => void;
  };
  open: boolean;
  onClose?: () => void;
}

export default function EditorSidePanel({
  sections,
  blocks,
  selectedId,
  hasPendingEdit = false,
  onSelectBlock,
  onOpenBlockEdit,
  onInsertSnippet,
  onOpenReferences,
  onOpenImageUpload,
  onCiteLocalAnchor,
  postSettings,
  open,
  onClose,
}: EditorSidePanelProps) {
  const [tab, setTab] = useState<PanelTab>('structure');

  if (!open) return null;

  return (
  <aside
      className="flex h-full w-full flex-col border-l lg:w-80 xl:w-96"
      style={{
        borderColor: 'var(--border-glow)',
        backgroundColor: 'rgba(18, 18, 32, 0.98)',
      }}
    >
      <div className="flex items-center justify-between border-b px-3 py-2" style={{ borderColor: 'var(--border-glow)' }}>
        <div className="flex flex-wrap gap-1">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded px-2 py-1 text-xs transition-colors ${
                tab === item.id
                  ? 'bg-star-cyan/15 text-star-cyan'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-text-muted hover:text-text-primary lg:hidden"
            aria-label="Cerrar panel"
          >
            ✕
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'structure' && (
          <EditorStructureNav
            sections={sections}
            blocks={blocks}
            selectedId={selectedId}
            onSelectBlock={onSelectBlock}
            onOpenBlockEdit={onOpenBlockEdit}
          />
        )}
        {tab === 'tools' && (
          <EditorWritingTools
            selectedId={selectedId}
            hasPendingEdit={hasPendingEdit}
            onInsert={(snippet, options) => onInsertSnippet?.(snippet, options)}
            onOpenReferences={onOpenReferences}
            onOpenImageUpload={onOpenImageUpload}
          />
        )}
        {tab === 'references' && (
          <EditorReferencesPanel
            blocks={blocks}
            selectedId={selectedId}
            hasPendingEdit={hasPendingEdit}
            onSelectBlock={onSelectBlock}
            onOpenReferences={() => onOpenReferences?.()}
            onCiteLocalAnchor={(refType, anchorId) => onCiteLocalAnchor?.(refType, anchorId)}
          />
        )}
        {tab === 'entities' && (
          <EditorEntitiesPanel
            blocks={blocks}
            selectedId={selectedId}
            hasPendingEdit={hasPendingEdit}
            onSelectBlock={onSelectBlock}
            onOpenBlockEdit={onOpenBlockEdit}
            onCiteLocalAnchor={(refType, anchorId) => onCiteLocalAnchor?.(refType, anchorId)}
            onOpenImageUpload={onOpenImageUpload}
          />
        )}
        {tab === 'post' && postSettings && (
          <EditorPostSettingsPanel
            title={postSettings.title}
            slug={postSettings.slug}
            excerpt={postSettings.excerpt}
            tags={postSettings.tags}
            categoryIds={postSettings.categoryIds}
            subcategoryIds={postSettings.subcategoryIds}
            saving={postSettings.saving}
            onTitleChange={postSettings.onTitleChange}
            onSlugChange={postSettings.onSlugChange}
            onExcerptChange={postSettings.onExcerptChange}
            onTagsChange={postSettings.onTagsChange}
            onCategoryIdsChange={postSettings.onCategoryIdsChange}
            onSubcategoryIdsChange={postSettings.onSubcategoryIdsChange}
          />
        )}
        {tab !== 'structure' &&
          tab !== 'tools' &&
          tab !== 'references' &&
          tab !== 'entities' &&
          tab !== 'post' && <PlaceholderTab tab={tab} />}
      </div>
    </aside>
  );
}

function PlaceholderTab({ tab }: { tab: PanelTab }) {
  const titles: Record<PanelTab, string> = {
    structure: '',
    tools: 'Herramientas de escritura',
    references: 'Referencias cruzadas',
    entities: 'Entidades científicas',
    post: 'Metadatos del post',
    related: 'Elementos relacionados',
  };
  return (
    <div className="rounded-lg border border-dashed p-6 text-center text-sm text-text-muted" style={{ borderColor: 'var(--border-glow)' }}>
      <p className="font-medium text-text-secondary">{titles[tab]}</p>
      <p className="mt-2">Próximamente (B08+).</p>
    </div>
  );
}