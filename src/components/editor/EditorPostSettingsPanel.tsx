'use client';

import CategorySelector from '@/components/CategorySelector';

interface EditorPostSettingsPanelProps {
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
}

const fieldClass =
  'w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:border-star-cyan focus:outline-none';

export default function EditorPostSettingsPanel({
  title,
  slug,
  excerpt,
  tags,
  categoryIds,
  subcategoryIds,
  saving,
  onTitleChange,
  onSlugChange,
  onExcerptChange,
  onTagsChange,
  onCategoryIdsChange,
  onSubcategoryIdsChange,
}: EditorPostSettingsPanelProps) {
  return (
    <div className="space-y-4 text-sm">
      <section>
        <p className="text-sm font-medium text-text-secondary">Metadatos del post</p>
        <p className="mt-1 text-xs text-text-muted">
          Título, taxonomía y extracto. El estado «Publicado» está en la barra superior.
        </p>
      </section>

      <label className="block">
        <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-text-muted">
          Título
        </span>
        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          disabled={saving}
          className={fieldClass}
          style={{ borderColor: 'var(--border-glow)' }}
          spellCheck
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-text-muted">
          Slug
        </span>
        <input
          type="text"
          value={slug}
          onChange={(e) => onSlugChange(e.target.value)}
          disabled={saving}
          className={`${fieldClass} font-mono`}
          style={{ borderColor: 'var(--border-glow)' }}
          spellCheck={false}
        />
        <span className="mt-1 block text-xs text-text-muted">minúsculas, números y guiones</span>
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-text-muted">
          Extracto
        </span>
        <input
          type="text"
          value={excerpt}
          onChange={(e) => onExcerptChange(e.target.value)}
          disabled={saving}
          className={fieldClass}
          style={{ borderColor: 'var(--border-glow)' }}
          placeholder="Opcional"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-text-muted">
          Tags
        </span>
        <input
          type="text"
          value={tags}
          onChange={(e) => onTagsChange(e.target.value)}
          disabled={saving}
          className={fieldClass}
          style={{ borderColor: 'var(--border-glow)' }}
          placeholder="react, física, tutorial"
        />
      </label>

      <div>
        <span className="mb-2 block text-xs font-medium uppercase tracking-wide text-text-muted">
          Categorías y subcategorías
        </span>
        <div
          className="rounded-lg border p-3"
          style={{
            borderColor: 'var(--border-glow)',
            backgroundColor: 'rgba(26, 26, 46, 0.3)',
          }}
        >
          <CategorySelector
            selectedCategoryIds={categoryIds}
            selectedSubcategoryIds={subcategoryIds}
            onCategoryChange={onCategoryIdsChange}
            onSubcategoryChange={onSubcategoryIdsChange}
            allowCreate
          />
        </div>
      </div>
    </div>
  );
}