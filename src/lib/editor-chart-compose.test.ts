import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isValidChartJson,
  parseChartFence,
  parseGeogebraFence,
  serializeChartFence,
} from './editor-chart-compose';
import { parseEditableBlock, serializeEditableBlock } from './editor-block-compose';

const PLOTLY_JSON = `{
  "data": [{ "x": [1, 2], "y": [1, 2], "type": "scatter" }],
  "layout": { "title": "Demo" }
}`;

describe('editor-chart-compose', () => {
  it('round-trip plotly2d', () => {
    const source = `\`\`\`plotly2d\n${PLOTLY_JSON}\n\`\`\``;
    const fields = parseEditableBlock(source, 'chart');
    assert.ok(fields);
    assert.equal(fields.kind, 'chart');
    assert.equal(fields.chartLanguage, 'plotly2d');
    const again = serializeEditableBlock(fields);
    const reparsed = parseEditableBlock(again, 'chart');
    assert.ok(reparsed);
    assert.equal(reparsed.body.trim(), PLOTLY_JSON.trim());
  });

  it('valida JSON plotly', () => {
    assert.equal(isValidChartJson(PLOTLY_JSON), true);
    assert.equal(isValidChartJson('{'), false);
  });

  it('round-trip geogebra:id', () => {
    const source = '```geogebra:abc123\n```';
    assert.ok(parseGeogebraFence(source));
    const fields = parseEditableBlock(source, 'geogebra');
    assert.ok(fields);
    assert.equal(fields.kind, 'geogebra');
    assert.equal(fields.geogebraMaterialId, 'abc123');
    const again = serializeEditableBlock(fields);
    assert.ok(again.includes('geogebra:abc123'));
  });
});