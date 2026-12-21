import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findBlockAtProcessedOffset, findBlockForAstPosition, identifyDocumentBlocks } from './document-blocks';
import { verifyReplacementIntegrity } from './document-edit';
import { createDocumentSession } from './document-session';

const IDENTICAL_EQUATIONS = [
  'Antes',
  '',
  '$$',
  'a^2+b^2=c^2',
  '$$',
  '',
  'Medio',
  '',
  '$$',
  'a^2+b^2=c^2',
  '$$',
  '',
  'Fin',
].join('\n');

describe('document-blocks integridad', () => {
  it('distingue dos ecuaciones idénticas por posición', () => {
    const model = identifyDocumentBlocks(IDENTICAL_EQUATIONS);
    const equations = model.blocks.filter((block) => block.type === 'equation' && block.display);
    assert.equal(equations.length, 2);
    assert.notEqual(equations[0].start, equations[1].start);
    assert.equal(equations[0].source, equations[1].source);
    assert.equal(IDENTICAL_EQUATIONS.slice(equations[1].start, equations[1].end), equations[1].source);
  });

  it('edita solo la ecuación seleccionada cuando hay dos iguales', () => {
    const session = createDocumentSession(IDENTICAL_EQUATIONS);
    const equations = session.getState().model.blocks.filter((block) => block.type === 'equation' && block.display);
    session.select(equations[1].id);
    session.openEdit();
    session.updateEditFields({ body: '$$\na^2+b^2=c^2+1\n$$' });
    const before = session.getState().pending!.snapshotMarkdown;
    const equationBlock = equations[1];
    session.apply();

    const markdown = session.getState().markdown;
    verifyReplacementIntegrity(
      before,
      markdown,
      equationBlock.start,
      equationBlock.end,
      '$$\na^2+b^2=c^2+1\n$$'
    );
    const first = markdown.indexOf('a^2+b^2=c^2');
    const second = markdown.indexOf('a^2+b^2=c^2+1');
    assert.equal(first !== -1, true);
    assert.equal(second !== -1, true);
    assert.equal(markdown.includes('a^2+b^2=c^2\n$$\n\nMedio'), true);
  });

  it('conserva la identidad de dos anclas diferentes', () => {
    const markdown = [
      '$${#eq:primera}',
      'x=1',
      '$$',
      '',
      '$${#eq:segunda}',
      'x=1',
      '$$',
    ].join('\n');
    const model = identifyDocumentBlocks(markdown);
    assert.equal(model.blocks.some((block) => block.id === 'equation:primera'), true);
    assert.equal(model.blocks.some((block) => block.id === 'equation:segunda'), true);
  });

  it('preserva un entorno align completo', () => {
    const markdown = [
      '$$',
      '\\begin{align}',
      'a &= b + c \\\\',
      'd &= e + f',
      '\\end{align}',
      '$$',
    ].join('\n');
    const model = identifyDocumentBlocks(markdown);
    const equation = model.blocks.find((block) => block.type === 'equation' && block.display);
    assert.ok(equation);
    assert.equal(equation?.source.includes('\\begin{align}'), true);
    assert.equal(equation?.source.includes('\\end{align}'), true);
    assert.equal(markdown.slice(equation!.start, equation!.end), equation!.source);
  });

  it('no confunde rangos de un teorema con fórmulas internas', () => {
    const markdown = [
      ':::theorem{#thm:pitagoras|descripción: Pitágoras}',
      'En un triángulo:',
      '',
      '$$',
      'a^2+b^2=c^2',
      '$$',
      '',
      'Ver {{eq:pitagoras|ecuación}}.',
      ':::',
    ].join('\n');
    const model = identifyDocumentBlocks(markdown);
    const theorem = model.blocks.find((block) => block.id === 'theorem:pitagoras');
    const equation = model.blocks.find((block) => block.type === 'equation' && block.display);
    const reference = model.blocks.find((block) => block.type === 'reference');

    assert.ok(theorem && equation && reference);
    assert.equal(equation!.start >= theorem!.start && equation!.end <= theorem!.end, true);
    assert.equal(reference!.start >= theorem!.start && reference!.end <= theorem!.end, true);
    assert.equal(equation!.parentId, theorem!.id);
    assert.equal(markdown.slice(theorem!.start, theorem!.end), theorem!.source);
    assert.equal(markdown.slice(equation!.start, equation!.end), equation!.source);
  });

  it('no altera referencias dentro de bloques al editar otro fragmento', () => {
    const markdown = [
      ':::definition{#def:campo}',
      'Ver {{eq:energia|E}} y {{def:campo|esta}}.',
      ':::',
      '',
      'Párrafo posterior.',
    ].join('\n');
    const session = createDocumentSession(markdown);
    const paragraph = session.getState().model.blocks.find((block) => block.type === 'paragraph');
    assert.ok(paragraph);
    session.replaceBlock(paragraph!.id, 'Párrafo editado.');
    assert.equal(session.getState().markdown.includes('{{eq:energia|E}}'), true);
    assert.equal(session.getState().markdown.includes('{{def:campo|esta}}'), true);
    const definition = session.getState().model.blocks.find((block) => block.id === 'definition:campo');
    assert.ok(definition);
    assert.equal(
      session.getState().markdown.slice(definition!.start, definition!.end),
      definition!.source
    );
  });

  it('no modifica el contenedor al editar una ecuación interna', () => {
    const markdown = [
      ':::theorem{#thm:t}',
      '$$',
      'a',
      '$$',
      ':::',
    ].join('\n');
    const session = createDocumentSession(markdown);
    const theorem = session.getState().model.blocks.find((block) => block.id === 'theorem:t');
    const equation = session.getState().model.blocks.find((block) => block.type === 'equation' && block.display);
    assert.ok(theorem && equation);
    const before = session.getState().markdown;
    session.replaceBlock(equation!.id, '$$\nb\n$$');
    const theoremAfter = session.getState().model.blocks.find((block) => block.id === 'theorem:t');
    assert.ok(theoremAfter);
    verifyReplacementIntegrity(
      before,
      session.getState().markdown,
      equation!.start,
      equation!.end,
      '$$\nb\n$$'
    );
    assert.equal(session.getState().markdown.slice(theoremAfter.start, theoremAfter.end), theoremAfter.source);
    assert.equal(theoremAfter.source.includes(':::theorem{#thm:t}'), true);
  });

  it('conserva posiciones con caracteres especiales', () => {
    const markdown = 'Ángulo $\\theta$ y coste 10€.\n\nDespués — sí.';
    const model = identifyDocumentBlocks(markdown);
    for (const block of model.blocks) {
      assert.equal(markdown.slice(block.start, block.end), block.source);
    }
    const inline = model.blocks.find((block) => block.type === 'equation' && block.display === false);
    assert.ok(inline);
    assert.equal(inline?.source, '$\\theta$');
  });

  it('un offset del fence preprocesado identifica el bloque original', () => {
    const markdown = 'Antes\n\n$${#eq:uno}\na+b\n$$\n\nDespués';
    const model = identifyDocumentBlocks(markdown);
    const fenceStart = model.processed.indexOf('```math-anchor:uno');
    const block = findBlockAtProcessedOffset(model, fenceStart);
    const astBlock = findBlockForAstPosition(model, {
      start: { offset: fenceStart },
      end: { offset: fenceStart + '```math-anchor:uno\na+b\n```'.length },
    });
    assert.equal(block?.id, 'equation:uno');
    assert.equal(astBlock?.id, 'equation:uno');
    assert.equal(markdown.slice(block!.start, block!.end), block!.source);
  });

  it('recalcula rangos tras ediciones consecutivas', () => {
    const markdown = 'Uno\n\nDos\n\nTres';
    const session = createDocumentSession(markdown);
    const paragraphs = () => session.getState().model.blocks.filter((block) => block.type === 'paragraph');
    session.replaceBlock(paragraphs()[0].id, 'Uno largo');
    const second = paragraphs()[1];
    assert.equal(session.getState().markdown.slice(second.start, second.end), 'Dos');
    session.replaceBlock(second.id, 'Dos también');
    assert.equal(session.getState().markdown, 'Uno largo\n\nDos también\n\nTres');
    const third = paragraphs()[2];
    assert.equal(session.getState().markdown.slice(third.start, third.end), 'Tres');
  });
});
