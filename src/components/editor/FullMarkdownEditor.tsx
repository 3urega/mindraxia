'use client';

import { useEffect, useRef } from 'react';
import { EditorState, Prec } from '@codemirror/state';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { EditorView, keymap, lineNumbers, drawSelection } from '@codemirror/view';
import { mindraxiaEditorTheme } from '@/lib/editor-cm-theme';
import { mindraxiaCmHighlights } from '@/lib/editor-cm-mindraxia-highlight';

const ON_CHANGE_DEBOUNCE_MS = 200;

export interface FullMarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  className?: string;
}

export default function FullMarkdownEditor({
  value,
  onChange,
  readOnly = false,
  className = '',
}: FullMarkdownEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipExternalSyncRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const startState = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        drawSelection(),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        markdown(),
        ...mindraxiaCmHighlights,
        mindraxiaEditorTheme,
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) return;
          skipExternalSyncRef.current = true;
          const text = update.state.doc.toString();
          if (debounceRef.current) clearTimeout(debounceRef.current);
          debounceRef.current = setTimeout(() => {
            onChangeRef.current(text);
            skipExternalSyncRef.current = false;
          }, ON_CHANGE_DEBOUNCE_MS);
        }),
        Prec.highest(EditorState.readOnly.of(readOnly)),
      ],
    });

    const view = new EditorView({
      state: startState,
      parent: containerRef.current,
    });
    viewRef.current = view;

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- montaje único; sync externo en efecto aparte
  }, [readOnly]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || skipExternalSyncRef.current) return;
    const current = view.state.doc.toString();
    if (current === value) return;
    view.dispatch({
      changes: { from: 0, to: current.length, insert: value },
    });
  }, [value]);

  return (
    <div
      ref={containerRef}
      className={`mindraxia-cm-editor h-full min-h-0 ${className}`.trim()}
      aria-label="Editor Markdown del documento"
    />
  );
}