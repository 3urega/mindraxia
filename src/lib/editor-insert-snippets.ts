/**
 * Plantillas de inserción para el editor visual (texto Markdown crudo).
 */

export type InsertSnippetGroupId = 'structure' | 'entities' | 'math' | 'charts' | 'media';

export type InsertSnippetActionKind = 'snippet' | 'openReferences' | 'openImageUpload';

export interface InsertSnippetAction {
  id: string;
  group: InsertSnippetGroupId;
  kind: InsertSnippetActionKind;
  label: string;
  description: string;
  snippet?: string;
  openEditAfter?: boolean;
}

export const INSERT_SNIPPET_GROUP_LABELS: Record<InsertSnippetGroupId, string> = {
  structure: 'Estructura',
  entities: 'Entidades',
  math: 'Matemáticas',
  charts: 'Gráficos',
  media: 'Imágenes y referencias',
};

const GROUP_ORDER: InsertSnippetGroupId[] = [
  'structure',
  'entities',
  'math',
  'charts',
  'media',
];

const PLOTLY_2D_SNIPPET = `\`\`\`plotly2d
{
  "data": [{
    "type": "scatter",
    "mode": "lines+markers",
    "x": [1, 2, 3, 4, 5],
    "y": [1, 4, 9, 16, 25],
    "line": {
      "color": "red",
      "width": 2
    },
    "marker": {
      "size": 5,
      "color": "red"
    }
  }],
  "layout": {
    "xaxis": {"title": "X"},
    "yaxis": {"title": "Y"},
    "title": "Gráfico 2D"
  }
}
\`\`\`
`;

const PLOTLY_2D_ANCHOR_SNIPPET = PLOTLY_2D_SNIPPET.replace(
  '```plotly2d',
  '```plotly2d-anchor:grafico-ejemplo'
);

const PLOTLY_3D_SNIPPET = `\`\`\`plotly3d
{
  "data": [{
    "type": "scatter3d",
    "mode": "markers",
    "x": [1, 2, 3],
    "y": [1, 2, 3],
    "z": [1, 2, 3],
    "marker": {
      "size": 5,
      "color": "red"
    }
  }],
  "layout": {
    "scene": {
      "xaxis": {"title": "X"},
      "yaxis": {"title": "Y"},
      "zaxis": {"title": "Z"}
    },
    "title": "Gráfico 3D"
  }
}
\`\`\`
`;

const PLOTLY_3D_ANCHOR_SNIPPET = PLOTLY_3D_SNIPPET.replace(
  '```plotly3d',
  '```plotly3d-anchor:grafico-ejemplo'
);

const GEOGEBRA_SNIPPET = '```geogebra:XXXXX\n```';

