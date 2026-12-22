'use client';

import { useCallback, type RefObject } from 'react';
import {
  applyBulletListPrefix,
  applyFormatById,
  applyNumberedListPrefix,
  MARKDOWN_FORMAT_SPECS,
  type MarkdownFormatId,
} from '@/lib/editor-markdown-format';

interface ProseFormatToolbarProps {
  value: string;
  onChange: (value: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | HTMLInputElement | null>;
}

export default function ProseFormatToolbar({
  value,
  onChange,
  textareaRef,
}: ProseFormatToolbarProps) {
  const runFormat = useCallback(
    (formatId: MarkdownFormatId) => {
      const el = textareaRef.current;
      if (!el) return;
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      const result = applyFormatById(value, start, end, formatId);
      if (!result) return;
      onChange(result.text);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(result.selectionStart, result.selectionEnd);
      });
    },
    [value, onChange, textareaRef]
  );

  const runList = useCallback(
    (kind: 'bullet' | 'numbered') => {
      const el = textareaRef.current;
      if (!el) return;
      const cursor = el.selectionStart ?? 0;
      const result =
        kind === 'bullet'
          ? applyBulletListPrefix(value, cursor)
          : applyNumberedListPrefix(value, cursor);
      onChange(result.text);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(result.cursor, result.cursor);
      });
    },
    [value, onChange, textareaRef]
  );

  return (
    <div className="flex flex-wrap items-center gap-1">
      {MARKDOWN_FORMAT_SPECS.map((spec) => (
        <button
          key={spec.id}
          type="button"
          title={spec.label}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runFormat(spec.id)}
          className="rounded border px-2 py-0.5 text-xs text-text-secondary hover:border-star-cyan/40 hover:text-star-cyan"
          style={{ borderColor: 'var(--border-glow)' }}
        >
          {spec.label}
        </button>
      ))}
      <button
        type="button"
        title="Lista con viñetas"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => runList('bullet')}
        className="rounded border px-2 py-0.5 text-xs text-text-secondary hover:border-star-cyan/40 hover:text-star-cyan"
        style={{ borderColor: 'var(--border-glow)' }}
      >
        Lista
      </button>
    </div>
  );
}