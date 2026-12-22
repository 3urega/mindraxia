'use client';

import { useEffect, useMemo, useRef } from 'react';
import { EditorState, Prec } from '@codemirror/state';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { EditorView, keymap, lineNumbers, drawSelection } from '@codemirror/view';
import { mindraxiaEditorTheme } from '@/lib/editor-cm-theme';
import { mindraxiaCmHighlights } from '@/lib/editor-cm-mindraxia-highlight';
import { mindraxiaFormatKeymap } from '@/lib/editor-cm-format';
import {
  createSlashMenuExtensions,
  setSlashSpecialHandler,
  type SlashSpecialPayload,
} from '@/lib/editor-cm-slash-menu';

const ON_CHANGE_DEBOUNCE_MS = 200;

export interface FullMarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  className?: string;
  onSlashSpecialAction?: (payload: SlashSpecialPayload) => void;
}

export default function FullMarkdownEditor({
  value,
  onChange,
  readOnly = false,
  className = '',
  onSlashSpecialAction,
}: FullMarkdownEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onSlashRef = useRef(onSlashSpecialAction);
  onSlashRef.current = onSlashSpecialAction;
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipExternalSyncRef = useRef(false);

  const slashExtensions = useMemo(() => createSlashMenuExtensions(), []);

  useEffect(() => {
    setSlashSpecialHandler((payload) => onSlashRef.current?.(payload));
    return () => setSlashSpecialHandler(undefined);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const startState = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        drawSelection(),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        Prec.high(keymap.of(mindraxiaFormatKeymap)),
        markdown(),
        ...mindraxiaCmHighlights,
        ...slashExtensions,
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
  }, [readOnly, slashExtensions]);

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