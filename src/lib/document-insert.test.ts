import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findBlockById, identifyDocumentBlocks } from './document-blocks';
import {
  computeInsertOffset,
  findInsertedBlockId,
  insertAfterBlock,
  insertAtRange,
} from './document-insert';

describe('document-insert', () => {
  it('documento vacío: inserta al inicio', () => {
    const { markdown } = insertAfterBlock('', null, 'Hola');
    assert.equal(markdown, 'Hola');
  });

  it('sin bloque: añade al final con separación', () => {
    const base = 'Uno';
    const { markdown } = insertAfterBlock(base, null, 'Dos');
    assert.equal(markdown, 'Uno\n\nDos');
  });

  it('tras párrafo: inserta entre párrafos existentes', () => {
    const base = 'Primero.\n\nSegundo.';
    const model = identifyDocumentBlocks(base);
    const first = model.blocks.find((b) => b.type === 'paragraph');
    assert.ok(first);
    const { markdown } = insertAfterBlock(base, first!, 'Medio.');
    assert.equal(markdown, 'Primero.\n\nMedio.\n\nSegundo.');
  });

  it('tras teorema inserta antes del párrafo siguiente', () => {
    const base = ':::theorem{#thm:x|descripción: T}\nCuerpo\n:::\n\nFin';
    const model = identifyDocumentBlocks(base);
    const thm = model.blocks.find((b) => b.type === 'theorem');
    assert.ok(thm);
    assert.equal(computeInsertOffset(base, thm!), thm!.end);
    const { markdown } = insertAfterBlock(base, thm!, 'Intermedio.');
    assert.equal(
      markdown,
      ':::theorem{#thm:x|descripción: T}\nCuerpo\n:::\n\nIntermedio.\n\nFin'
    );
  });

  it('insertAtRange reemplaza comando slash por plantilla', () => {
    const base = 'Intro\n/def';
    const slashFrom = base.lastIndexOf('/');
    const { markdown, insertText } = insertAtRange(
      base,
      slashFrom,
      base.length,
      ':::theorem{#thm:x|descripción: T}\nCuerpo\n:::'
    );
    assert.match(insertText, /^(\n|:::)/);
    assert.doesNotMatch(markdown, /\/def/);
    assert.match(markdown, /:::theorem/);
  });

  it('insertAtRange en línea vacía inserta bloque sin prefijo extra', () => {
    const { markdown } = insertAtRange('', 0, 0, '## Título');
    assert.equal(markdown, '## Título');
  });

  it('findInsertedBlockId selecciona el bloque nuevo', () => {
    const base = 'Primero.\n\nSegundo.';
    const model = identifyDocumentBlocks(base);
    const first = findBlockById(model, model.blocks.find((b) => b.type === 'paragraph')!.id)!;
    const { markdown, insertStart, insertEnd } = insertAfterBlock(base, first, 'Medio.');
    const nextModel = identifyDocumentBlocks(markdown);
    const id = findInsertedBlockId(nextModel, insertStart, insertEnd);
    assert.ok(id);
    const inserted = findBlockById(nextModel, id!);
    assert.equal(inserted?.source, 'Medio.');
  });
});