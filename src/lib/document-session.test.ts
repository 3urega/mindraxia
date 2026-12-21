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

  it('no conserva un id de ancla que ya no existe tras editar', () => {
    const markdown = '$${#eq:uno}\na+b\n$$';
    const session = createDocumentSession(markdown);
    const block = session.getState().model.blocks.find((block) => block.id === 'equation:uno');
    assert.ok(block);
    session.select(block!.id);
    session.replaceBlock(block!.id, '$$\nc+d\n$$');
    const state = session.getState();
    assert.notEqual(state.selectedId, 'equation:uno');
    assert.equal(state.selectedId === null || state.selectedId?.startsWith('equation:'), true);
  });

  it('una llave suelta en prosa no invalida el documento completo', () => {
    const session = createDocumentSession('Texto con { suelto.');
    assert.equal(session.getState().documentValidity, 'valid');
    const paragraph = session.getState().model.blocks.find((block) => block.type === 'paragraph');
    session.select(paragraph!.id);
    session.openEdit();
    session.updateDraft('Texto con { suelto y más.');
    assert.equal(session.getState().documentValidity, 'valid');
    assert.equal(session.getState().previewStatus, 'incomplete');
  });

  it('openEdit en ecuación ancla usa el fragmento source original y apply solo sustituye el bloque', () => {
    const markdown = 'Intro\n\n$${#eq:prueba|descripción: demo}\ne^{x}\n$$\n\nFin';
    const session = createDocumentSession(markdown);
    const block = session.getState().model.blocks.find((b) => b.id === 'equation:prueba');
    assert.ok(block);
    assert.ok(block!.source.includes('#eq:prueba'));
    session.openEdit(block!.id);
    const pending = session.getState().pending;
    assert.equal(pending?.draft, block!.source);
    session.updateDraft(block!.source.replace('e^{x}', 'e^{x}+1'));
    session.apply();
    assert.match(session.getState().markdown, /e\^\{x\}\+1/);
    assert.match(session.getState().markdown, /#eq:prueba/);
    assert.doesNotMatch(session.getState().markdown, /e\^\{x\}\n/);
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
