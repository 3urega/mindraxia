import { EditorView } from '@codemirror/view';
import type { KeyBinding } from '@codemirror/view';
import {
  applyBulletListPrefix,
  applyFormatById,
  applyNumberedListPrefix,
  type MarkdownFormatId,
} from './editor-markdown-format';

function applyFormatCommand(view: EditorView, formatId: MarkdownFormatId): boolean {
  const { from, to } = view.state.selection.main;
  const doc = view.state.doc.toString();
  const result = applyFormatById(doc, from, to, formatId);
  if (!result) return false;
  view.dispatch({
    changes: { from: 0, to: doc.length, insert: result.text },
    selection: { anchor: result.selectionStart, head: result.selectionEnd },
  });
  return true;
}

function applyListCommand(
  view: EditorView,
  kind: 'bullet' | 'numbered'
): boolean {
  const cursor = view.state.selection.main.head;
  const doc = view.state.doc.toString();
  const result =
    kind === 'bullet'
      ? applyBulletListPrefix(doc, cursor)
      : applyNumberedListPrefix(doc, cursor);
  if (result.text === doc) return false;
  view.dispatch({
    changes: { from: 0, to: doc.length, insert: result.text },
    selection: { anchor: result.cursor },
  });
  return true;
}

export const mindraxiaFormatKeymap: KeyBinding[] = [
  { key: 'Mod-b', run: (view) => applyFormatCommand(view, 'bold') },
  { key: 'Mod-i', run: (view) => applyFormatCommand(view, 'italic') },
  { key: 'Mod-u', run: (view) => applyFormatCommand(view, 'underline') },
  { key: 'Mod-Shift-s', run: (view) => applyFormatCommand(view, 'strikethrough') },
  { key: 'Mod-k', run: (view) => applyFormatCommand(view, 'link') },
  { key: 'Mod-Shift-7', run: (view) => applyListCommand(view, 'bullet') },
  { key: 'Mod-Shift-8', run: (view) => applyListCommand(view, 'numbered') },
];