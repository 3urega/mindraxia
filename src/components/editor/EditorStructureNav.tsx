'use client';

import { useEffect, useState } from 'react';
import type { Section } from '@/lib/section-anchors';
import type { DocumentBlock } from '@/lib/document-blocks';

const BLOCK_LABELS: Partial<Record<DocumentBlock['type'], string>> = {
  paragraph: 'Párrafo',
  heading: 'Título',
  section: 'Sección',
  equation: 'Ecuación',
  definition: 'Definición',
  theorem: 'Teorema',
  proof: 'Demostración',
  image: 'Imagen',
  reference: 'Referencia',
  expandable: 'Desplegable',
  code: 'Código',
  chart: 'Gráfico Plotly',
  geogebra: 'GeoGebra',
};

interface EditorStructureNavProps {
  sections: Section[];
  blocks: DocumentBlock[];
  selectedId: string | null;
  onSelectBlock: (blockId: string) => void;
  onOpenBlockEdit?: (blockId: string) => void;
  scrollContainerId?: string;
}

export default function EditorStructureNav({
  sections,
  blocks,
  selectedId,
  onSelectBlock,
  onOpenBlockEdit,
  scrollContainerId = 'editor-document-scroll',
}: EditorStructureNavProps) {
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  useEffect(() => {
    const root = document.getElementById(scrollContainerId);
    if (!sections.length || !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      { root, rootMargin: '-20% 0px -60% 0px', threshold: [0, 0.25, 0.5, 1] }
    );

    for (const section of sections) {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [sections, scrollContainerId]);

  const groupedSections: Array<{ section: Section; subsections: Section[] }> = [];
  sections.forEach((section) => {
    if (section.level === 'section') {
      groupedSections.push({
        section,
        subsections: sections.filter(
          (s) => s.level === 'subsection' && s.parentIndex === section.index
        ),
      });
    }
  });

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const sectionBlock = blocks.find((b) => b.type === 'section' && b.anchorId === sectionId);
    if (sectionBlock) {
      onSelectBlock(sectionBlock.id);
    }
  };

  const scrollToBlock = (blockId: string) => {
    onSelectBlock(blockId);
    const block = blocks.find((candidate) => candidate.id === blockId);
    if (!block) return;
    if (block.type === 'section' && block.anchorId) {
      scrollToSection(block.anchorId);
      return;
    }
    const el = document.querySelector(`[data-mindraxia-block-id="${blockId}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const structureBlocks = blocks.filter((b) =>
    [
      'paragraph',
      'heading',
      'equation',
      'definition',
      'theorem',
      'proof',
      'section',
      'image',
      'reference',
      'expandable',
      'chart',
      'geogebra',
    ].includes(b.type)
  );

  return (
    <div className="space-y-6 text-sm">
      {groupedSections.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">Índice</h3>
          <nav className="space-y-1">
            {groupedSections.map(({ section, subsections }) => (
              <div key={section.id}>
                <button
                  type="button"
                  onClick={() => scrollToSection(section.id)}
                  className={`block w-full rounded px-2 py-1.5 text-left transition-colors ${
                    activeSectionId === section.id || selectedId === `section:${section.id}`
                      ? 'bg-star-cyan/15 text-star-cyan'
                      : 'text-text-secondary hover:bg-space-secondary/50 hover:text-text-primary'
                  }`}
                >
                  {section.title}
                </button>
                {subsections.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => scrollToSection(sub.id)}
                    className={`ml-3 block w-full rounded px-2 py-1 text-left text-xs ${
                      activeSectionId === sub.id
                        ? 'text-star-cyan'
                        : 'text-text-muted hover:text-text-secondary'
                    }`}
                  >
                    {sub.title}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </section>
      )}

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">Bloques</h3>
        <ul className="max-h-64 space-y-0.5 overflow-y-auto">
          {structureBlocks.map((block) => (
            <li key={block.id}>
              <button
                type="button"
                onClick={() => scrollToBlock(block.id)}
                onDoubleClick={() => {
                  onSelectBlock(block.id);
                  onOpenBlockEdit?.(block.id);
                }}
                className={`block w-full truncate rounded px-2 py-1 text-left font-mono text-xs ${
                  selectedId === block.id
                    ? 'bg-nebula-purple/20 text-nebula-purple'
                    : 'text-text-secondary hover:bg-space-secondary/40'
                }`}
                title={block.source.slice(0, 120)}
              >
                {BLOCK_LABELS[block.type] ?? block.type}
                {block.anchorId ? ` · ${block.anchorId}` : ''}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-text-muted">
          Clic para seleccionar; doble clic en el documento o en un bloque de esta lista para editar. Enlaces y botones del contenido siguen siendo interactivos.
        </p>
      </section>
    </div>
  );
}