export const INSERT_SNIPPET_ACTIONS: InsertSnippetAction[] = [
  {
    id: 'paragraph',
    group: 'structure',
    kind: 'snippet',
    label: 'Párrafo',
    description: 'Nuevo párrafo de texto',
    snippet: 'Escribe aquí.',
    openEditAfter: false,
  },
  {
    id: 'section',
    group: 'structure',
    kind: 'snippet',
    label: 'Sección',
    description: 'Marcador [[section:…]]',
    snippet: '[[section:Nueva sección]]',
    openEditAfter: true,
  },
  {
    id: 'subsection',
    group: 'structure',
    kind: 'snippet',
    label: 'Subsección',
    description: 'Marcador [[subsection:…]]',
    snippet: '[[subsection:Nueva subsección]]',
    openEditAfter: true,
  },
  {
    id: 'heading2',
    group: 'structure',
    kind: 'snippet',
    label: 'Título ATX',
    description: 'Encabezado ##',
    snippet: '## Título',
    openEditAfter: true,
  },
  {
    id: 'codeFence',
    group: 'structure',
    kind: 'snippet',
    label: 'Bloque de código',
    description: 'Fence vacío',
    snippet: '```\n\n```',
    openEditAfter: false,
  },
  {
    id: 'expand',
    group: 'structure',
    kind: 'snippet',
    label: 'Expandible',
    description: 'Plantilla :::expand',
    snippet: ':::expand{Título expandible}\nContenido oculto hasta expandir.\n:::',
    openEditAfter: true,
  },
  {
    id: 'definition',
    group: 'entities',
    kind: 'snippet',
    label: 'Definición',
    description: ':::definition con ancla',
    snippet:
      ':::definition{#def:nueva|descripción: …}\nContenido de la definición.\n:::',
    openEditAfter: true,
  },
  {
    id: 'theorem',
    group: 'entities',
    kind: 'snippet',
    label: 'Teorema',
    description: ':::theorem con ancla',
    snippet: ':::theorem{#thm:nuevo|descripción: …}\nEnunciado del teorema.\n:::',
    openEditAfter: true,
  },
  {
    id: 'proof',
    group: 'entities',
    kind: 'snippet',
    label: 'Demostración',
    description: ':::proof con ancla',
    snippet:
      ':::proof{#prf:nueva|descripción: …}\nPasos de la demostración.\n:::',
    openEditAfter: true,
  },
  {
    id: 'mathInline',
    group: 'math',
    kind: 'snippet',
    label: 'Fórmula inline',
    description: 'Texto con $…$',
    snippet: '$ $',
    openEditAfter: false,
  },
  {
    id: 'mathBlock',
    group: 'math',
    kind: 'snippet',
    label: 'Fórmula en bloque',
    description: 'Display $$…$$',
    snippet: '$$\n\n$$',
    openEditAfter: false,
  },
  {
    id: 'equationAnchor',
    group: 'math',
    kind: 'snippet',
    label: 'Ecuación referenciable',
    description: 'Ancla #eq con descripción',
    snippet: '$${#eq:|descripción: }\nE = mc^2\n$$',
    openEditAfter: true,
  },
  {
    id: 'fraction',
    group: 'math',
    kind: 'snippet',
    label: 'Fracción',
    description: 'Bloque con \\frac',
    snippet: '$$\n\\frac{a}{b}\n$$',
    openEditAfter: false,
  },
  {
    id: 'integral',
    group: 'math',
    kind: 'snippet',
    label: 'Integral',
    description: 'Integral definida',
    snippet: '$$\n\\int_{a}^{b} f(x) \\, dx\n$$',
    openEditAfter: false,
  },
  {
    id: 'summation',
    group: 'math',
    kind: 'snippet',
    label: 'Sumatoria',
    description: 'Suma con índices',
    snippet: '$$\n\\sum_{i=1}^{n} a_i = a_1 + a_2 + \\cdots + a_n\n$$',
    openEditAfter: false,
  },
  {
    id: 'matrix',
    group: 'math',
    kind: 'snippet',
    label: 'Matriz',
    description: 'pmatrix 2×2',
    snippet: '$$\n\\begin{pmatrix}\na & b \\\\\nc & d\n\\end{pmatrix}\n$$',
    openEditAfter: false,
  },
  {
    id: 'align',
    group: 'math',
    kind: 'snippet',
    label: 'Ecuaciones alineadas',
    description: 'Entorno align',
    snippet:
      '$$\n\\begin{align}\nf(x) &= x^2 + 2x + 1 \\\\\ng(x) &= \\frac{1}{x}\n\\end{align}\n$$',
    openEditAfter: false,
  },
  {
    id: 'cases',
    group: 'math',
    kind: 'snippet',
    label: 'Función a trozos',
    description: 'Entorno cases',
    snippet:
      '$$\nf(x) = \\begin{cases}\n  x^2 & \\text{si } x \\geq 0 \\\\\n  -x & \\text{si } x < 0\n\\end{cases}\n$$',
    openEditAfter: false,
  },
  {
    id: 'equationTagged',
    group: 'math',
    kind: 'snippet',
    label: 'Ecuación numerada',
    description: 'Display con \\tag',
    snippet: '$$\nE = mc^2 \\tag{1}\n$$',
    openEditAfter: false,
  },
  {
    id: 'limit',
    group: 'math',
    kind: 'snippet',
    label: 'Límite',
    description: 'Límite de cociente',
    snippet: '$$\n\\lim\\limits_{x \\to a} \\frac{f(x)}{g(x)}\n$$',
    openEditAfter: false,
  },
  {
    id: 'derivative',
    group: 'math',
    kind: 'snippet',
    label: 'Derivada',
    description: 'd/dx',
    snippet: '$$\n\\frac{d}{dx}f(x)\n$$',
    openEditAfter: false,
  },
  {
    id: 'sqrt',
    group: 'math',
    kind: 'snippet',
    label: 'Raíz cuadrada',
    description: 'Sqrt',
    snippet: '$$\n\\sqrt{x}\n$$',
    openEditAfter: false,
  },
  {
    id: 'power',
    group: 'math',
    kind: 'snippet',
    label: 'Potencia',
    description: 'x^n',
    snippet: '$$\nx^{n}\n$$',
    openEditAfter: false,
  },
  {
    id: 'log',
    group: 'math',
    kind: 'snippet',
    label: 'Logaritmo',
    description: 'log(x)',
    snippet: '$$\n\\log(x)\n$$',
    openEditAfter: false,
  },
  {
    id: 'exp',
    group: 'math',
    kind: 'snippet',
    label: 'Exponencial',
    description: 'e^x',
    snippet: '$$\ne^{x}\n$$',
    openEditAfter: false,
  },
  {
    id: 'product',
    group: 'math',
    kind: 'snippet',
    label: 'Productoria',
    description: 'Prod con índices',
    snippet: '$$\n\\prod_{i=1}^{n} a_i\n$$',
    openEditAfter: false,
  },
  {
    id: 'plotly2d',
    group: 'charts',
    kind: 'snippet',
    label: 'Plotly 2D',
    description: 'Gráfico scatter/líneas',
    snippet: PLOTLY_2D_SNIPPET,
    openEditAfter: true,
  },
  {
    id: 'plotly3d',
    group: 'charts',
    kind: 'snippet',
    label: 'Plotly 3D',
    description: 'Scatter 3D básico',
    snippet: PLOTLY_3D_SNIPPET,
    openEditAfter: true,
  },
  {
    id: 'plotly2dAnchor',
    group: 'charts',
    kind: 'snippet',
    label: 'Plotly 2D con ancla',
    description: 'Gráfico referenciable en el post',
    snippet: PLOTLY_2D_ANCHOR_SNIPPET,
    openEditAfter: true,
  },
  {
    id: 'plotly3dAnchor',
    group: 'charts',
    kind: 'snippet',
    label: 'Plotly 3D con ancla',
    description: 'Scatter 3D referenciable',
    snippet: PLOTLY_3D_ANCHOR_SNIPPET,
    openEditAfter: true,
  },
  {
    id: 'geogebra',
    group: 'charts',
    kind: 'snippet',
    label: 'GeoGebra',
    description: 'Material ID en fence',
    snippet: GEOGEBRA_SNIPPET,
    openEditAfter: true,
  },
  {
    id: 'imageAnchor',
    group: 'media',
    kind: 'snippet',
    label: 'Imagen con ancla',
    description: 'Plantilla ![…]{#img:…}',
    snippet: '![texto alternativo](url-de-la-imagen){#img:|descripción: }',
    openEditAfter: true,
  },
  {
    id: 'imageUpload',
    group: 'media',
    kind: 'openImageUpload',
    label: 'Subir imagen…',
    description: 'Sube a este post y crea el bloque',
  },
  {
    id: 'openReferences',
    group: 'media',
    kind: 'openReferences',
    label: 'Insertar referencia…',
    description: 'Ecuación, definición, teorema o imagen',
  },
];

