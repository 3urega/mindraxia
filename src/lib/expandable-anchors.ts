/**
 * Utilidades para parsear secciones expandibles en markdown
 */

import { replaceAllMapped } from './source-map';

export interface ExpandableSection {
  title: string;
  content: string; // Markdown completo
  fullMatch: string; // Match completo del markdown original
  start: number;
  end: number;
}

/**
 * Extrae todas las secciones expandibles del markdown
 * Sintaxis: :::expand{Título}...:::
 */
export function extractExpandableSections(content: string): ExpandableSection[] {
  const sections: ExpandableSection[] = [];
  
  // Regex para detectar: :::expand{Título}...:::
  const sectionRegex = /:::expand\{([^}]+)\}([\s\S]*?):::/g;
  
  let match;
  while ((match = sectionRegex.exec(content)) !== null) {
    const [, title, content] = match;
    
    sections.push({
      title: title.trim(),
      content: content.trim(),
      fullMatch: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  
  return sections;
}

/**
 * Preprocesa el markdown para convertir secciones expandibles en formato renderizable
 * Reemplaza :::expand{Título}...::: con formato especial
 */
const EXPANDABLE_REGEX = /:::expand\{([^}]+)\}([\s\S]*?):::/g;

export function preprocessExpandableSectionsMapped(content: string) {
  return replaceAllMapped(content, EXPANDABLE_REGEX, (match) => {
    const normalizedTitle = match[1].trim();
    return `\`\`\`expandable-section:${normalizedTitle}\n${match[2].trim()}\n\`\`\``;
  });
}

export function preprocessExpandableSections(content: string): string {
  return preprocessExpandableSectionsMapped(content).text;
}








