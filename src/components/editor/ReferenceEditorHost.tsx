'use client';

import type { ReactNode } from 'react';

interface ReferenceEditorHostProps {
  editorBlockId?: string;
  isSelected?: boolean;
  onEditorActivateBlock?: (blockId: string) => void;
  children: ReactNode;
}

export default function ReferenceEditorHost({
  editorBlockId,
  isSelected = false,
  onEditorActivateBlock,
  children,
}: ReferenceEditorHostProps) {
  const handleEditorActivate = (event: React.MouseEvent) => {
    if (!editorBlockId || !onEditorActivateBlock) return;
    event.preventDefault();
    event.stopPropagation();
    onEditorActivateBlock(editorBlockId);
  };

  if (!editorBlockId) {
    return <>{children}</>;
  }

  return (
    <span
      {...{ 'data-mindraxia-block-id': editorBlockId }}
      onDoubleClick={handleEditorActivate}
      className={`inline ${isSelected ? 'mindraxia-block-selected rounded px-0.5' : ''}`}
    >
      {children}
    </span>
  );
}