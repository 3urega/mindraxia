'use client';

import { useRef, useState } from 'react';
import ProseFormatToolbar from './ProseFormatToolbar';
import katex from 'katex';
import Image from 'next/image';
import ImageUploader from '@/components/ImageUploader';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import type { PreviewStatus } from '@/lib/document-session';
import type { EditableBlockFields, ReferenceType } from '@/lib/editor-block-compose';
import { anchorIdChanged } from '@/lib/editor-block-compose';
import { parseReferenceBlock } from '@/lib/editor-reference-compose';
import type { DocumentBlockType } from '@/lib/document-blocks';
import { preprocessSections } from '@/lib/section-anchors';
import ReferenceSelectorModal from '@/components/ReferenceSelectorModal';
import EquationReference from '@/components/EquationReference';
import ImageReference from '@/components/ImageReference';
import DefinitionReference from '@/components/DefinitionReference';
import TheoremReference from '@/components/TheoremReference';
import ProofReference from '@/components/ProofReference';
import PlotlyDiagram from '@/components/PlotlyDiagram';
import {
  buildPlotlyFenceLanguage,
  parsePlotlyFenceLanguage,
  resolveGeogebraMaterialId,
} from '@/lib/editor-chart-compose';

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
  previewInEditorMode = true,
}: {
  draft: string;
  status: PreviewStatus;
  panel?: boolean;
  /** En el overlay conviene false para no anidar hosts editables. */
  previewInEditorMode?: boolean;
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
          <MarkdownRenderer content={draft} editorMode={previewInEditorMode} />
        </div>
      </div>
    </div>
  );
}

function ImagePreviewPanel({
  url,
  alt,
  status,
}: {
  url: string;
  alt: string;
  status: PreviewStatus;
}) {
  const shellClass =
    'flex min-h-[200px] flex-1 flex-col overflow-hidden rounded-lg border p-4 lg:min-h-0';
  if (status === 'incomplete') {
    return (
      <div className={shellClass} style={previewPanelStyle}>
        <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        <p className="text-sm text-amber-300">Completa la URL y el identificador de ancla.</p>
      </div>
    );
  }
  if (!url.trim()) {
    return (
      <div className={shellClass} style={previewPanelStyle}>
        <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        <p className="text-sm text-text-muted">Indica una URL o sube una imagen.</p>
      </div>
    );
  }
  const isSvg = url.toLowerCase().endsWith('.svg') || url.includes('image/svg+xml');
  return (
    <div className={shellClass} style={previewPanelStyle}>
      <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto">
        {isSvg ? (
          <img src={url} alt={alt} className="max-h-full max-w-full rounded-lg object-contain" />
        ) : (
          <Image
            src={url}
            alt={alt}
            width={640}
            height={480}
            className="max-h-full max-w-full rounded-lg object-contain"
            unoptimized
          />
        )}
      </div>
    </div>
  );
}

type EditFieldsPatch = Partial<
  Pick<
    EditableBlockFields,
    | 'anchorIdRaw'
    | 'description'
    | 'body'
    | 'altText'
    | 'refType'
    | 'postSlug'
    | 'embed'
    | 'headingLevel'
    | 'sectionLevel'
    | 'chartLanguage'
    | 'geogebraMaterialId'
  >
>;

const REFERENCE_TYPE_LABELS: Record<ReferenceType, string> = {
  eq: 'Ecuación',
  img: 'Imagen',
  def: 'Definición',
  thm: 'Teorema',
  prf: 'Demostración',
};

const REF_TYPE_TO_SELECTOR_TAB = {
  eq: 'equations',
  img: 'images',
  def: 'definitions',
  thm: 'theorems',
} as const;

