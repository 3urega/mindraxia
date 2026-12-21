/**
 * Resaltado visual en CodeMirror para LaTeX y sintaxis Mindraxia (solo UI; no parser nuevo).
 */

import type { Extension } from '@codemirror/state';
import { Decoration, MatchDecorator, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view';

function matcherPlugin(regexp: RegExp, className: string): Extension {
  const decoMark = Decoration.mark({ class: className });
  const matcher = new MatchDecorator({ regexp, decoration: decoMark });

  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: Parameters<typeof matcher.createDeco>[0]) {
        this.decorations = matcher.createDeco(view);
      }
      update(update: ViewUpdate) {
        this.decorations = matcher.updateDeco(update, this.decorations);
      }
    },
    { decorations: (instance) => instance.decorations }
  );
}

/** Contenedores, referencias, secciones y fences científicos. */
export const mindraxiaSyntaxHighlight = matcherPlugin(
  /:::+(?:definition|theorem|proof|expand)\b|\{\{(?:eq|img|def|thm|prf):[^}]+\}\}|\[\[(?:section|subsection):[^\]]+\]\]|```(?:plotly2d|plotly3d|geogebra)/g,
  'cm-mindraxia-anchor'
);

export const mindraxiaInlineMathHighlight = matcherPlugin(
  /(?<!\$)\$(?!\$)([^$\n]+?)\$(?!\$)/g,
  'cm-mindraxia-inline-math'
);

export const mindraxiaDisplayMathHighlight = matcherPlugin(
  /\$\$[\s\S]*?\$\$/g,
  'cm-mindraxia-display-math'
);

export const mindraxiaCmHighlights: Extension[] = [
  mindraxiaSyntaxHighlight,
  mindraxiaDisplayMathHighlight,
  mindraxiaInlineMathHighlight,
];