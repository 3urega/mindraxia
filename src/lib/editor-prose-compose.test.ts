import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  parseHeadingBlock,
  parseSectionBlock,
  serializeHeadingBlock,
  serializeSectionBlock,
} from './editor-prose-compose';
import { parseEditableBlock, serializeEditableBlock } from './editor-block-compose';

describe('editor-prose-compose', () => {
  it('parse y serialize heading ATX', () => {
    const parsed = parseHeadingBlock('##  Título con espacios  ');
    assert.ok(parsed);
    assert.equal(parsed.level, 2);
    assert.equal(parsed.title, 'Título con espacios');
    assert.equal(
      serializeHeadingBlock({ level: 2, body: 'Título con espacios' }),
      '## Título con espacios'
    );
  });

  it('niveles límite heading', () => {
    assert.equal(parseHeadingBlock('# H1')?.level, 1);
    assert.equal(parseHeadingBlock('###### H6')?.level, 6);
    assert.equal(parseHeadingBlock('####### no') ?? 'null', 'null');
  });

  it('título con caracteres especiales', () => {
    const title = 'Taylor: $f^{(n)}(a)$ — ¿ok?';
    const line = `### ${title}`;
    const parsed = parseHeadingBlock(line);
    assert.ok(parsed);
    assert.equal(parsed.title, title);
  });

  it('parse y serialize marcador de sección', () => {
    const parsed = parseSectionBlock('[[section:Introducción]]');
    assert.ok(parsed);
    assert.equal(parsed.sectionLevel, 'section');
    assert.equal(parsed.title, 'Introducción');
    assert.equal(
      serializeSectionBlock({ sectionLevel: 'section', body: 'Introducción' }),
      '[[section:Introducción]]'
    );
  });

  it('round-trip vía editor-block-compose heading', () => {
    const source = '## Polinomio de Taylor';
    const fields = parseEditableBlock(source, 'heading');
    assert.ok(fields);
    assert.equal(fields.kind, 'heading');
    assert.equal(fields.headingLevel, 2);
    assert.equal(fields.body, 'Polinomio de Taylor');
    const again = serializeEditableBlock(fields);
    assert.equal(again, source);
  });

  it('round-trip vía editor-block-compose section', () => {
    const source = '[[subsection:Demostración]]';
    const fields = parseEditableBlock(source, 'section');
    assert.ok(fields);
    assert.equal(fields.kind, 'sectionMarker');
    assert.equal(fields.sectionLevel, 'subsection');
    assert.equal(fields.body, 'Demostración');
    const again = serializeEditableBlock(fields);
    assert.equal(again, source);
  });
});