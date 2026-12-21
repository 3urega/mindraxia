import { findBlockById, type DocumentBlock, type DocumentBlockType, type DocumentModel } from './document-blocks';

const CONTAINER_BLOCK_TYPES = new Set<DocumentBlockType>([
  'definition',
  'theorem',
  'proof',
  'expandable',
]);

const INTERACTIVE_ANCESTOR_SELECTOR =
  'a[href], button, input, textarea, select, label, [role="button"], .js-plotly-plot, .plotly';

/** Hosts canónicos: anclas y encabezados de sección. No repetir id en párrafos hijos ni en markdown anidado. */
export function canAttachDomBlockMarker(block?: Pick<DocumentBlock, 'type'>): boolean {
  if (!block) return false;
  if (CONTAINER_BLOCK_TYPES.has(block.type)) return false;
  if (block.type === 'section') return false;
  return true;
}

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

/** Si el clic cae sobre KaTeX, prioriza un bloque `equation` hijo frente al párrafo contenedor. */
export function preferEquationBlockWhenClickingMath(
  blockId: string,
  model: DocumentModel
): string {
  const container = findBlockById(model, blockId);
  if (!container) return blockId;

  const innerEquations = model.blocks.filter(
    (block) =>
      block.type === 'equation' &&
      block.editable &&
      block.id !== blockId &&
      block.start >= container.start &&
      block.end <= container.end
  );

  if (innerEquations.length === 0) return blockId;
  if (innerEquations.length === 1) return innerEquations[0].id;

  const display = innerEquations.filter((block) => block.display !== false);
  const pool = display.length > 0 ? display : innerEquations;
  pool.sort((a, b) => a.end - a.start - (b.end - b.start));
  return pool[0].id;
}

export function resolveBlockIdForEdit(
  target: EventTarget | null,
  model?: DocumentModel
): string | null {
  const blockId = resolveBlockIdFromDomEvent(target);
  if (!blockId) return null;
  if (!(target instanceof Element) || !model) return blockId;
  if (!target.closest('.katex, .katex-display')) return blockId;
  return preferEquationBlockWhenClickingMath(blockId, model);
}

export interface EditorAnchorBlockIds {
  eq: Record<string, string>;
  def: Record<string, string>;
  thm: Record<string, string>;
  prf: Record<string, string>;
  img: Record<string, string>;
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
    img: {},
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
      case 'image':
        result.img[block.anchorId] = block.id;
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

/** Colas de block id por texto `{{…}}` exacto, en orden documental (referencias repetidas). */
export function buildReferenceBlockIdQueues(
  blocks: Array<{ id: string; type: string; source?: string; start?: number }>
): Map<string, string[]> {
  const map = new Map<string, string[]>();
  const refs = blocks
    .filter((block) => block.type === 'reference' && block.source)
    .sort((a, b) => (a.start ?? 0) - (b.start ?? 0));

  for (const block of refs) {
    const source = block.source!;
    const list = map.get(source) ?? [];
    list.push(block.id);
    map.set(source, list);
  }
  return map;
}

export function takeReferenceBlockId(
  queues: Map<string, string[]>,
  cursors: Map<string, number>,
  source: string
): string | undefined {
  const ids = queues.get(source);
  if (!ids?.length) return undefined;
  const index = cursors.get(source) ?? 0;
  cursors.set(source, index + 1);
  return ids[index];
}