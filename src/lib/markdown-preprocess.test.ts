import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { preprocessAnchors } from './markdown-anchors';
import { preprocessDefinitionAnchors } from './definition-anchors';
import { preprocessExpandableSections } from './expandable-anchors';
import { preprocessImageAnchors } from './image-anchors';
import { preprocessProofAnchors } from './proof-anchors';
import { preprocessSections } from './section-anchors';
import { preprocessTheoremAnchors } from './theorem-anchors';
import { preprocessMarkdown } from './markdown-preprocess';

function legacyPipeline(content: string): string {
  let processed = preprocessSections(content);
  processed = preprocessAnchors(processed);
  processed = preprocessImageAnchors(processed);
  processed = preprocessDefinitionAnchors(processed);
  processed = preprocessTheoremAnchors(processed);
  processed = preprocessProofAnchors(processed);
  processed = preprocessExpandableSections(processed);
  processed = processed.replace(/==([^=]+)==/g, '{{HIGHLIGHT_YELLOW_START}}$1{{HIGHLIGHT_YELLOW_END}}');
  processed = processed.replace(/::([^:]+)::/g, '{{HIGHLIGHT_PINK_START}}$1{{HIGHLIGHT_PINK_END}}');
  return processed;
}

describe('markdown-preprocess', () => {
  it('produce el mismo texto que el pipeline histórico del renderer', () => {
    const markdown = [
      '[[section:Campos]]',
      '',
      'Texto ==amarillo== y ::rosa::.',
      '',
      '$${#eq:energia|descripción: Energía}',
      'E=mc^2',
      '$$',
      '',
      ':::definition{#def:campo}',
      'Un campo.',
      ':::',
      '',
      '![alt](/a.svg){#img:fig}',
    ].join('\n');

    assert.equal(preprocessMarkdown(markdown), legacyPipeline(markdown));
  });
});
