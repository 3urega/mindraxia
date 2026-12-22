'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';

const MARKDOWN_SHORTCUTS = [
  { keys: 'Ctrl+B', action: 'Negrita' },
  { keys: 'Ctrl+I', action: 'Cursiva' },
  { keys: 'Ctrl+U', action: 'Subrayado' },
  { keys: 'Ctrl+Shift+S', action: 'Tachado' },
  { keys: 'Ctrl+K', action: 'Enlace' },
  { keys: 'Ctrl+Shift+7', action: 'Lista con viñetas' },
  { keys: 'Ctrl+Shift+8', action: 'Lista numerada' },
  { keys: '/', action: 'Menú de inserción de bloques' },
];

export type EditorViewMode = 'visual' | 'markdown';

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
  onSaveAndExit?: () => void;
  viewMode: EditorViewMode;
  onViewModeChange: (mode: EditorViewMode) => void;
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
  onSaveAndExit,
  viewMode,
  onViewModeChange,
  onTogglePanel,
  panelOpen,
}: EditorHeaderProps) {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  let statusLabel = 'Guardado';
  if (saving) statusLabel = 'Guardando…';
  else if (isDirty) statusLabel = 'Sin guardar';
  else if (saveMessage) statusLabel = saveMessage;

  const modeLabel =
    viewMode === 'visual' ? 'Editor visual' : 'Markdown del documento';

  const confirmLeaveIfDirty = () => {
    if (!isDirty) return true;
    return window.confirm(
      'Tienes cambios sin guardar. Si sales ahora, se perderán. ¿Continuar?'
    );
  };

  const handleLegacyClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!confirmLeaveIfDirty()) {
      e.preventDefault();
    }
  };

  const handleBackToListClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!confirmLeaveIfDirty()) {
      e.preventDefault();
    }
  };

  return (
    <header
      className="flex flex-wrap items-center gap-3 border-b px-4 py-3 sm:px-6"
      style={{
        borderColor: 'var(--border-glow)',
        backgroundColor: 'rgba(26, 26, 46, 0.92)',
      }}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-xs uppercase tracking-wide text-text-muted">{modeLabel}</span>
        <h1 className="truncate text-lg font-semibold text-text-primary sm:text-xl">{title}</h1>
        <span className="truncate font-mono text-xs text-text-muted">/{slug}</span>
      </div>

      <MotionStatus dirty={isDirty} label={statusLabel} />

      <div
        className="flex rounded-lg border p-0.5 text-sm"
        style={{ borderColor: 'var(--border-glow)' }}
        role="group"
        aria-label="Modo de edición"
      >
        <button
          type="button"
          onClick={() => onViewModeChange('visual')}
          className={`rounded-md px-3 py-1.5 transition-colors ${
            viewMode === 'visual'
              ? 'bg-star-cyan/15 text-star-cyan'
              : 'text-text-muted hover:text-text-secondary'
          }`}
        >
          Visual
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange('markdown')}
          className={`rounded-md px-3 py-1.5 transition-colors ${
            viewMode === 'markdown'
              ? 'bg-star-cyan/15 text-star-cyan'
              : 'text-text-muted hover:text-text-secondary'
          }`}
        >
          Markdown
        </button>
      </div>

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
        {viewMode === 'markdown' && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShortcutsOpen((open) => !open)}
              className="rounded-lg border px-3 py-2 text-sm text-text-secondary transition-colors hover:text-star-cyan"
              style={{ borderColor: 'var(--border-glow)' }}
            >
              Atajos
            </button>
            {shortcutsOpen && (
              <div
                className="absolute right-0 top-full z-50 mt-1 min-w-[15rem] rounded-lg border p-3 text-xs shadow-lg"
                style={{
                  borderColor: 'var(--border-glow)',
                  backgroundColor: 'rgba(18, 18, 32, 0.98)',
                }}
              >
                <p className="mb-2 font-medium text-text-secondary">Modo Markdown</p>
                <ul className="space-y-1 text-text-muted">
                  {MARKDOWN_SHORTCUTS.map((item) => (
                    <li key={item.keys} className="flex justify-between gap-3">
                      <span>{item.action}</span>
                      <kbd className="font-mono text-star-cyan">{item.keys}</kbd>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        {onTogglePanel && viewMode === 'visual' && (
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
          href="/admin/posts"
          onClick={handleBackToListClick}
          className="rounded-lg border px-3 py-2 text-sm text-text-secondary transition-colors hover:border-star-cyan hover:text-star-cyan"
          style={{ borderColor: 'var(--border-glow)' }}
        >
          Volver a posts
        </Link>
        <Link
          href={`/admin/posts/${postId}`}
          onClick={handleLegacyClick}
          className="rounded-lg border px-3 py-2 text-sm text-text-secondary transition-colors hover:border-star-cyan hover:text-star-cyan"
          style={{ borderColor: 'var(--border-glow)' }}
          title="Formulario completo con editor clásico"
        >
          Editor clásico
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
        {onSaveAndExit && (
          <button
            type="button"
            onClick={onSaveAndExit}
            disabled={saving || !isDirty}
            className="rounded-lg border px-4 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-space-secondary/50 disabled:opacity-50"
            style={{ borderColor: 'var(--border-glow)' }}
          >
            Guardar y salir
          </button>
        )}
      </div>

      {error && (
        <p className="w-full text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
    </header>
  );
}

function MotionStatus({ dirty, label }: { dirty: boolean; label: string }) {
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