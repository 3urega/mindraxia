import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { preprocessMarkdownWithMap } from './markdown-preprocess';
import {
  mapOriginalRangeToProcessed,
  mapProcessedOffsetToMeta,
  mapProcessedRangeToOriginal,
} from './source-map';

describe('source-map', () => {
  it('los rangos originales se recuperan tras el preprocesado', () => {
    const markdown = [
      '[[section:Introducción]]',
      '',
      'Párrafo con ==resalte==.',
      '',
      '$${#eq:energia|descripción: Energía}',
      'E=mc^2',
      '$$',
    ].join('\n');

    const { map, processed } = preprocessMarkdownWithMap(markdown);
    const originalStart = markdown.indexOf('$${#eq:energia');
    const originalEnd = markdown.indexOf('$$', originalStart + 2) + 2;
    const processedRange = mapOriginalRangeToProcessed(map, originalStart, originalEnd);
    const recovered = mapProcessedRangeToOriginal(map, processedRange.start, processedRange.end);

    assert.equal(markdown.slice(originalStart, originalEnd).includes('E=mc^2'), true);
    assert.equal(processed.includes('math-anchor:energia'), true);
    assert.equal(recovered.start, originalStart);
    assert.equal(recovered.end, originalEnd);
    assert.equal(markdown.slice(recovered.start, recovered.end), markdown.slice(originalStart, originalEnd));
  });

  it('un offset del fence preprocesado vuelve al bloque original', () => {
    const markdown = 'Antes\n\n$${#eq:uno}\na+b\n$$\n\nDespués';
    const { map, processed } = preprocessMarkdownWithMap(markdown);
    const fenceStart = processed.indexOf('```math-anchor:uno');
    const recovered = mapProcessedRangeToOriginal(map, fenceStart, fenceStart + 5);
    assert.equal(markdown.slice(recovered.start, recovered.end).startsWith('$${#eq:uno}'), true);
  });

  it('el interior del fence tiene correspondencia exacta hacia el LaTeX original', () => {
    const markdown = 'Antes\n\n$${#eq:uno}\na+b\n$$\n\nDespués';
    const { map, processed } = preprocessMarkdownWithMap(markdown);
    const bodyStart = processed.indexOf('a+b');
    const meta = mapProcessedOffsetToMeta(map, bodyStart);
    assert.equal(meta.correspondence, 'exact');
    if (meta.correspondence === 'exact') {
      assert.equal(meta.originalOffset, markdown.indexOf('a+b'));
    }
    const fencePrefixMeta = mapProcessedOffsetToMeta(map, bodyStart - 1);
    assert.equal(fencePrefixMeta.correspondence, 'synthetic');
  });

  it('los caracteres eliminados por trim no tienen correspondencia exacta', () => {
    const markdown = '$${#eq:x}\n  a+b  \n$$';
    const { map, processed } = preprocessMarkdownWithMap(markdown);
    const bodyStart = processed.indexOf('a+b');
    const exact = mapProcessedOffsetToMeta(map, bodyStart);
    assert.equal(exact.correspondence, 'exact');
    const beforeTrim = mapProcessedOffsetToMeta(map, bodyStart - 2);
    assert.notEqual(beforeTrim.correspondence, 'exact');
  });
});