function ReferencePreviewPanel({
  draft,
  currentPostSlug,
  previewStatus,
}: {
  draft: string;
  currentPostSlug?: string;
  previewStatus: PreviewStatus;
}) {
  const shellClass =
    'flex min-h-[200px] flex-1 flex-col overflow-hidden rounded-lg border p-4 lg:min-h-0';
  const parsed = parseReferenceBlock(draft);

  if (previewStatus === 'incomplete' || !parsed) {
    return (
      <div className={shellClass} style={previewPanelStyle}>
        <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        <p className="text-sm text-amber-300">Completa destino y texto del enlace.</p>
      </div>
    );
  }

  const refProps = {
    anchorId: parsed.targetAnchorId,
    postSlug: parsed.postSlug,
    linkText: parsed.linkText,
    currentSlug: currentPostSlug,
    embed: parsed.embed,
  };

  return (
    <div className={shellClass} style={previewPanelStyle}>
      <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
      <div className="min-h-0 flex-1 overflow-y-auto text-text-primary">
        {parsed.refType === 'eq' && <EquationReference {...refProps} />}
        {parsed.refType === 'img' && <ImageReference {...refProps} />}
        {parsed.refType === 'def' && <DefinitionReference {...refProps} />}
        {parsed.refType === 'thm' && <TheoremReference {...refProps} />}
        {parsed.refType === 'prf' && <ProofReference {...refProps} />}
      </div>
    </div>
  );
}

function ReferenceSideBySideEditor({
  editFields,
  draft,
  onEditFieldsChange,
  previewStatus,
  currentPostSlug,
  postId,
  onRequestPicker,
}: {
  editFields: EditableBlockFields;
  draft: string;
  onEditFieldsChange: (partial: EditFieldsPatch) => void;
  previewStatus: PreviewStatus;
  currentPostSlug?: string;
  postId?: string;
  onRequestPicker: () => void;
}) {
  const refType = editFields.refType!;
  const canPick = refType === 'eq' || refType === 'img' || refType === 'def' || refType === 'thm';

  return (
    <div className="grid min-h-[min(42vh,340px)] gap-4 lg:grid-cols-2 lg:items-stretch">
      <div className="flex min-h-0 flex-col gap-3">
        <p className="text-sm">
          <span className="text-xs uppercase tracking-wide text-text-muted">Tipo: </span>
          <span className="rounded border border-star-cyan/40 bg-star-cyan/10 px-2 py-0.5 text-star-cyan">
            {REFERENCE_TYPE_LABELS[refType]}
          </span>
        </p>
        <label className="block text-sm">
          <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">
            Post destino (slug)
          </span>
          <input
            type="text"
            value={editFields.postSlug ?? ''}
            onChange={(e) => onEditFieldsChange({ postSlug: e.target.value })}
            placeholder={currentPostSlug ? `vacío = ${currentPostSlug}` : 'vacío = este post'}
            className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
            style={{ borderColor: 'var(--border-glow)' }}
            spellCheck={false}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">Id de ancla</span>
          <input
            type="text"
            value={editFields.anchorIdRaw}
            onChange={(e) => onEditFieldsChange({ anchorIdRaw: e.target.value })}
            className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
            style={{ borderColor: 'var(--border-glow)' }}
            spellCheck={false}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">Texto del enlace</span>
          <input
            type="text"
            value={editFields.body}
            onChange={(e) => onEditFieldsChange({ body: e.target.value })}
            className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
            style={{ borderColor: 'var(--border-glow)' }}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-text-secondary">
          <input
            type="checkbox"
            checked={Boolean(editFields.embed)}
            onChange={(e) => onEditFieldsChange({ embed: e.target.checked })}
            className="rounded border"
            style={{ borderColor: 'var(--border-glow)' }}
          />
          Incrustar contenido del destino
        </label>
        {editFields.embed && !editFields.postSlug?.trim() && refType !== 'eq' && (
          <p className="text-xs text-amber-300">
            Para incrustar desde otro post, indica el slug del post destino.
          </p>
        )}
        {canPick && postId && (
          <button
            type="button"
            onClick={onRequestPicker}
            className="w-fit rounded-lg border border-star-cyan bg-star-cyan/10 px-3 py-2 text-sm text-star-cyan hover:bg-star-cyan/20"
          >
            Buscar destino…
          </button>
        )}
        {refType === 'prf' && (
          <p className="text-xs text-text-muted">
            Las demostraciones se configuran manualmente (slug + id). El buscador no incluye este tipo
            aún.
          </p>
        )}
      </div>
      <ReferencePreviewPanel draft={draft} currentPostSlug={currentPostSlug} previewStatus={previewStatus} />
    </div>
  );
}

