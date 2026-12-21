/**
 * Parse y serialización de bloques Plotly y GeoGebra para edición contextual.
 */

const FENCE_REGEX = /^```([^\n`]+)\r?\n([\s\S]*?)^```$/m;

export function parseChartFence(source: string): { language: string; body: string } | null {
  const trimmed = source.trim();
  const match = FENCE_REGEX.exec(trimmed);
  if (!match) return null;
  const language = match[1].trim();
  if (!/^plotly2d(?:-anchor:.+)?$/.test(language) && !/^plotly3d(?:-anchor:.+)?$/.test(language)) {
    return null;
  }
  return { language, body: match[2] };
}

export function serializeChartFence(fields: { chartLanguage: string; body: string }): string {
  const lang = fields.chartLanguage.trim();
  const body = fields.body;
  return body.trim() ? `\`\`\`${lang}\n${body}\n\`\`\`` : `\`\`\`${lang}\n\`\`\``;
}

export function parseGeogebraFence(source: string): { language: string; body: string } | null {
  const trimmed = source.trim();
  const match = FENCE_REGEX.exec(trimmed);
  if (!match) return null;
  const language = match[1].trim();
  if (language !== 'geogebra' && !language.startsWith('geogebra:')) return null;
  return { language, body: match[2] };
}

export function serializeGeogebraFence(fields: {
  chartLanguage: string;
  body: string;
}): string {
  const lang = fields.chartLanguage.trim();
  const body = fields.body.trim();
  if (lang.startsWith('geogebra:')) {
    return body ? `\`\`\`${lang}\n${body}\n\`\`\`` : `\`\`\`${lang}\n\`\`\``;
  }
  return body ? `\`\`\`geogebra\n${body}\n\`\`\`` : `\`\`\`geogebra\n\`\`\``;
}

export function resolveGeogebraMaterialId(language: string, body: string): string {
  if (language.startsWith('geogebra:')) {
    return language.slice('geogebra:'.length).trim();
  }
  return body.trim().split(/[\s\n]/)[0]?.trim() ?? '';
}

export function isValidChartJson(body: string): boolean {
  try {
    const parsed = JSON.parse(body.trim());
    return Boolean(parsed && (parsed.data || parsed.layout));
  } catch {
    return false;
  }
}