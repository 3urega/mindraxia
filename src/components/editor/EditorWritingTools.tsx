'use client';

import {
  getGroupedInsertSnippetActions,
  type InsertSnippetAction,
} from '@/lib/editor-insert-snippets';

export interface InsertSnippetOptions {
  openEdit?: boolean;
}

interface EditorWritingToolsProps {
  selectedId: string | null;
  hasPendingEdit: boolean;
  onInsert: (snippet: string, options?: InsertSnippetOptions) => void;
  onOpenReferences?: () => void;
  onOpenImageUpload?: () => void;
}

export default function EditorWritingTools({
  selectedId,
  hasPendingEdit,
  onInsert,
  onOpenReferences,
  onOpenImageUpload,
}: EditorWritingToolsProps) {
  const canInsert = Boolean(selectedId) && !hasPendingEdit;
  const groups = getGroupedInsertSnippetActions();

  const handleAction = (action: InsertSnippetAction) => {
    if (!canInsert) return;
    if (action.kind === 'openReferences') {
      onOpenReferences?.();
      return;
    }
    if (action.kind === 'openImageUpload') {
      onOpenImageUpload?.();
      return;
    }
    if (action.snippet) {
      onInsert(action.snippet, { openEdit: action.openEditAfter });
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium text-text-secondary">Insertar contenido</p>
        <p className="mt-1 text-xs text-text-muted">
          Se añade justo después del bloque seleccionado en el documento o en Estructura.
        </p>
      </div>

      {!selectedId && (
        <p
          className="rounded-lg border border-dashed px-3 py-2 text-xs text-text-muted"
          style={{ borderColor: 'var(--border-glow)' }}
        >
          Selecciona un bloque en el documento o en Estructura para insertar.
        </p>
      )}

      {hasPendingEdit && (
        <p
          className="rounded-lg border px-3 py-2 text-xs text-amber-200/90"
          style={{ borderColor: 'rgba(251, 191, 36, 0.35)' }}
        >
          Cierra o cancela la edición contextual antes de insertar.
        </p>
      )}

      {groups.map((group) => (
        <section key={group.id}>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
            {group.label}
          </h3>
          <ul className="space-y-2">
            {group.actions.map((action) => (
              <li key={action.id}>
                <button
                  type="button"
                  disabled={!canInsert}
                  onClick={() => handleAction(action)}
                  className="w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors enabled:hover:border-star-cyan/40 enabled:hover:bg-star-cyan/5 disabled:cursor-not-allowed disabled:opacity-45"
                  style={{ borderColor: 'var(--border-glow)' }}
                >
                  <span className="font-medium text-text-primary">{action.label}</span>
                  <span className="mt-0.5 block text-xs text-text-muted">
                    {action.description}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}