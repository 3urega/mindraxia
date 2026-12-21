import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseReferenceBlock, serializeReference } from './editor-reference-compose';

describe('editor-reference-compose', () => {
  it('round-trip ecuación mismo post', () => {
    const source = '{{eq:velocidad|ver ecuación}}';
    const parsed = parseReferenceBlock(source);
    assert.ok(parsed);
    assert.equal(parsed.refType, 'eq');
    assert.equal(parsed.targetAnchorId, 'velocidad');
    assert.equal(parsed.embed, false);
    const again = serializeReference(parsed);
    assert.equal(again, source);
  });

  it('round-trip teorema otro post con embed', () => {
    const source = '{{thm:taylor/polinomio|Teorema|embed}}';
    const parsed = parseReferenceBlock(source);
    assert.ok(parsed);
    assert.equal(parsed.postSlug, 'taylor');
    assert.equal(parsed.embed, true);
    const again = serializeReference(parsed);
    assert.equal(again, source);
  });

  it('soporta los cinco tipos', () => {
    for (const t of ['eq', 'img', 'def', 'thm', 'prf'] as const) {
      const s = `{{${t}:id|texto}}`;
      assert.ok(parseReferenceBlock(s));
    }
  });

  it('rechaza formato inválido', () => {
    assert.equal(parseReferenceBlock('{{eq:incomplete'), null);
  });
});