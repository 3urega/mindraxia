import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { identifyDocumentBlocks } from './document-blocks';
import { listDocumentScientificEntities } from './editor-document-entities';

describe('editor-document-entities', () => {
  it('lista entidades ancladas de varios tipos', () => {
    const markdown = [
      '$${#eq:fuerza|descripción: Ley de Newton}\nF=ma\n$$',
      '',
      ':::definition{#def:limite|descripción: Límite}\nSea...\n:::',
      '',
      '```plotly2d-anchor:graf-demo\n{"data":[],"layout":{"title":"Demo"}}\n```',
    ].join('\n');
    const model = identifyDocumentBlocks(markdown);
    const entities = listDocumentScientificEntities(model.blocks);
    assert.equal(entities.length, 3);
    assert.ok(entities.some((e) => e.kind === 'equation' && e.anchorId === 'fuerza'));
    assert.ok(entities.some((e) => e.kind === 'definition' && e.description.includes('Límite')));
    assert.ok(entities.some((e) => e.kind === 'chart' && e.anchorId === 'graf-demo'));
    const eq = entities.find((e) => e.kind === 'equation');
    assert.equal(eq?.refType, 'eq');
  });

  it('ignora ecuación sin ancla', () => {
    const markdown = '$$\na+b\n$$\n\n$${#eq:x|descripción: }\n1\n$$';
    const model = identifyDocumentBlocks(markdown);
    const entities = listDocumentScientificEntities(model.blocks);
    assert.equal(entities.length, 1);
    assert.equal(entities[0].anchorId, 'x');
  });

  it('incluye geogebra con id en el fence', () => {
    const markdown = '```geogebra:mat-99\n```';
    const model = identifyDocumentBlocks(markdown);
    const entities = listDocumentScientificEntities(model.blocks);
    assert.equal(entities.length, 1);
    assert.equal(entities[0].kind, 'geogebra');
    assert.equal(entities[0].anchorId, 'mat-99');
    assert.equal(entities[0].refType, undefined);
  });
});