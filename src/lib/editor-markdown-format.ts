/**
 * Envoltura de formato Markdown (misma semántica que MarkdownEditor.applyFormat).
 */

export type MarkdownFormatId =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'code'
  | 'highlightYellow'
  | 'highlightPink'
  | 'link'
  | 'bulletList'
  | 'numberedList';

export interface MarkdownFormatSpec {
  id: MarkdownFormatId;
  label: string;
  before: string;
  after: string;
  placeholder: string;
}

export const MARKDOWN_FORMAT_SPECS: MarkdownFormatSpec[] = [
  { id: 'bold', label: 'Negrita', before: '**', after: '**', placeholder: 'texto en negrita' },
  { id: 'italic', label: 'Cursiva', before: '*', after: '*', placeholder: 'texto en cursiva' },
  { id: 'underline', label: 'Subrayado', before: '<u>', after: '</u>', placeholder: 'texto subrayado' },
  { id: 'strikethrough', label: 'Tachado', before: '~~', after: '~~', placeholder: 'texto tachado' },
  { id: 'code', label: 'Código', before: '`', after: '`', placeholder: 'código' },
  { id: 'highlightYellow', label: 'Resaltado', before: '==', after: '==', placeholder: 'texto resaltado' },
  { id: 'highlightPink', label: 'Resaltado rosa', before: '::', after: '::', placeholder: 'texto resaltado' },
  { id: 'link', label: 'Enlace', before: '[', after: '](url)', placeholder: 'texto del enlace' },
];

export function applyWrapFormat(
  source: string,
  selectionStart: number,
  selectionEnd: number,
  before: string,
  after: string,
  placeholder: string
): { text: string; selectionStart: number; selectionEnd: number } {
  const selectedText = source.substring(selectionStart, selectionEnd);

  if (selectedText) {
    const text =
      source.substring(0, selectionStart) +
      before +
      selectedText +
      after +
      source.substring(selectionEnd);
    const newEnd = selectionStart + before.length + selectedText.length + after.length;
    return { text, selectionStart: newEnd, selectionEnd: newEnd };
  }

  const text =
    source.substring(0, selectionStart) +
    before +
    placeholder +
    after +
    source.substring(selectionEnd);
  const start = selectionStart + before.length;
  const end = start + placeholder.length;
  return { text, selectionStart: start, selectionEnd: end };
}

export function applyFormatById(
  source: string,
  selectionStart: number,
  selectionEnd: number,
  formatId: MarkdownFormatId
): { text: string; selectionStart: number; selectionEnd: number } | null {
  const spec = MARKDOWN_FORMAT_SPECS.find((item) => item.id === formatId);
  if (!spec) return null;
  return applyWrapFormat(
    source,
    selectionStart,
    selectionEnd,
    spec.before,
    spec.after,
    spec.placeholder
  );
}

/** Prefijo de lista en la línea que contiene `cursorPos`. */
export function applyLineListPrefix(
  source: string,
  cursorPos: number,
  prefix: string
): { text: string; cursor: number } {
  const lineStart = source.lastIndexOf('\n', cursorPos - 1) + 1;
  const lineEndIdx = source.indexOf('\n', cursorPos);
  const lineEnd = lineEndIdx === -1 ? source.length : lineEndIdx;
  const line = source.slice(lineStart, lineEnd);

  if (line.startsWith(prefix)) {
    return { text: source, cursor: cursorPos };
  }

  const stripped = line.replace(/^\s*([-*]|\d+\.)\s+/, '');
  const newLine = prefix + stripped;
  const text = source.slice(0, lineStart) + newLine + source.slice(lineEnd);
  const cursor = lineStart + Math.min(newLine.length, cursorPos - lineStart + prefix.length);
  return { text, cursor };
}

export function applyBulletListPrefix(source: string, cursorPos: number) {
  return applyLineListPrefix(source, cursorPos, '- ');
}

export function applyNumberedListPrefix(source: string, cursorPos: number) {
  return applyLineListPrefix(source, cursorPos, '1. ');
}