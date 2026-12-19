const INTERACTIVE_ANCESTOR_SELECTOR =
  'a[href], button, input, textarea, select, label, [role="button"], .js-plotly-plot, .plotly';

export function shouldIgnoreEditorSelection(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  return Boolean(target.closest(INTERACTIVE_ANCESTOR_SELECTOR));
}

export function resolveBlockIdFromDomEvent(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  if (shouldIgnoreEditorSelection(target)) return null;
  const marked = target.closest('[data-mindraxia-block-id]');
  if (marked instanceof HTMLElement && marked.dataset.mindraxiaBlockId) {
    return marked.dataset.mindraxiaBlockId;
  }
  return null;
}

export interface EditorAnchorBlockIds {
  eq: Record<string, string>;
  def: Record<string, string>;
  thm: Record<string, string>;
  prf: Record<string, string>;
  section: Record<string, string>;
}

export function buildEditorAnchorBlockIds(
  blocks: Array<{ id: string; type: string; anchorId?: string }>
): EditorAnchorBlockIds {
  const result: EditorAnchorBlockIds = {
    eq: {},
    def: {},
    thm: {},
    prf: {},
    section: {},
  };

  for (const block of blocks) {
    if (!block.anchorId) continue;
    switch (block.type) {
      case 'equation':
        result.eq[block.anchorId] = block.id;
        break;
      case 'definition':
        result.def[block.anchorId] = block.id;
        break;
      case 'theorem':
        result.thm[block.anchorId] = block.id;
        break;
      case 'proof':
        result.prf[block.anchorId] = block.id;
        break;
      case 'section':
        result.section[block.anchorId] = block.id;
        break;
      default:
        break;
    }
  }

  return result;
}