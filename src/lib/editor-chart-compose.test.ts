import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildPlotlyFenceLanguage,
  isValidChartJson,
  parseChartFence,
  parseGeogebraFence,
  parsePlotlyFenceLanguage,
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

  it('parse y build plotly con ancla', () => {
    assert.deepEqual(parsePlotlyFenceLanguage('plotly2d-anchor:mi-grafico'), {
      dimension: '2d',
      anchorId: 'mi-grafico',
    });
    assert.equal(buildPlotlyFenceLanguage('3d', 'otro'), 'plotly3d-anchor:otro');
    assert.equal(buildPlotlyFenceLanguage('2d'), 'plotly2d');
  });

  it('round-trip plotly2d-anchor vía block compose', () => {
    const source = `\`\`\`plotly2d-anchor:mi-grafico\n${PLOTLY_JSON}\n\`\`\``;
    const fields = parseEditableBlock(source, 'chart');
    assert.ok(fields);
    assert.equal(fields.anchorIdRaw, 'mi-grafico');
    const again = serializeEditableBlock(fields);
    assert.ok(again.includes('plotly2d-anchor:mi-grafico'));
    const reparsed = parseEditableBlock(again, 'chart');
    assert.ok(reparsed);
    assert.equal(reparsed.anchorIdRaw, 'mi-grafico');
  });

  it('serializa 3d con misma ancla al cambiar dimensión en chartLanguage', () => {
    const source = `\`\`\`plotly2d-anchor:x\n${PLOTLY_JSON}\n\`\`\``;
    const fields = parseEditableBlock(source, 'chart');
    assert.ok(fields);
    fields.chartLanguage = 'plotly3d';
    fields.anchorIdRaw = 'x';
    const again = serializeEditableBlock(fields);
    assert.ok(again.includes('plotly3d-anchor:x'));
  });

  it('quita sufijo anchor al serializar sin id', () => {
    const source = `\`\`\`plotly2d-anchor:x\n${PLOTLY_JSON}\n\`\`\``;
    const fields = parseEditableBlock(source, 'chart');
    assert.ok(fields);
    fields.anchorIdRaw = '';
    const again = serializeEditableBlock(fields);
    assert.ok(again.includes('```plotly2d\n'));
    assert.equal(again.includes('-anchor:'), false);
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