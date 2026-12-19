/**
 * Evidencias de la auditoría B01. No forma parte del runtime de la app.
 * Ejecutar: pnpm exec tsx scripts/b01-audit-evidence.ts
 */
import { extractAnchors, preprocessAnchors } from '../src/lib/markdown-anchors';
import { extractDefinitionAnchors, preprocessDefinitionAnchors } from '../src/lib/definition-anchors';
import { preprocessSections } from '../src/lib/section-anchors';
import { preprocessImageAnchors } from '../src/lib/image-anchors';
import { preprocessTheoremAnchors } from '../src/lib/theorem-anchors';
import { preprocessProofAnchors } from '../src/lib/proof-anchors';
import { preprocessExpandableSections } from '../src/lib/expandable-anchors';

function preprocessLikeRenderer(content: string): string {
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

const duplicateEquations = [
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

const needle = 'a^2+b^2=c^2';
const first = duplicateEquations.indexOf(needle);
const second = duplicateEquations.indexOf(needle, first + 1);

console.log('=== 1. Primera aparición insuficiente ===');
console.log({ first, second, sameContent: true, firstOccurrencePicksFirstOnly: first !== second });

const anchored = [
  '$${#eq:pitagoras|descripción: Teorema}',
  'a^2+b^2=c^2',
  '$$',
  '',
  '$${#eq:pitagoras-2}',
  'a^2+b^2=c^2',
  '$$',
].join('\n');

const extracted = extractAnchors(anchored);
console.log('=== 2. extractAnchors descarta match.index ===');
console.log(extracted.map((anchor) => ({
  anchorId: anchor.anchorId,
  keys: Object.keys(anchor),
  hasStart: 'start' in anchor,
  hasEnd: 'end' in anchor,
  fullMatchStartsWith: anchor.fullMatch.slice(0, 12),
})));

const original = [
  '[[section:Introducción]]',
  '',
  'Párrafo con ==resalte== y $x+1$.',
  '',
  '$${#eq:energia|descripción: Energía}',
  'E=mc^2',
  '$$',
  '',
  ':::definition{#def:campo|descripción: Campo}',
  'Un campo $F$. Ver {{eq:energia|eq}}.',
  ':::',
  '',
  '![esquema](/uploads/a.svg){#img:esquema|descripción: Esquema}',
].join('\n');

const processed = preprocessLikeRenderer(original);
console.log('=== 3. El preprocesado altera longitudes y sintaxis ===');
console.log({
  originalLen: original.length,
  processedLen: processed.length,
  delta: processed.length - original.length,
  originalHasAnchorSyntax: original.includes('$${#eq:energia'),
  processedHasAnchorSyntax: processed.includes('$${#eq:energia'),
  processedHasMathFence: processed.includes('math-anchor:energia'),
  originalSectionIndex: original.indexOf('[[section:Introducción]]'),
  processedSectionIndex: processed.indexOf('[[section:Introducción]]'),
  processedHeadingIndex: processed.indexOf('## Introducción'),
});

const defs = extractDefinitionAnchors(original);
console.log('=== 4. extractDefinitionAnchors tampoco expone rangos ===');
console.log(defs.map((def) => ({
  anchorId: def.anchorId,
  keys: Object.keys(def),
  hasStart: 'start' in def,
})));

console.log('=== 5. processed preview ===');
console.log(processed);
