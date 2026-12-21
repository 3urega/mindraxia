import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildEditorAnchorBlockIds, canAttachDomBlockMarker } from './editor-selection';

describe('editor-selection', () => {
  it('mapea anclas del modelo a ids de bloque', () => {
    const map = buildEditorAnchorBlockIds([
      { id: 'equation:uno', type: 'equation', anchorId: 'uno' },
      { id: 'definition:campo', type: 'definition', anchorId: 'campo' },
      { id: 'section:section-intro', type: 'section', anchorId: 'section-intro' },
    ]);
    assert.equal(map.eq.uno, 'equation:uno');
    assert.equal(map.def.campo, 'definition:campo');
    assert.equal(map.section['section-intro'], 'section:section-intro');
  });

  it('no marca DOM en contenedores ni secciones (hosts canónicos en anclas/headings)', () => {
    assert.equal(canAttachDomBlockMarker({ type: 'paragraph' }), true);
    assert.equal(canAttachDomBlockMarker({ type: 'equation' }), true);
    assert.equal(canAttachDomBlockMarker({ type: 'definition' }), false);
    assert.equal(canAttachDomBlockMarker({ type: 'section' }), false);
  });
});