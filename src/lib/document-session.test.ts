import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDocumentSession } from './document-session';

describe('document-session', () => {
  it('mantiene un único Markdown como estado', () => {
    const session = createDocumentSession('Hola');
    session.setMarkdown('Hola mundo');
    assert.equal(session.getState().markdown, 'Hola mundo');
  });

  it('una fórmula incompleta no pierde el código ni bloquea la edición', () => {
    const session = createDocumentSession('$$\na+b\n$$');
    const equation = session.getState().model.blocks.find((block) => block.type === 'equation');
    assert.ok(equation);
    session.select(equation!.id);
    session.openEdit();
    session.updateDraft('$$\\frac{a}{');
    const pending = session.getState();
    assert.equal(pending.pending?.draft, '$$\\frac{a}{');
    assert.equal(pending.previewStatus, 'incomplete');
    assert.equal(pending.markdown, '$$\na+b\n$$');
    session.apply();
    assert.equal(session.getState().markdown, '$$\\frac{a}{');
  });

  it('cancelar recupera el contenido anterior', () => {
    const session = createDocumentSession('Párrafo original.');
    const paragraph = session.getState().model.blocks.find((block) => block.type === 'paragraph');
    session.select(paragraph!.id);
    session.openEdit();
    session.updateDraft('Párrafo cambiado.');
    session.cancel();
    assert.equal(session.getState().markdown, 'Párrafo original.');
    assert.equal(session.getState().lifecycle, 'cancelled');
  });

  it('no cambia de selección mientras hay cambios pendientes', () => {
    const session = createDocumentSession('Uno\n\nDos');
    const paragraphs = session.getState().model.blocks.filter((block) => block.type === 'paragraph');
    session.select(paragraphs[0].id);
    session.openEdit();
    session.updateDraft('Uno editado');
    session.select(paragraphs[1].id);
    assert.equal(session.getState().selectedId, paragraphs[0].id);
    assert.equal(session.getState().pending?.draft, 'Uno editado');
  });
});
