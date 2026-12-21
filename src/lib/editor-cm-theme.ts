import { EditorView } from '@codemirror/view';

/** Tema alineado con el shell galáctico del editor visual. */
export const mindraxiaEditorTheme = EditorView.theme({
  '&': {
    height: '100%',
    backgroundColor: 'rgba(18, 18, 32, 0.98)',
    color: 'var(--text-secondary, #c8c8d8)',
  },
  '&.cm-focused': {
    outline: 'none',
  },
  '.cm-scroller': {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    lineHeight: '1.55',
  },
  '.cm-content': {
    caretColor: 'var(--star-cyan, #64ffda)',
    padding: '12px 0',
  },
  '.cm-gutters': {
    backgroundColor: 'rgba(26, 26, 46, 0.92)',
    color: 'var(--text-muted, #8888a0)',
    border: 'none',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'rgba(100, 255, 218, 0.06)',
  },
  '.cm-activeLine': {
    backgroundColor: 'rgba(100, 255, 218, 0.04)',
  },
  '&.cm-focused .cm-cursor': {
    borderLeftColor: 'var(--star-cyan, #64ffda)',
  },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, &.cm-focused .cm-content ::selection':
    {
      backgroundColor: 'rgba(100, 255, 218, 0.18) !important',
    },
  '.cm-mindraxia-anchor': {
    color: 'var(--star-cyan, #64ffda)',
    fontWeight: '600',
  },
  '.cm-mindraxia-inline-math': {
    color: '#f0c674',
  },
  '.cm-mindraxia-display-math': {
    color: '#f0c674',
    backgroundColor: 'rgba(240, 198, 116, 0.06)',
  },
});