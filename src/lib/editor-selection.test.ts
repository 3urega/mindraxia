import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildEditorAnchorBlockIds } from './editor-selection';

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
});