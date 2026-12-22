import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { identifyDocumentBlocks } from './document-blocks';
import { listCitableAnchors, listDocumentReferences } from './editor-local-anchors';

describe('editor-local-anchors', () => {
  it('lista anclas citables con refType correcto', () => {
    const markdown =
      'Intro\n\n$${#eq:fuerza|descripción: Ley}\nF=ma\n$$\n\n:::definition{#def:limite|descripción: L}\nSea...\n:::\n\n{{eq:fuerza|ver ecuación}}';
    const model = identifyDocumentBlocks(markdown);
    const anchors = listCitableAnchors(model.blocks);
    assert.equal(anchors.length, 2);
    assert.ok(anchors.some((a) => a.refType === 'eq' && a.anchorId === 'fuerza'));
    assert.ok(anchors.some((a) => a.refType === 'def' && a.anchorId === 'limite'));
  });

  it('lista referencias parseadas del documento', () => {
    const markdown = 'Texto {{eq:fuerza|enlace}} y {{def:limite|definición}}.';
    const model = identifyDocumentBlocks(markdown);
    const refs = listDocumentReferences(model.blocks);
    assert.equal(refs.length, 2);
    assert.equal(refs[0].linkText, 'enlace');
    assert.equal(refs[1].refType, 'def');
  });

  it('ignora ecuaciones sin ancla', () => {
    const markdown = '$$\na+b\n$$\n\n$${#eq:x|descripción: }\n1\n$$';
    const model = identifyDocumentBlocks(markdown);
    const anchors = listCitableAnchors(model.blocks);
    assert.equal(anchors.length, 1);
    assert.equal(anchors[0].anchorId, 'x');
  });
});