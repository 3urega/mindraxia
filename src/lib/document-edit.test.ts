import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyOriginalReplacements, replaceOriginalRange } from './document-edit';

describe('document-edit', () => {
  it('sustituye solo el intervalo original', () => {
    const content = 'aaaBBBBccc';
    assert.equal(replaceOriginalRange(content, 3, 7, 'XX'), 'aaaXXccc');
  });

  it('aplica varias sustituciones sin desplazar mal los índices', () => {
    const content = 'uno dos tres';
    const next = applyOriginalReplacements(content, [
      { start: 0, end: 3, next: 'UNO' },
      { start: 8, end: 12, next: 'TRES' },
    ]);
    assert.equal(next, 'UNO dos TRES');
  });
});
