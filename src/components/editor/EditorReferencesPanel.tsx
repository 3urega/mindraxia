'use client';

import { useMemo } from 'react';
import type { DocumentBlock } from '@/lib/document-blocks';
import type { ReferenceType } from '@/lib/editor-reference-compose';
import {
  CITABLE_ANCHOR_GROUP_LABELS,
  listCitableAnchors,
  listDocumentReferences,
  REFERENCE_TYPE_LABELS,
} from '@/lib/editor-local-anchors';
import { scrollToEditorBlock } from '@/lib/editor-structure-scroll';

const GROUP_ORDER: ReferenceType[] = ['eq', 'def', 'thm', 'prf', 'img'];

interface EditorReferencesPanelProps {
  blocks: DocumentBlock[];
  selectedId: string | null;
  hasPendingEdit: boolean;
  onSelectBlock: (blockId: string) => void;
  onOpenReferences: () => void;
  onCiteLocalAnchor: (refType: ReferenceType, anchorId: string) => void;
}

export default function EditorReferencesPanel({
  blocks,
  selectedId,
  hasPendingEdit,
  onSelectBlock,
  onOpenReferences,
  onCiteLocalAnchor,
}: EditorReferencesPanelProps) {
  const canInsert = Boolean(selectedId) && !hasPendingEdit;

  const documentRefs = useMemo(() => listDocumentReferences(blocks), [blocks]);
  const citableAnchors = useMemo(() => listCitableAnchors(blocks), [blocks]);

  const anchorsByType = useMemo(() => {
    const map = new Map<ReferenceType, typeof citableAnchors>();
    for (const item of citableAnchors) {
      const list = map.get(item.refType) ?? [];
      list.push(item);
      map.set(item.refType, list);
    }
    return map;
  }, [citableAnchors]);

  const scrollToReferenceBlock = (blockId: string) => {
    onSelectBlock(blockId);
    scrollToEditorBlock(blockId, blocks);
  };

  return (
    <div className="space-y-6 text-sm">
      <section>
        <p className="text-sm font-medium text-text-secondary">Referencias cruzadas</p>
        <p className="mt-1 text-xs text-text-muted">
          Insertar o citar requiere un bloque seleccionado; el contenido nuevo se añade justo después.
        </p>

        {!selectedId && (
          <p
            className="mt-3 rounded-lg border border-dashed px-3 py-2 text-xs text-text-muted"
            style={{ borderColor: 'var(--border-glow)' }}
          >
            Selecciona un bloque en el documento o en Estructura.
          </p>
        )}

        {hasPendingEdit && (
          <p
            className="mt-3 rounded-lg border px-3 py-2 text-xs text-amber-200/90"
            style={{ borderColor: 'rgba(251, 191, 36, 0.35)' }}
          >
            Cierra o cancela la edición contextual antes de insertar.
          </p>
        )}

        <button
          type="button"
          disabled={!canInsert}
          onClick={() => onOpenReferences()}
          className="mt-3 w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-45"
          style={{ borderColor: 'var(--border-glow)' }}
        >
          <span className="font-medium text-text-secondary">Insertar referencia…</span>
          <span className="mt-0.5 block text-xs text-text-muted">
            Buscar anclas en este u otros posts (modal).
          </span>
        </button>
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
          En este documento
        </h3>
        {documentRefs.length === 0 ? (
          <p className="text-xs text-text-muted">No hay referencias cruzadas en el Markdown actual.</p>
        ) : (
          <ul className="max-h-48 space-y-1 overflow-y-auto">
            {documentRefs.map((ref) => {
              const scope =
                ref.postSlug && ref.postSlug.length > 0 ? `${ref.postSlug}/` : '';
              const label = `${REFERENCE_TYPE_LABELS[ref.refType]} · ${scope}${ref.targetAnchorId}`;
              return (
                <li key={ref.blockId}>
                  <button
                    type="button"
                    onClick={() => scrollToReferenceBlock(ref.blockId)}
                    className={`block w-full rounded px-2 py-1.5 text-left text-xs ${
                      selectedId === ref.blockId
                        ? 'bg-star-cyan/15 text-star-cyan'
                        : 'text-text-secondary hover:bg-space-secondary/50'
                    }`}
                    title={ref.linkText}
                  >
                    <span className="font-medium">{label}</span>
                    <span className="mt-0.5 block truncate text-text-muted">
                      «{ref.linkText}»{ref.embed ? ' · embed' : ''}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
          Anclas citables (este post)
        </h3>
        {citableAnchors.length === 0 ? (
          <p className="text-xs text-text-muted">
            Añade anclas a ecuaciones, definiciones, teoremas, demostraciones o imágenes para citarlas aquí.
          </p>
        ) : (
          <div className="space-y-4">
            {GROUP_ORDER.map((refType) => {
              const items = anchorsByType.get(refType);
              if (!items?.length) return null;
              return (
                <div key={refType}>
                  <h4 className="mb-1 text-xs font-medium text-text-secondary">
                    {CITABLE_ANCHOR_GROUP_LABELS[refType]}
                  </h4>
                  <ul className="space-y-1">
                    {items.map((item) => (
                      <li
                        key={item.blockId}
                        className="flex items-start gap-2 rounded px-1 py-0.5 hover:bg-space-secondary/30"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectBlock(item.blockId);
                            scrollToEditorBlock(item.blockId, blocks);
                          }}
                          className="min-w-0 flex-1 text-left text-xs text-text-secondary"
                          title={item.label}
                        >
                          <span className="font-mono text-star-cyan/90">{item.anchorId}</span>
                          <span className="mt-0.5 block truncate text-text-muted">{item.label}</span>
                        </button>
                        <button
                          type="button"
                          disabled={!canInsert}
                          onClick={() => onCiteLocalAnchor(item.refType, item.anchorId)}
                          className="shrink-0 rounded px-2 py-1 text-xs text-nebula-purple hover:bg-nebula-purple/15 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          Citar
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}