function ImageSideBySideEditor({
  editFields,
  onEditFieldsChange,
  previewStatus,
  postId,
  onRequestUpload,
}: {
  editFields: EditableBlockFields;
  onEditFieldsChange: (partial: EditFieldsPatch) => void;
  previewStatus: PreviewStatus;
  postId?: string;
  onRequestUpload: () => void;
}) {
  return (
    <div className="grid min-h-[min(42vh,340px)] gap-4 lg:grid-cols-2 lg:items-stretch">
      <div className="flex min-h-0 flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">Ancla</span>
            <input
              type="text"
              value={editFields.anchorIdRaw}
              onChange={(e) => onEditFieldsChange({ anchorIdRaw: e.target.value })}
              className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
              style={{ borderColor: 'var(--border-glow)' }}
              spellCheck={false}
            />
            <span className="mt-1 block text-xs text-text-muted">
              Solo minúsculas, números y guiones en el markdown generado.
            </span>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">Título</span>
            <input
              type="text"
              value={editFields.description}
              onChange={(e) => onEditFieldsChange({ description: e.target.value })}
              className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
              style={{ borderColor: 'var(--border-glow)' }}
            />
          </label>
        </div>
        <label className="block text-sm">
          <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">Texto alternativo</span>
          <input
            type="text"
            value={editFields.altText}
            onChange={(e) => onEditFieldsChange({ altText: e.target.value })}
            className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
            style={{ borderColor: 'var(--border-glow)' }}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">URL</span>
          <input
            type="text"
            value={editFields.body}
            onChange={(e) => onEditFieldsChange({ body: e.target.value })}
            className="w-full rounded-lg border bg-space-primary px-3 py-2 font-mono text-sm text-text-primary focus:border-star-cyan focus:outline-none"
            style={{ borderColor: 'var(--border-glow)' }}
            spellCheck={false}
          />
        </label>
        {postId && (
          <button
            type="button"
            onClick={onRequestUpload}
            className="w-fit rounded-lg border border-star-cyan bg-star-cyan/10 px-3 py-2 text-sm text-star-cyan hover:bg-star-cyan/20"
          >
            Subir o reemplazar archivo
          </button>
        )}
      </div>
      <ImagePreviewPanel url={editFields.body} alt={editFields.altText} status={previewStatus} />
    </div>
  );
}

function MarkdownSideBySideEditor({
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
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="grid min-h-[min(42vh,340px)] gap-4 lg:grid-cols-2 lg:items-stretch">
      <div className="flex min-h-0 flex-col gap-1">
        <label className="block text-xs uppercase tracking-wide text-text-muted">{label}</label>
        <ProseFormatToolbar value={value} onChange={onChange} textareaRef={textareaRef} />
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-[200px] w-full flex-1 resize-y rounded-lg border bg-space-primary px-3 py-2 font-mono text-sm text-text-primary focus:border-star-cyan focus:outline-none lg:min-h-0 lg:resize-none"
          style={{ borderColor: 'var(--border-glow)' }}
          spellCheck={false}
        />
      </div>
      <ContainerBlockPreview
        draft={draft}
        status={previewStatus}
        panel
        previewInEditorMode={false}
      />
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
    <MarkdownSideBySideEditor
      label={label}
      value={value}
      onChange={onChange}
      draft={draft}
      previewStatus={previewStatus}
    />
  );
}

