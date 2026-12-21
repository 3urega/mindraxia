'use client';

import katex from 'katex';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import type { PreviewStatus } from '@/lib/document-session';
import type { EditableBlockFields } from '@/lib/editor-block-compose';
import { anchorIdChanged } from '@/lib/editor-block-compose';
import type { DocumentBlockType } from '@/lib/document-blocks';

function stripEquationDraftForPreview(draft: string): string {
  return draft
    .replace(/^\$\$/, '')
    .replace(/\$\$$/, '')
    .replace(/^\$\$\{#eq:[^}]+\}/, '')
    .replace(/\|descripción:[^$]*\$\$?$/, '')
    .trim();
}

function equationLatexForPreview(draft: string, editFields?: EditableBlockFields): string {
  if (editFields?.kind === 'equationAnchored') return editFields.body.trim();
  return stripEquationDraftForPreview(draft);
}

const previewPanelStyle = {
  borderColor: 'var(--border-glow)',
  backgroundColor: 'rgba(26, 26, 46, 0.5)',
} as const;

function EquationPreview({
  latex,
  status,
  panel = false,
}: {
  latex: string;
  status: PreviewStatus;
  panel?: boolean;
}) {
  const shellClass = panel
    ? 'flex min-h-[200px] flex-1 flex-col rounded-lg border p-4 lg:min-h-0'
    : 'rounded-lg border p-4';

  if (status === 'incomplete') {
    return (
      <div className={shellClass} style={previewPanelStyle}>
        {panel && (
          <p className="mb-2 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        )}
        <p className="text-sm text-amber-300">
          LaTeX incompleto — puedes seguir editando o corregir antes de aplicar.
        </p>
      </div>
    );
  }
  if (status === 'render-error') {
    return (
      <div className={shellClass} style={previewPanelStyle}>
        {panel && (
          <p className="mb-2 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        )}
        <p className="text-sm text-red-300">Error de renderizado KaTeX. Revisa la sintaxis.</p>
      </div>
    );
  }
  if (status === 'idle' || !latex) {
    if (!panel) return null;
    return (
      <div className={shellClass} style={previewPanelStyle}>
        <p className="mb-2 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        <p className="text-sm text-text-muted">Escribe LaTeX para ver la fórmula.</p>
      </div>
    );
  }

  let html = '';
  try {
    html = katex.renderToString(latex, { displayMode: true, throwOnError: false, strict: 'ignore' });
  } catch {
    return (
      <div className={shellClass} style={previewPanelStyle}>
        {panel && (
          <p className="mb-2 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        )}
        <p className="text-sm text-red-300">No se pudo previsualizar.</p>
      </div>
    );
  }

  return (
    <div className={shellClass} style={previewPanelStyle}>
      <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
      <div
        className={
          panel
            ? 'flex flex-1 items-center justify-center overflow-auto'
            : 'katex-display overflow-x-auto'
        }
      >
        <div className="katex-display overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
}

function EquationSideBySideEditor({
  label,
  value,
  onChange,
  draft,
  editFields,
  previewStatus,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  draft: string;
  editFields?: EditableBlockFields;
  previewStatus: PreviewStatus;
}) {
  return (
    <div className="grid min-h-[min(42vh,340px)] gap-4 lg:grid-cols-2 lg:items-stretch">
      <div className="flex min-h-0 flex-col gap-1">
        <label className="block text-xs uppercase tracking-wide text-text-muted">{label}</label>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-[200px] w-full flex-1 resize-y rounded-lg border bg-space-primary px-3 py-2 font-mono text-sm text-text-primary focus:border-star-cyan focus:outline-none lg:min-h-0 lg:resize-none"
          style={{ borderColor: 'var(--border-glow)' }}
          spellCheck={false}
        />
      </div>
      <EquationPreview
        latex={equationLatexForPreview(draft, editFields)}
        status={previewStatus}
        panel
      />
    </div>
  );
}

function ContainerBlockPreview({
  draft,
  status,
  panel = false,
}: {
  draft: string;
  status: PreviewStatus;
  panel?: boolean;
}) {
  const shellClass = panel
    ? 'flex min-h-[200px] flex-1 flex-col overflow-hidden rounded-lg border p-4 lg:min-h-0'
    : 'rounded-lg border p-4';

  if (status === 'incomplete') {
    return (
      <div className={shellClass} style={previewPanelStyle}>
        {panel && (
          <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        )}
        <p className="text-sm text-amber-300">
          Bloque incompleto — revisa ancla, título o contenido antes de aplicar.
        </p>
      </div>
    );
  }
  if (status === 'idle' || !draft.trim()) {
    if (!panel) return null;
    return (
      <div className={shellClass} style={previewPanelStyle}>
        <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        <p className="text-sm text-text-muted">Escribe contenido para ver el bloque.</p>
      </div>
    );
  }

  return (
    <div className={shellClass} style={previewPanelStyle}>
      <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
      <div className={panel ? 'min-h-0 flex-1 overflow-y-auto' : undefined}>
        <div className="prose prose-invert max-w-none text-text-primary">
          <MarkdownRenderer content={draft} />
        </div>
      </div>
    </div>
  );
}

function ContainerSideBySideEditor({
  label,
  value,
  onChange,
  draft,
  previewStatus,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  draft: string;
  previewStatus: PreviewStatus;
}) {
  return (
    <div className="grid min-h-[min(42vh,340px)] gap-4 lg:grid-cols-2 lg:items-stretch">
      <div className="flex min-h-0 flex-col gap-1">
        <label className="block text-xs uppercase tracking-wide text-text-muted">{label}</label>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-[200px] w-full flex-1 resize-y rounded-lg border bg-space-primary px-3 py-2 font-mono text-sm text-text-primary focus:border-star-cyan focus:outline-none lg:min-h-0 lg:resize-none"
          style={{ borderColor: 'var(--border-glow)' }}
          spellCheck={false}
        />
      </div>
      <ContainerBlockPreview draft={draft} status={previewStatus} panel />
    </div>
  );
}

const BLOCK_LABELS: Partial<Record<DocumentBlockType, string>> = {
  paragraph: 'Párrafo',
  equation: 'Ecuación',
  definition: 'Definición',
  theorem: 'Teorema',
  proof: 'Demostración',
  section: 'Sección',
  heading: 'Título',
};

interface ContextualEditOverlayProps {
  blockType: DocumentBlockType;
  draft: string;
  editFields?: EditableBlockFields;
  previewStatus: PreviewStatus;
  onDraftChange: (value: string) => void;
  onEditFieldsChange: (
    partial: Partial<Pick<EditableBlockFields, 'anchorIdRaw' | 'description' | 'body'>>
  ) => void;
  onApply: () => void;
  onCancel: () => void;
}

export default function ContextualEditOverlay({
  blockType,
  draft,
  editFields,
  previewStatus,
  onDraftChange,
  onEditFieldsChange,
  onApply,
  onCancel,
}: ContextualEditOverlayProps) {
  const label = BLOCK_LABELS[blockType] ?? blockType;
  const fieldMode = Boolean(editFields);
  const showAnchorFields = fieldMode && editFields!.kind !== 'equationPlain';
  const bodyLabel =
    editFields?.kind === 'equationAnchored'
      ? 'LaTeX'
      : editFields?.kind === 'equationPlain'
        ? 'Markdown / LaTeX ($$…$$)'
        : 'Contenido';
  const isEquation = blockType === 'equation';
  const showContainerPreview =
    fieldMode &&
    editFields != null &&
    (editFields.kind === 'definition' || editFields.kind === 'theorem' || editFields.kind === 'proof');
  const useWideLayout = isEquation || showContainerPreview;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contextual-edit-title"
    >
      <div className="absolute inset-0 bg-black/60" onClick={onCancel} aria-hidden />
      <div
        className={`relative z-10 flex w-full flex-col rounded-xl border shadow-xl ${
          useWideLayout
            ? 'max-h-[min(92vh,720px)] max-w-[min(96vw,72rem)]'
            : 'max-h-[min(90vh,640px)] max-w-2xl'
        }`}
        style={{
          borderColor: 'var(--border-glow)',
          backgroundColor: 'rgba(26, 26, 46, 0.98)',
        }}
      >
        <header className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: 'var(--border-glow)' }}>
          <h2 id="contextual-edit-title" className="text-lg font-semibold text-text-primary">
            Editar {label}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="text-sm text-text-muted hover:text-text-primary"
          >
            Cerrar
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {fieldMode ? (
            <>
              {showAnchorFields && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">Ancla</span>
                    <input
                      type="text"
                      value={editFields!.anchorIdRaw}
                      onChange={(e) => onEditFieldsChange({ anchorIdRaw: e.target.value })}
                      className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
                      style={{ borderColor: 'var(--border-glow)' }}
                      spellCheck={false}
                    />
                    <span className="mt-1 block text-xs text-text-muted">
                      Se normaliza al guardar (minúsculas, guiones).
                    </span>
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">Título</span>
                    <input
                      type="text"
                      value={editFields!.description}
                      onChange={(e) => onEditFieldsChange({ description: e.target.value })}
                      className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
                      style={{ borderColor: 'var(--border-glow)' }}
                    />
                  </label>
                </div>
              )}
              {showAnchorFields && anchorIdChanged(editFields!) && (
                <p className="text-sm text-amber-300">
                  Has cambiado el identificador de ancla. Las referencias{' '}
                  <code className="text-star-cyan">
                    {`{{${
                      editFields!.kind === 'definition'
                        ? 'def'
                        : editFields!.kind === 'theorem'
                          ? 'thm'
                          : editFields!.kind === 'proof'
                            ? 'prf'
                            : 'eq'
                    }:…}}`}
                  </code>{' '}
                  que apuntaban al id anterior pueden dejar de resolver.
                </p>
              )}
              {previewStatus === 'incomplete' && !useWideLayout && (
                <p className="text-sm text-amber-300">
                  Revisa los campos: el bloque generado no cumple el formato esperado.
                </p>
              )}
              {isEquation ? (
                <EquationSideBySideEditor
                  label={bodyLabel}
                  value={editFields!.body}
                  onChange={(body) => onEditFieldsChange({ body })}
                  draft={draft}
                  editFields={editFields}
                  previewStatus={previewStatus}
                />
              ) : showContainerPreview ? (
                <ContainerSideBySideEditor
                  label={bodyLabel}
                  value={editFields!.body}
                  onChange={(body) => onEditFieldsChange({ body })}
                  draft={draft}
                  previewStatus={previewStatus}
                />
              ) : (
                <>
                  <label className="block text-xs uppercase tracking-wide text-text-muted">{bodyLabel}</label>
                  <textarea
                    value={editFields!.body}
                    onChange={(e) => onEditFieldsChange({ body: e.target.value })}
                    className="min-h-[200px] w-full resize-y rounded-lg border bg-space-primary px-3 py-2 font-mono text-sm text-text-primary focus:border-star-cyan focus:outline-none"
                    style={{ borderColor: 'var(--border-glow)' }}
                    spellCheck={false}
                  />
                </>
              )}
            </>
          ) : (
            isEquation ? (
              <EquationSideBySideEditor
                label="Markdown / LaTeX original"
                value={draft}
                onChange={onDraftChange}
                draft={draft}
                previewStatus={previewStatus}
              />
            ) : (
              <>
                <label className="block text-xs uppercase tracking-wide text-text-muted">Contenido</label>
                <textarea
                  value={draft}
                  onChange={(e) => onDraftChange(e.target.value)}
                  className="min-h-[140px] w-full resize-y rounded-lg border bg-space-primary px-3 py-2 font-mono text-sm text-text-primary focus:border-star-cyan focus:outline-none"
                  style={{ borderColor: 'var(--border-glow)' }}
                  spellCheck={false}
                />
              </>
            )
          )}
        </div>

        <footer className="flex justify-end gap-2 border-t px-4 py-3" style={{ borderColor: 'var(--border-glow)' }}>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border px-4 py-2 text-sm text-text-secondary hover:text-text-primary"
            style={{ borderColor: 'var(--border-glow)' }}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onApply}
            disabled={isEquation && previewStatus === 'render-error'}
            className="rounded-lg border border-star-cyan bg-star-cyan/10 px-4 py-2 text-sm font-medium text-star-cyan hover:bg-star-cyan/20 disabled:opacity-50"
          >
            Aplicar
          </button>
        </footer>
      </div>
    </div>
  );
}