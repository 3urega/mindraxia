'use client';

import Link from 'next/link';

interface EditorHeaderProps {
  postId: string;
  title: string;
  slug: string;
  published: boolean;
  onPublishedChange: (value: boolean) => void;
  isDirty: boolean;
  saving: boolean;
  saveMessage: string;
  error: string;
  onSave: () => void;
  onTogglePanel?: () => void;
  panelOpen?: boolean;
}

export default function EditorHeader({
  postId,
  title,
  slug,
  published,
  onPublishedChange,
  isDirty,
  saving,
  saveMessage,
  error,
  onSave,
  onTogglePanel,
  panelOpen,
}: EditorHeaderProps) {
  let statusLabel = 'Guardado';
  if (saving) statusLabel = 'Guardando…';
  else if (isDirty) statusLabel = 'Sin guardar';
  else if (saveMessage) statusLabel = saveMessage;

  return (
    <header
      className="flex flex-wrap items-center gap-3 border-b px-4 py-3 sm:px-6"
      style={{
        borderColor: 'var(--border-glow)',
        backgroundColor: 'rgba(26, 26, 46, 0.92)',
      }}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-xs uppercase tracking-wide text-text-muted">Editor visual</span>
        <h1 className="truncate text-lg font-semibold text-text-primary sm:text-xl">{title}</h1>
        <span className="truncate font-mono text-xs text-text-muted">/{slug}</span>
      </div>

      <motionStatus dirty={isDirty} label={statusLabel} />

      <label className="flex items-center gap-2 text-sm text-text-secondary">
        <input
          type="checkbox"
          checked={published}
          onChange={(e) => onPublishedChange(e.target.checked)}
          className="rounded border-star-cyan/50 text-star-cyan focus:ring-star-cyan/30"
        />
        Publicado
      </label>

      <div className="flex flex-wrap items-center gap-2">
        {onTogglePanel && (
          <button
            type="button"
            onClick={onTogglePanel}
            className="rounded-lg border px-3 py-2 text-sm text-text-secondary transition-colors hover:text-star-cyan lg:hidden"
            style={{ borderColor: 'var(--border-glow)' }}
          >
            {panelOpen ? 'Cerrar panel' : 'Panel'}
          </button>
        )}
        <Link
          href={`/admin/posts/${postId}`}
          className="rounded-lg border px-3 py-2 text-sm text-text-secondary transition-colors hover:border-star-cyan hover:text-star-cyan"
          style={{ borderColor: 'var(--border-glow)' }}
        >
          Edición avanzada
        </Link>
        <Link
          href={`/blog/${slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden rounded-lg border px-3 py-2 text-sm text-text-secondary transition-colors hover:text-star-cyan sm:inline-block"
          style={{ borderColor: 'var(--border-glow)' }}
        >
          Vista pública
        </Link>
        <button
          type="button"
          onClick={onSave}
          disabled={saving || !isDirty}
          className="rounded-lg border border-star-cyan bg-star-cyan/10 px-4 py-2 text-sm font-medium text-star-cyan transition-colors hover:bg-star-cyan/20 disabled:opacity-50"
        >
          Guardar
        </button>
      </div>

      {error && (
        <p className="w-full text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
    </header>
  );
}

function motionStatus({ dirty, label }: { dirty: boolean; label: string }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium ${
        dirty ? 'bg-amber-500/15 text-amber-300' : 'bg-star-cyan/10 text-star-cyan'
      }`}
    >
      {label}
    </span>
  );
}