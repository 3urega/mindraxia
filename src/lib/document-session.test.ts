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
    session.updateEditFields({ body: '$$\\frac{a}{' });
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
    assert.ok(pending?.editFields);
    assert.equal(pending.editFields.body, 'e^{x}');
    session.updateEditFields({ body: 'e^{x}+1' });
    session.apply();
    assert.match(session.getState().markdown, /e\^\{x\}\+1/);
    assert.match(session.getState().markdown, /#eq:prueba/);
    assert.doesNotMatch(session.getState().markdown, /e\^\{x\}\n/);
  });

  it('openEdit en definición usa campos y apply ensambla :::definition', () => {
    const markdown =
      'Intro\n\n:::definition{#def:contacto|descripción: Orden}\nSea $n$ un entero.\n:::\n\nFin';
    const session = createDocumentSession(markdown);
    const block = session.getState().model.blocks.find((b) => b.id === 'definition:contacto');
    assert.ok(block);
    session.openEdit(block!.id);
    assert.equal(session.getState().previewStatus, 'valid');
    assert.equal(session.getState().pending?.editFields?.body, 'Sea $n$ un entero.');
    session.updateEditFields({ body: 'Sea $n$ un natural.' });
    session.apply();
    assert.match(session.getState().markdown, /natural/);
    assert.match(session.getState().markdown, /#def:contacto/);
  });

  it('openEdit en teorema conserva ancla al aplicar', () => {
    const markdown = ':::theorem{#thm:unicidad|descripción: U}\nExiste $P_n$ único.\n:::';
    const session = createDocumentSession(markdown);
    const block = session.getState().model.blocks.find((b) => b.id === 'theorem:unicidad');
    assert.ok(block);
    session.openEdit(block!.id);
    assert.equal(session.getState().previewStatus, 'valid');
    session.updateEditFields({ body: 'Existe $P_n$ unico.' });
    session.apply();
    assert.match(session.getState().markdown, /#thm:unicidad/);
    assert.match(session.getState().markdown, /unico/);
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

  it('openEdit en párrafo y apply sustituye solo ese bloque', () => {
    const markdown = 'Primero.\n\nSegundo.';
    const session = createDocumentSession(markdown);
    const paragraphs = session.getState().model.blocks.filter((b) => b.type === 'paragraph');
    session.openEdit(paragraphs[0].id);
    assert.equal(session.getState().pending?.editFields, undefined);
    session.updateDraft('**Primero** editado.');
    session.apply();
    assert.match(session.getState().markdown, /\*\*Primero\*\* editado/);
    assert.match(session.getState().markdown, /Segundo\./);
  });

  it('openEdit en heading cambia nivel al aplicar', () => {
    const markdown = '## Título original\n\nCuerpo.';
    const session = createDocumentSession(markdown);
    const heading = session.getState().model.blocks.find((b) => b.type === 'heading');
    assert.ok(heading);
    session.openEdit(heading!.id);
    assert.equal(session.getState().pending?.editFields?.kind, 'heading');
    session.updateEditFields({ headingLevel: 3, body: 'Título nuevo' });
    session.apply();
    assert.match(session.getState().markdown, /^### Título nuevo$/m);
    assert.doesNotMatch(session.getState().markdown, /## Título original/);
  });

  it('setMarkdown recalcula bloques del modelo', () => {
    const markdown = '## Título\n\nPárrafo uno.\n\n:::theorem{#thm:x|descripción: T}\nCuerpo\n:::';
    const session = createDocumentSession(markdown);
    const next =
      '## Título\n\nPárrafo uno.\n\nPárrafo dos nuevo.\n\n:::theorem{#thm:x|descripción: T}\nCuerpo\n:::';
    session.setMarkdown(next);
    const blocks = session.getState().model.blocks;
    assert.equal(blocks.filter((b) => b.type === 'paragraph').length, 2);
    assert.ok(blocks.some((b) => b.type === 'theorem'));
  });

  it('insertAfterSelected añade tras el bloque seleccionado', () => {
    const markdown = 'Primero.\n\nSegundo.';
    const session = createDocumentSession(markdown);
    const paragraphs = session.getState().model.blocks.filter((b) => b.type === 'paragraph');
    session.select(paragraphs[0].id);
    session.insertAfterSelected('Medio.');
    const state = session.getState();
    assert.equal(state.markdown, 'Primero.\n\nMedio.\n\nSegundo.');
    const selected = state.model.blocks.find((b) => b.id === state.selectedId);
    assert.equal(selected?.source, 'Medio.');
  });

  it('insertAfterSelected con openEdit abre edición contextual', () => {
    const markdown = 'Primero.\n\nSegundo.';
    const session = createDocumentSession(markdown);
    const paragraphs = session.getState().model.blocks.filter((b) => b.type === 'paragraph');
    session.select(paragraphs[0].id);
    session.insertAfterSelected(
      ':::definition{#def:nueva|descripción: …}\nCuerpo.\n:::',
      { openEdit: true }
    );
    const state = session.getState();
    assert.ok(state.pending);
    assert.equal(state.pending?.editFields?.kind, 'definition');
    assert.match(state.pending?.draft ?? '', /#def:nueva/);
  });

  it('insertAfterSelected no opera con edición pendiente', () => {
    const session = createDocumentSession('Uno.');
    const paragraph = session.getState().model.blocks.find((b) => b.type === 'paragraph');
    session.select(paragraph!.id);
    session.openEdit();
    session.updateDraft('Uno editado');
    session.insertAfterSelected('Dos.');
    assert.equal(session.getState().markdown, 'Uno.');
    assert.equal(session.getState().pending?.draft, 'Uno editado');
  });

  it('openEdit en marcador section serializa [[section:…]]', () => {
    const markdown = '[[section:Intro]]\n\nTexto.';
    const session = createDocumentSession(markdown);
    const section = session.getState().model.blocks.find((b) => b.type === 'section');
    assert.ok(section);
    session.openEdit(section!.id);
    assert.equal(session.getState().pending?.editFields?.kind, 'sectionMarker');
    session.updateEditFields({ body: 'Motivación', sectionLevel: 'section' });
    session.apply();
    assert.match(session.getState().markdown, /\[\[section:Motivación\]\]/);
    assert.doesNotMatch(session.getState().markdown, /\[\[section:Intro\]\]/);
  });
});
