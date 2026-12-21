'use client';

import type { ReactNode } from 'react';

const BORDER_STYLE = { borderColor: 'var(--border-glow)' } as const;

interface EditorDocumentAreaProps {
  variant: 'visual' | 'markdown';
  children: ReactNode;
  onPointerUp?: (event: React.PointerEvent<HTMLDivElement>) => void;
  onDoubleClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
}

export default function EditorDocumentArea({
  variant,
  children,
  onPointerUp,
  onDoubleClick,
}: EditorDocumentAreaProps) {
  const isMarkdown = variant === 'markdown';

  return (
    <div
      id="editor-document-scroll"
      className={`flex h-full min-h-0 flex-1 flex-col p-2 sm:p-4 ${
        isMarkdown ? 'overflow-hidden' : 'overflow-y-auto'
      }`}
      onPointerUp={onPointerUp}
      onDoubleClick={onDoubleClick}
    >
      <div
        className={`w-full rounded-lg border ${
          isMarkdown
            ? 'flex h-[calc(100vh-8.5rem)] min-h-[320px] flex-1 flex-col overflow-hidden'
            : 'min-h-[calc(100vh-8.5rem)]'
        }`}
        style={BORDER_STYLE}
      >
        {children}
      </div>
    </div>
  );
}