import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyFormatById, applyBulletListPrefix } from './editor-markdown-format';

describe('editor-markdown-format', () => {
  it('envuelve selección en negrita', () => {
    const result = applyFormatById('Hola mundo', 0, 4, 'bold');
    assert.ok(result);
    assert.equal(result.text, '**Hola** mundo');
  });

  it('añade prefijo de lista', () => {
    const result = applyBulletListPrefix('Párrafo', 3);
    assert.equal(result.text, '- Párrafo');
  });
});