import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { identifyDocumentBlocks } from './document-blocks';
import {
  buildEditorAnchorBlockIds,
  buildReferenceBlockIdQueues,
  canAttachDomBlockMarker,
  preferEquationBlockWhenClickingMath,
  takeReferenceBlockId,
} from './editor-selection';

describe('editor-selection', () => {
  it('mapea anclas del modelo a ids de bloque', () => {
    const map = buildEditorAnchorBlockIds([
      { id: 'equation:uno', type: 'equation', anchorId: 'uno' },
      { id: 'definition:campo', type: 'definition', anchorId: 'campo' },
      { id: 'image:diag', type: 'image', anchorId: 'diag' },
      { id: 'section:section-intro', type: 'section', anchorId: 'section-intro' },
    ]);
    assert.equal(map.eq.uno, 'equation:uno');
    assert.equal(map.def.campo, 'definition:campo');
    assert.equal(map.img.diag, 'image:diag');
    assert.equal(map.section['section-intro'], 'section:section-intro');
  });

  it('prioriza bloque equation al resolver clic en KaTeX dentro de un contenedor', () => {
    const markdown = ':::theorem{#thm:t|descripción: d}\nVer\n$$\na+b\n$$\n:::';
    const model = identifyDocumentBlocks(markdown);
    const theorem = model.blocks.find((b) => b.id === 'theorem:t');
    const equation = model.blocks.find((b) => b.type === 'equation');
    assert.ok(theorem);
    assert.ok(equation);
    assert.ok(equation!.start >= theorem!.start && equation!.end <= theorem!.end);
    const resolved = preferEquationBlockWhenClickingMath(theorem!.id, model);
    assert.equal(resolved, equation!.id);
  });

  it('asigna ids de referencia repetidas por orden en el documento', () => {
    const source = '{{eq:a|uno}} y {{eq:a|uno}}';
    const model = identifyDocumentBlocks(`Texto ${source} fin.`);
    const queues = buildReferenceBlockIdQueues(model.blocks);
    const cursors = new Map<string, number>();
    const id1 = takeReferenceBlockId(queues, cursors, '{{eq:a|uno}}');
    const id2 = takeReferenceBlockId(queues, cursors, '{{eq:a|uno}}');
    assert.notEqual(id1, id2);
    assert.ok(id1?.startsWith('reference:@'));
  });

  it('no marca DOM en contenedores ni secciones (hosts canónicos en anclas/headings)', () => {
    assert.equal(canAttachDomBlockMarker({ type: 'paragraph' }), true);
    assert.equal(canAttachDomBlockMarker({ type: 'equation' }), true);
    assert.equal(canAttachDomBlockMarker({ type: 'definition' }), false);
    assert.equal(canAttachDomBlockMarker({ type: 'section' }), false);
  });
});