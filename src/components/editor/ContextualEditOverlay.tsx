'use client';

import katex from 'katex';
import type { PreviewStatus } from '@/lib/document-session';
import type { DocumentBlockType } from '@/lib/document-blocks';

const BLOCK_LABELS: Partial<Record<DocumentBlockType, string>> = {
  paragraph: 'Párrafo',
  equation: 'Ecuación',
  definition: 'Definición',
  theorem: 'Teorema',
  proof: 'Demostración',
  section: 'Sección',
  heading: 'Título',
};

function EquationPreview({ draft, status }: { draft: string; status: PreviewStatus }) {
  if (status === 'incomplete') {
    return <p className="text-sm text-amber-300">LaTeX incompleto — puedes seguir editando o corregir antes de aplicar.</p>;
  }
  if (status === 'render-error') {
    return <p className="text-sm text-red-300">Error de renderizado KaTeX. Revisa la sintaxis.</p>;
  }
  if (status === 'idle') return null;

  let html = '';
  try {
    const inner = draft
      .replace(/^\$\$/, '')
      .replace(/\$\$$/, '')
      .replace(/^\$\$\{#eq:[^}]+\}/, '')
      .replace(/\|descripción:[^$]*\$\$?$/, '')
      .trim();
    html = katex.renderToString(inner, { displayMode: true, throwOnError: false, strict: 'ignore' });
  } catch {
    return <p className="text-sm text-red-300">No se pudo previsualizar.</p>;
  }

  return (
    <div
      className="rounded-lg border p-4"
      style={{ borderColor: 'var(--border-glow)', backgroundColor: 'rgba(26, 26, 46, 0.5)' }}
    >
      <p className="mb-2 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
      <div className="katex-display overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

interface ContextualEditOverlayProps {
  blockType: DocumentBlockType;
  draft: string;
  previewStatus: PreviewStatus;
  onDraftChange: (value: string) => void;
  onApply: () => void;
  onCancel: () => void;
}

export default function ContextualEditOverlay({
  blockType,
  draft,
  previewStatus,
  onDraftChange,
  onApply,
  onCancel,
}: ContextualEditOverlayProps) {
  const label = BLOCK_LABELS[blockType] ?? blockType;
  const isEquation = blockType === 'equation';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contextual-edit-title"
    >
      <div className="absolute inset-0 bg-black/60" onClick={onCancel} aria-hidden />
      <div
        className="relative z-10 flex max-h-[min(90vh,640px)] w-full max-w-2xl flex-col rounded-xl border shadow-xl"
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
          <label className="block text-xs uppercase tracking-wide text-text-muted">
            {isEquation ? 'Markdown / LaTeX original' : 'Contenido'}
          </label>
          <textarea
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            className="min-h-[140px] w-full resize-y rounded-lg border bg-space-primary px-3 py-2 font-mono text-sm text-text-primary focus:border-star-cyan focus:outline-none"
            style={{ borderColor: 'var(--border-glow)' }}
            spellCheck={false}
          />
          {isEquation && <EquationPreview draft={draft} status={previewStatus} />}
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
            disabled={previewStatus === 'render-error'}
            className="rounded-lg border border-star-cyan bg-star-cyan/10 px-4 py-2 text-sm font-medium text-star-cyan hover:bg-star-cyan/20 disabled:opacity-50"
          >
            Aplicar
          </button>
        </footer>
      </div>
    </div>
  );
}