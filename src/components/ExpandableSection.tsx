'use client';

import { useState, useEffect } from 'react';

interface ExpandableSectionProps {
  id: string;
  title: string;
  children: React.ReactNode;
  editorBlockId?: string;
  isSelected?: boolean;
  onEditorActivateBlock?: (blockId: string) => void;
}

export default function ExpandableSection({
  id,
  title,
  children,
  editorBlockId,
  isSelected = false,
  onEditorActivateBlock,
}: ExpandableSectionProps) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    // Escuchar eventos globales para expandir/colapsar todas
    const handleExpandAll = () => setExpanded(true);
    const handleCollapseAll = () => setExpanded(false);

    window.addEventListener('expand-all-sections', handleExpandAll);
    window.addEventListener('collapse-all-sections', handleCollapseAll);

    return () => {
      window.removeEventListener('expand-all-sections', handleExpandAll);
      window.removeEventListener('collapse-all-sections', handleCollapseAll);
    };
  }, []);

  const toggleExpanded = () => {
    setExpanded(!expanded);
  };

  const handleEditorActivate = (event: React.MouseEvent) => {
    if (!editorBlockId || !onEditorActivateBlock) return;
    event.preventDefault();
    event.stopPropagation();
    onEditorActivateBlock(editorBlockId);
  };

  return (
    <div
      id={id}
      {...(editorBlockId ? { 'data-mindraxia-block-id': editorBlockId } : {})}
      onDoubleClick={handleEditorActivate}
      className={`my-4 rounded-lg border ${isSelected ? 'mindraxia-block-selected' : ''}`}
      style={{
        borderColor: 'var(--border-glow)',
        backgroundColor: 'rgba(26, 26, 46, 0.3)',
      }}
    >
      {/* Título clickeable */}
      <button
        type="button"
        onClick={toggleExpanded}
        onDoubleClick={handleEditorActivate}
        className="w-full flex items-center justify-between p-4 text-left transition-colors hover:bg-surface-secondary/50"
      >
        <span className="text-lg font-semibold text-text-primary">{title}</span>
        <span className="text-text-muted text-xl transition-transform">
          {expanded ? '▼' : '▶'}
        </span>
      </button>

      {/* Contenido expandible */}
      {expanded && (
        <div
          className="px-4 pb-4 text-text-secondary animate-in fade-in slide-in-from-top duration-200"
          style={{
            wordWrap: 'break-word',
            overflowWrap: 'break-word',
            wordBreak: 'break-word',
            whiteSpace: 'normal',
            maxWidth: '100%',
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}








