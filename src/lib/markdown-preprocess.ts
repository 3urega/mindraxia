/**
 * Pipeline de preprocesado compartido con MarkdownRenderer.
 * Devuelve el mismo texto que consume el renderer y el mapa hacia el Markdown original.
 */

import { preprocessAnchorsMapped } from './markdown-anchors';
import { preprocessImageAnchorsMapped } from './image-anchors';
import { preprocessDefinitionAnchorsMapped } from './definition-anchors';
import { preprocessTheoremAnchorsMapped } from './theorem-anchors';
import { preprocessProofAnchorsMapped } from './proof-anchors';
import { preprocessExpandableSectionsMapped } from './expandable-anchors';
import { preprocessSectionsMapped } from './section-anchors';
import {
  applyStepToSourceMap,
  createIdentitySourceMap,
  middleExactParts,
  replaceAllMapped,
  type MappedReplacement,
  type SourceMap,
} from './source-map';

const HIGHLIGHT_YELLOW_REGEX = /==([^=]+)==/g;
const HIGHLIGHT_PINK_REGEX = /::([^:]+)::/g;

export interface PreprocessResult {
  original: string;
  processed: string;
  map: SourceMap;
}

function applyMappedStep(
  map: SourceMap,
  result: { text: string; replacements: MappedReplacement[] }
): SourceMap {
  return applyStepToSourceMap(map, result.text, result.replacements);
}

export function preprocessMarkdownWithMap(content: string): PreprocessResult {
  let map = createIdentitySourceMap(content);

  const sections = preprocessSectionsMapped(map.processed);
  map = applyMappedStep(map, sections.first);
  map = applyMappedStep(map, sections.second);

  const equations = preprocessAnchorsMapped(map.processed);
  map = applyMappedStep(map, equations.first);
  map = applyMappedStep(map, equations.second);

  map = applyMappedStep(map, preprocessImageAnchorsMapped(map.processed));

  const definitions = preprocessDefinitionAnchorsMapped(map.processed);
  map = applyMappedStep(map, definitions.first);
  map = applyMappedStep(map, definitions.second);

  const theorems = preprocessTheoremAnchorsMapped(map.processed);
  map = applyMappedStep(map, theorems.first);
  map = applyMappedStep(map, theorems.second);

  const proofs = preprocessProofAnchorsMapped(map.processed);
  map = applyMappedStep(map, proofs.first);
  map = applyMappedStep(map, proofs.second);

  map = applyMappedStep(map, preprocessExpandableSectionsMapped(map.processed));

  map = applyMappedStep(
    map,
    replaceAllMapped(map.processed, HIGHLIGHT_YELLOW_REGEX, (match) =>
      middleExactParts(match, 1, '{{HIGHLIGHT_YELLOW_START}}', '{{HIGHLIGHT_YELLOW_END}}')
    )
  );
  map = applyMappedStep(
    map,
    replaceAllMapped(map.processed, HIGHLIGHT_PINK_REGEX, (match) =>
      middleExactParts(match, 1, '{{HIGHLIGHT_PINK_START}}', '{{HIGHLIGHT_PINK_END}}')
    )
  );

  return {
    original: content,
    processed: map.processed,
    map,
  };
}

export function preprocessMarkdown(content: string): string {
  return preprocessMarkdownWithMap(content).processed;
}