function HeadingSideBySideEditor({
  editFields,
  draft,
  previewStatus,
  onEditFieldsChange,
}: {
  editFields: EditableBlockFields;
  draft: string;
  previewStatus: PreviewStatus;
  onEditFieldsChange: ContextualEditOverlayProps['onEditFieldsChange'];
}) {
  const titleRef = useRef<HTMLInputElement>(null);
  return (
    <div className="grid min-h-[min(42vh,340px)] gap-4 lg:grid-cols-2 lg:items-stretch">
      <div className="flex min-h-0 flex-col gap-3">
        <ProseFormatToolbar
          value={editFields.body}
          onChange={(body) => onEditFieldsChange({ body })}
          textareaRef={titleRef}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">Nivel</span>
            <select
              value={editFields.headingLevel ?? 1}
              onChange={(e) => onEditFieldsChange({ headingLevel: Number(e.target.value) })}
              className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
              style={{ borderColor: 'var(--border-glow)' }}
            >
              {[1, 2, 3, 4, 5, 6].map((level) => (
                <option key={level} value={level}>
                  H{level} ({'#'.repeat(level)})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm sm:col-span-1">
            <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">Título</span>
            <input
              ref={titleRef}
              type="text"
              value={editFields.body}
              onChange={(e) => onEditFieldsChange({ body: e.target.value })}
              className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
              style={{ borderColor: 'var(--border-glow)' }}
            />
          </label>
        </div>
        <p className="text-xs text-text-muted font-mono break-all">{draft}</p>
      </div>
      <ContainerBlockPreview
        draft={draft}
        status={previewStatus}
        panel
        previewInEditorMode={false}
      />
    </div>
  );
}

function SectionMarkerSideBySideEditor({
  editFields,
  draft,
  previewStatus,
  onEditFieldsChange,
}: {
  editFields: EditableBlockFields;
  draft: string;
  previewStatus: PreviewStatus;
  onEditFieldsChange: ContextualEditOverlayProps['onEditFieldsChange'];
}) {
  return (
    <>
      <p className="text-sm text-text-muted">
        El índice usa este marcador; el encabezado visible en el documento puede venir del
        preprocesado. Si también tienes una línea{' '}
        <code className="text-star-cyan">##</code> aparte, mantén el texto alineado manualmente.
      </p>
      <div className="grid min-h-[min(42vh,340px)] gap-4 lg:grid-cols-2 lg:items-stretch">
        <div className="flex min-h-0 flex-col gap-3">
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">Tipo</span>
            <select
              value={editFields.sectionLevel ?? 'section'}
              onChange={(e) =>
                onEditFieldsChange({
                  sectionLevel: e.target.value as 'section' | 'subsection',
                })
              }
              className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
              style={{ borderColor: 'var(--border-glow)' }}
            >
              <option value="section">Sección</option>
              <option value="subsection">Subsección</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">Nombre</span>
            <input
              type="text"
              value={editFields.body}
              onChange={(e) => onEditFieldsChange({ body: e.target.value })}
              className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
              style={{ borderColor: 'var(--border-glow)' }}
            />
          </label>
          <p className="text-xs text-text-muted font-mono break-all">{draft}</p>
        </div>
        <SectionMarkerPreview draft={draft} status={previewStatus} />
      </div>
    </>
  );
}

function ChartSideBySideEditor({
  editFields,
  previewStatus,
  onEditFieldsChange,
}: {
  editFields: EditableBlockFields;
  previewStatus: PreviewStatus;
  onEditFieldsChange: (partial: EditFieldsPatch) => void;
}) {
  const shellClass =
    'flex min-h-[200px] flex-1 flex-col overflow-hidden rounded-lg border p-4 lg:min-h-0';
  const plotlyMeta = parsePlotlyFenceLanguage(editFields.chartLanguage ?? 'plotly2d');
  const dimension = plotlyMeta.dimension;
  const anchorPreviewId = editFields.anchorIdRaw.trim() || undefined;

  const setDimension = (next: '2d' | '3d') => {
    const anchor = editFields.anchorIdRaw.trim() || undefined;
    onEditFieldsChange({
      chartLanguage: buildPlotlyFenceLanguage(next, anchor),
    });
  };

  const setAnchorId = (anchorIdRaw: string) => {
    onEditFieldsChange({
      anchorIdRaw,
      chartLanguage: buildPlotlyFenceLanguage(dimension, anchorIdRaw.trim() || undefined),
    });
  };

  return (
    <div className="grid min-h-[min(42vh,340px)] gap-4 lg:grid-cols-2 lg:items-stretch">
      <div className="flex min-h-0 flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">
              Dimensión
            </span>
            <select
              value={dimension}
              onChange={(e) => setDimension(e.target.value as '2d' | '3d')}
              className="w-full rounded-lg border bg-space-primary px-3 py-2 text-sm text-text-primary focus:border-star-cyan focus:outline-none"
              style={{ borderColor: 'var(--border-glow)' }}
            >
              <option value="2d">2D</option>
              <option value="3d">3D</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">
              ID de ancla
            </span>
            <input
              type="text"
              value={editFields.anchorIdRaw}
              onChange={(e) => setAnchorId(e.target.value)}
              placeholder="grafico-ejemplo"
              className="w-full rounded-lg border bg-space-primary px-3 py-2 font-mono text-sm text-text-primary focus:border-star-cyan focus:outline-none"
              style={{ borderColor: 'var(--border-glow)' }}
            />
          </label>
        </div>
        <p className="text-xs text-text-muted">
          Fence:{' '}
          <code className="font-mono text-star-cyan">
            {buildPlotlyFenceLanguage(dimension, editFields.anchorIdRaw.trim() || undefined)}
          </code>
        </p>
        <label className="flex min-h-0 flex-1 flex-col gap-1 text-sm">
          <span className="text-xs uppercase tracking-wide text-text-muted">JSON Plotly</span>
          <textarea
            value={editFields.body}
            onChange={(e) => onEditFieldsChange({ body: e.target.value })}
            className="min-h-[200px] w-full flex-1 resize-y rounded-lg border bg-space-primary px-3 py-2 font-mono text-sm text-text-primary focus:border-star-cyan focus:outline-none lg:min-h-0 lg:resize-none"
            style={{ borderColor: 'var(--border-glow)' }}
            spellCheck={false}
          />
        </label>
      </div>
      <div className={shellClass} style={previewPanelStyle}>
        <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        {previewStatus === 'incomplete' ? (
          <p className="text-sm text-amber-300">JSON Plotly inválido o incompleto.</p>
        ) : (
          <div className="min-h-0 flex-1 overflow-auto">
            <PlotlyDiagram config={editFields.body.trim()} anchorId={anchorPreviewId} />
          </div>
        )}
      </div>
    </div>
  );
}

function GeogebraSideBySideEditor({
  editFields,
  previewStatus,
  onEditFieldsChange,
}: {
  editFields: EditableBlockFields;
  previewStatus: PreviewStatus;
  onEditFieldsChange: (partial: EditFieldsPatch) => void;
}) {
  const shellClass =
    'flex min-h-[200px] flex-1 flex-col overflow-hidden rounded-lg border p-4 lg:min-h-0';
  const lang = editFields.chartLanguage ?? 'geogebra';
  const materialId =
    editFields.geogebraMaterialId ??
    resolveGeogebraMaterialId(lang, editFields.body) ??
    '';
  const embedUrl = materialId
    ? `https://www.geogebra.org/material/iframe/id/${materialId}/width/640/height/480/border/888888/rc/false/ai/false`
    : '';
  return (
    <div className="grid min-h-[min(42vh,340px)] gap-4 lg:grid-cols-2 lg:items-stretch">
      <div className="flex flex-col gap-3">
        <label className="block text-sm">
          <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">
            Id material GeoGebra
          </span>
          <input
            type="text"
            value={materialId}
            onChange={(e) => {
              const next = e.target.value.trim();
              onEditFieldsChange({
                geogebraMaterialId: next,
                chartLanguage: next ? `geogebra:${next}` : 'geogebra',
                body: lang.startsWith('geogebra:') ? editFields.body : next,
              });
            }}
            className="w-full rounded-lg border bg-space-primary px-3 py-2 font-mono text-sm text-text-primary focus:border-star-cyan focus:outline-none"
            style={{ borderColor: 'var(--border-glow)' }}
            spellCheck={false}
          />
        </label>
        {!lang.startsWith('geogebra:') && (
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wide text-text-muted">
              Cuerpo del fence (alternativa)
            </span>
            <textarea
              value={editFields.body}
              onChange={(e) => onEditFieldsChange({ body: e.target.value })}
              className="min-h-[100px] w-full resize-y rounded-lg border bg-space-primary px-3 py-2 font-mono text-sm text-text-primary focus:border-star-cyan focus:outline-none"
              style={{ borderColor: 'var(--border-glow)' }}
              spellCheck={false}
            />
          </label>
        )}
      </div>
      <div className={shellClass} style={previewPanelStyle}>
        <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        {previewStatus === 'incomplete' || !embedUrl ? (
          <p className="text-sm text-amber-300">Indica un id de material válido.</p>
        ) : (
          <iframe
            src={embedUrl}
            width={640}
            height={480}
            className="max-w-full border-0"
            title="GeoGebra"
            allowFullScreen
          />
        )}
      </div>
    </div>
  );
}

function SectionMarkerPreview({
  draft,
  status,
}: {
  draft: string;
  status: PreviewStatus;
}) {
  const shellClass =
    'flex min-h-[200px] flex-1 flex-col overflow-hidden rounded-lg border p-4 lg:min-h-0';
  if (status === 'incomplete') {
    return (
      <div className={shellClass} style={previewPanelStyle}>
        <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
        <p className="text-sm text-amber-300">Completa tipo y nombre del marcador.</p>
      </div>
    );
  }
  const rendered = preprocessSections(draft);
  return (
    <div className={shellClass} style={previewPanelStyle}>
      <p className="mb-2 shrink-0 text-xs uppercase tracking-wide text-text-muted">Vista previa</p>
      <p className="mb-2 text-xs text-text-muted">
        Así se verá el encabezado en el documento (preprocesado desde el marcador).
      </p>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="prose prose-invert max-w-none text-text-primary">
          <MarkdownRenderer content={rendered} editorMode={false} />
        </div>
      </div>
    </div>
  );
}

const BLOCK_LABELS: Partial<Record<DocumentBlockType, string>> = {
  paragraph: 'Párrafo',
  equation: 'Ecuación',
  definition: 'Definición',
  theorem: 'Teorema',
  proof: 'Demostración',
  expandable: 'Desplegable',
  image: 'Imagen',
  reference: 'Referencia',
  section: 'Sección',
  heading: 'Título',
  chart: 'Gráfico Plotly',
  geogebra: 'GeoGebra',
};

interface ContextualEditOverlayProps {
  blockType: DocumentBlockType;
  draft: string;
  editFields?: EditableBlockFields;
  previewStatus: PreviewStatus;
  postId?: string;
  currentPostSlug?: string;
  onDraftChange: (value: string) => void;
  onEditFieldsChange: (partial: EditFieldsPatch) => void;
  onApply: () => void;
  onCancel: () => void;
}

export default function ContextualEditOverlay({
  blockType,
  draft,
  editFields,
  previewStatus,
  postId,
  currentPostSlug,
  onDraftChange,
  onEditFieldsChange,
  onApply,
  onCancel,
}: ContextualEditOverlayProps) {
  const [showImageUploader, setShowImageUploader] = useState(false);
  const [showReferenceSelector, setShowReferenceSelector] = useState(false);
  const label = BLOCK_LABELS[blockType] ?? blockType;
  const fieldMode = Boolean(editFields);
  const showAnchorFields =
    fieldMode &&
    editFields!.kind !== 'equationPlain' &&
    editFields!.kind !== 'expandable' &&
    editFields!.kind !== 'image' &&
    editFields!.kind !== 'reference' &&
    editFields!.kind !== 'heading' &&
    editFields!.kind !== 'sectionMarker' &&
    editFields!.kind !== 'chart' &&
    editFields!.kind !== 'geogebra';
  const showExpandableTitleField = fieldMode && editFields!.kind === 'expandable';
  const isImageField = fieldMode && editFields!.kind === 'image';
  const isReferenceField = fieldMode && editFields!.kind === 'reference';
  const isHeadingField = fieldMode && editFields!.kind === 'heading';
  const isSectionMarkerField = fieldMode && editFields!.kind === 'sectionMarker';
  const isChartField = fieldMode && editFields!.kind === 'chart';
  const isGeogebraField = fieldMode && editFields!.kind === 'geogebra';
  const isParagraphField = !fieldMode && blockType === 'paragraph';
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
    (editFields.kind === 'definition' ||
      editFields.kind === 'theorem' ||
      editFields.kind === 'proof' ||
      editFields.kind === 'expandable');
  const useWideLayout =
    isEquation ||
    showContainerPreview ||
    isImageField ||
    isReferenceField ||
    isHeadingField ||
    isSectionMarkerField ||
    isChartField ||
    isGeogebraField ||
    isParagraphField;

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
              {showExpandableTitleField && (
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
              )}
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
                            : editFields!.kind === 'image'
                              ? 'img'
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
              {isReferenceField ? (
                <ReferenceSideBySideEditor
                  editFields={editFields!}
                  draft={draft}
                  onEditFieldsChange={onEditFieldsChange}
                  previewStatus={previewStatus}
                  currentPostSlug={currentPostSlug}
                  postId={postId}
                  onRequestPicker={() => setShowReferenceSelector(true)}
                />
              ) : isImageField ? (
                <>
                  {anchorIdChanged(editFields!) && (
                    <p className="text-sm text-amber-300">
                      Has cambiado el identificador de ancla. Las referencias{' '}
                      <code className="text-star-cyan">{`{{img:…}}`}</code> que apuntaban al id
                      anterior pueden dejar de resolver.
                    </p>
                  )}
                  <ImageSideBySideEditor
                    editFields={editFields!}
                    onEditFieldsChange={onEditFieldsChange}
                    previewStatus={previewStatus}
                    postId={postId}
                    onRequestUpload={() => setShowImageUploader(true)}
                  />
                </>
              ) : isHeadingField ? (
                <HeadingSideBySideEditor
                  editFields={editFields!}
                  draft={draft}
                  previewStatus={previewStatus}
                  onEditFieldsChange={onEditFieldsChange}
                />
              ) : isSectionMarkerField ? (
                <SectionMarkerSideBySideEditor
                  editFields={editFields!}
                  draft={draft}
                  previewStatus={previewStatus}
                  onEditFieldsChange={onEditFieldsChange}
                />
              ) : isChartField ? (
                <ChartSideBySideEditor
                  editFields={editFields!}
                  previewStatus={previewStatus}
                  onEditFieldsChange={onEditFieldsChange}
                />
              ) : isGeogebraField ? (
                <GeogebraSideBySideEditor
                  editFields={editFields!}
                  previewStatus={previewStatus}
                  onEditFieldsChange={onEditFieldsChange}
                />
              ) : isEquation ? (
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
          ) : isEquation ? (
            <EquationSideBySideEditor
              label="Markdown / LaTeX original"
              value={draft}
              onChange={onDraftChange}
              draft={draft}
              previewStatus={previewStatus}
            />
          ) : isParagraphField ? (
            <MarkdownSideBySideEditor
              label="Contenido"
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
      {showImageUploader && postId && (
        <ImageUploader
          postId={postId}
          onClose={() => setShowImageUploader(false)}
          onSelect={(url, alt, anchorId, description) => {
            onEditFieldsChange({
              body: url,
              altText: alt,
              ...(anchorId ? { anchorIdRaw: anchorId } : {}),
              ...(description ? { description } : {}),
            });
            setShowImageUploader(false);
          }}
        />
      )}
      {showReferenceSelector && postId && editFields?.kind === 'reference' && editFields.refType && (
        <ReferenceSelectorModal
          postId={postId}
          currentPostSlug={currentPostSlug}
          initialTab={
            editFields.refType in REF_TYPE_TO_SELECTOR_TAB
              ? REF_TYPE_TO_SELECTOR_TAB[
                  editFields.refType as keyof typeof REF_TYPE_TO_SELECTOR_TAB
                ]
              : 'equations'
          }
          onClose={() => setShowReferenceSelector(false)}
          onSelectEquation={(anchorId, slug, embed) => {
            onEditFieldsChange({
              anchorIdRaw: anchorId,
              postSlug: slug === currentPostSlug ? '' : slug,
              ...(embed !== undefined ? { embed } : {}),
            });
            setShowReferenceSelector(false);
          }}
          onSelectImage={(anchorId, slug, embed) => {
            onEditFieldsChange({
              anchorIdRaw: anchorId,
              postSlug: slug === currentPostSlug ? '' : slug,
              ...(embed !== undefined ? { embed } : {}),
            });
            setShowReferenceSelector(false);
          }}
          onSelectDefinition={(anchorId, slug, embed) => {
            onEditFieldsChange({
              anchorIdRaw: anchorId,
              postSlug: slug === currentPostSlug ? '' : slug,
              ...(embed !== undefined ? { embed } : {}),
            });
            setShowReferenceSelector(false);
          }}
          onSelectTheorem={(anchorId, slug, embed) => {
            onEditFieldsChange({
              anchorIdRaw: anchorId,
              postSlug: slug === currentPostSlug ? '' : slug,
              ...(embed !== undefined ? { embed } : {}),
            });
            setShowReferenceSelector(false);
          }}
        />
      )}
    </div>
  );
}