export interface InsertSnippetGroup {
  id: InsertSnippetGroupId;
  label: string;
  actions: InsertSnippetAction[];
}

export function getGroupedInsertSnippetActions(): InsertSnippetGroup[] {
  return GROUP_ORDER.map((id) => ({
    id,
    label: INSERT_SNIPPET_GROUP_LABELS[id],
    actions: INSERT_SNIPPET_ACTIONS.filter((action) => action.group === id),
  })).filter((group) => group.actions.length > 0);
}

const SLASH_SEARCH_ALIASES: Record<string, string[]> = {
  definition: ['def', 'definicion', 'definición'],
  theorem: ['thm', 'teorema'],
  proof: ['prf', 'demostracion', 'demostración', 'demo'],
  equationAnchor: ['eq', 'ecuacion', 'ecuación', 'ancla'],
  openReferences: ['referencia', 'ref', 'enlace'],
  imageUpload: ['imagen', 'subir', 'upload'],
  expand: ['desplegable', 'expand'],
  plotly2d: ['grafico', 'gráfico', 'plot'],
  plotly2dAnchor: ['grafico-ancla', 'plotly-ancla', 'ancla'],
  plotly3dAnchor: ['grafico-3d-ancla', 'plotly3d-ancla'],
  geogebra: ['geo'],
};

export interface SlashMenuItem extends InsertSnippetAction {
  searchText: string;
}

export function getSlashMenuActions(): SlashMenuItem[] {
  return INSERT_SNIPPET_ACTIONS.map((action) => {
    const aliases = SLASH_SEARCH_ALIASES[action.id] ?? [];
    const searchText = [action.id, action.label, action.description, ...aliases]
      .join(' ')
      .toLowerCase();
    return { ...action, searchText };
  });
}

export function filterSlashMenuActions(query: string): SlashMenuItem[] {
  const items = getSlashMenuActions();
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    (item) =>
      item.searchText.includes(q) ||
      item.id.toLowerCase().includes(q) ||
      q.split(/\s+/).every((token) => item.searchText.includes(token))
  );
}