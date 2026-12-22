'use client';

import { useMemo } from 'react';
import type { DocumentBlock } from '@/lib/document-blocks';
import type { ReferenceType } from '@/lib/editor-reference-compose';
import {
  ENTITY_GROUP_ORDER,
  ENTITY_KIND_GROUP_LABELS,
  listDocumentScientificEntities,
  type DocumentEntityKind,
} from '@/lib/editor-document-entities';
import { scrollToEditorBlock } from '@/lib/editor-structure-scroll';

interface EditorEntitiesPanelProps {
  blocks: DocumentBlock[];
  selectedId: string | null;
  hasPendingEdit: boolean;
  onSelectBlock: (blockId: string) => void;
  onOpenBlockEdit?: (blockId: string) => void;
  onCiteLocalAnchor?: (refType: ReferenceType, anchorId: string) => void;
  onOpenImageUpload?: () => void;
}

export default function EditorEntitiesPanel({
  blocks,
  selectedId,
  hasPendingEdit,
  onSelectBlock,
  onOpenBlockEdit,
  onCiteLocalAnchor,
  onOpenImageUpload,
}: EditorEntitiesPanelProps) {
  const canInsert = Boolean(selectedId) && !hasPendingEdit;

  const entities = useMemo(() => listDocumentScientificEntities(blocks), [blocks]);

  const byKind = useMemo(() => {
    const map = new Map<DocumentEntityKind, typeof entities>();
    for (const item of entities) {
      const list = map.get(item.kind) ?? [];
      list.push(item);
      map.set(item.kind, list);
    }
    return map;
  }, [entities]);

  const navigateTo = (blockId: string) => {
    onSelectBlock(blockId);
    scrollToEditorBlock(blockId, blocks);
  };

  return (
    <div className="space-y-6 text-sm">
      <section>
        <p className="text-sm font-medium text-text-secondary">Entidades científicas</p>
        <p className="mt-1 text-xs text-text-muted">
          Anclas del post actual. Citar requiere un bloque seleccionado en el documento.
        </p>

        {!selectedId && (
          <p
            className="mt-3 rounded-lg border border-dashed px-3 py-2 text-xs text-text-muted"
            style={{ borderColor: 'var(--border-glow)' }}
          >
            Selecciona un bloque en el documento o en Estructura para insertar citas.
          </p>
        )}

        {hasPendingEdit && (
          <p
            className="mt-3 rounded-lg border px-3 py-2 text-xs text-amber-200/90"
            style={{ borderColor: 'rgba(251, 191, 36, 0.35)' }}
          >
            Cierra o cancela la edición contextual antes de citar.
          </p>
        )}

        {onOpenImageUpload && (
          <button
            type="button"
            disabled={!canInsert}
            onClick={() => onOpenImageUpload()}
            className="mt-3 w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-45"
            style={{ borderColor: 'var(--border-glow)' }}
          >
            <span className="font-medium text-text-secondary">Subir imagen…</span>
            <span className="mt-0.5 block text-xs text-text-muted">
              Sube a este post y crea el bloque con ancla opcional.
            </span>
          </button>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
          En este documento
        </h3>
        {entities.length === 0 ? (
          <p className="text-xs text-text-muted">
            No hay entidades con ancla. Añade ids a ecuaciones, bloques científicos, imágenes o gráficos Plotly/GeoGebra.
          </p>
        ) : (
          <div className="space-y-4">
            {ENTITY_GROUP_ORDER.map((kind) => {
              const items = byKind.get(kind);
              if (!items?.length) return null;
              return (
                <div key={kind}>
                  <h4 className="mb-1 text-xs font-medium text-text-secondary">
                    {ENTITY_KIND_GROUP_LABELS[kind]}
                  </h4>
                  <ul className="space-y-1">
                    {items.map((item) => (
                      <li
                        key={item.blockId}
                        className={`flex items-start gap-2 rounded px-1 py-0.5 ${
                          selectedId === item.blockId ? 'bg-star-cyan/10' : 'hover:bg-space-secondary/30'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => navigateTo(item.blockId)}
                          className="min-w-0 flex-1 text-left text-xs text-text-secondary"
                          title={item.description}
                        >
                          <span className="font-mono text-star-cyan/90">{item.anchorId}</span>
                          <span className="mt-0.5 block truncate text-text-muted">
                            {item.description}
                          </span>
                        </button>
                        {onOpenBlockEdit && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectBlock(item.blockId);
                              onOpenBlockEdit(item.blockId);
                            }}
                            className="shrink-0 rounded px-2 py-1 text-xs text-text-secondary hover:bg-space-secondary/50"
                          >
                            Editar
                          </button>
                        )}
                        {item.refType && (
                          <button
                            type="button"
                            disabled={!canInsert}
                            onClick={() => onCiteLocalAnchor?.(item.refType!, item.anchorId)}
                            className="shrink-0 rounded px-2 py-1 text-xs text-nebula-purple hover:bg-nebula-purple/15 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            Citar
                          </button>
                        )}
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