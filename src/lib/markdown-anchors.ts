/**
 * Utilidades para parsear anclas y referencias de ecuaciones en markdown
 */

import { fenceBodyParts, replaceAllMapped } from './source-map';

export interface EquationAnchor {
  anchorId: string;
  description?: string;
  equation: string; // LaTeX completo incluyendo $$
  fullMatch: string; // Match completo del markdown original
  start: number; // Offset inclusive en el Markdown original
  end: number; // Offset exclusive en el Markdown original
}

export interface EquationReference {
  postSlug?: string; // Si no existe, es referencia al mismo post
  anchorId: string;
  linkText: string;
  embed?: boolean; // Si es true, mostrar contenido completo en lugar de solo enlace
  fullMatch: string;
  start: number;
  end: number;
}

/**
 * Normaliza un anchorId para que coincida con el usado al guardar ecuaciones.
 * Así las referencias {{eq:slug/n primeros naturales|texto}} resuelven aunque el id guardado sea "n-primeros-naturales".
 */
export function normalizeAnchorId(anchorId: string): string {
  return anchorId
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

/**
 * Extrae todas las anclas de ecuaciones del markdown
 * Sintaxis: $${#eq:anchor-id|descripción: texto}...$$
 */
export function extractAnchors(content: string): EquationAnchor[] {
  const anchors: EquationAnchor[] = [];
  
  // Regex para detectar: $${#eq:id|descripción: texto}...$$
  // También soporta: $${#eq:id}...$$ (sin descripción)
  // El ID ahora puede contener espacios y otros caracteres, que se normalizarán
  const anchorRegex = /\$\$\{#eq:([^}|]+)(?:\|descripción:\s*([^}]+))?\}([\s\S]*?)\$\$/g;
  
  let match;
  while ((match = anchorRegex.exec(content)) !== null) {
    const [, rawAnchorId, description, equation] = match;
    const anchorId = normalizeAnchorId(rawAnchorId);
    
    anchors.push({
      anchorId: anchorId,
      description: description?.trim(),
      equation: equation.trim(),
      fullMatch: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  
  return anchors;
}

/**
 * Extrae todas las referencias a ecuaciones del markdown
 * Sintaxis: {{eq:post-slug/anchor-id|texto|embed}} o {{eq:anchor-id|texto}}
 */
export function extractReferences(content: string): EquationReference[] {
  const references: EquationReference[] = [];
  
  // Regex para detectar: {{eq:slug/anchor|texto|embed}} o {{eq:anchor|texto}}
  // El tercer parámetro es opcional y puede ser "embed" o cualquier otro flag
  const referenceRegex = /\{\{eq:([^}|]+)\|([^}|]+)(?:\|([^}]+))?\}\}/g;
  
  let match;
  while ((match = referenceRegex.exec(content)) !== null) {
    const [, path, linkText, flag] = match;
    const parts = path.split('/');
    const embed = flag?.trim().toLowerCase() === 'embed';
    
    if (parts.length === 2) {
      // Referencia a otro post: {{eq:post-slug/anchor-id|texto|embed}}
      references.push({
        postSlug: parts[0].trim(),
        anchorId: parts[1].trim(),
        linkText: linkText.trim(),
        embed: embed,
        fullMatch: match[0],
        start: match.index,
        end: match.index + match[0].length,
      });
    } else {
      // Referencia al mismo post: {{eq:anchor-id|texto|embed}}
      references.push({
        anchorId: path.trim(),
        linkText: linkText.trim(),
        embed: embed,
        fullMatch: match[0],
        start: match.index,
        end: match.index + match[0].length,
      });
    }
  }
  
  return references;
}

const EQUATION_ANCHOR_WITH_DESC_REGEX = /\$\$\{#eq:([^}|]+)(?:\|descripción:[^}]+)\}([\s\S]*?)\$\$/g;
const EQUATION_ANCHOR_REGEX = /\$\$\{#eq:([^}|]+)\}([\s\S]*?)\$\$/g;

function renderEquationAnchor(match: RegExpExecArray) {
  const anchorId = normalizeAnchorId(match[1]);
  const body = (match[2] ?? '').trim();
  const prefix = `\`\`\`math-anchor:${anchorId}\n`;
  const suffix = `\n\`\`\``;
  return { text: prefix + body + suffix, parts: fenceBodyParts(match, 2, prefix, body, suffix) };
}

export function preprocessAnchorsMapped(content: string) {
  const withDesc = replaceAllMapped(content, EQUATION_ANCHOR_WITH_DESC_REGEX, renderEquationAnchor);
  const withoutDesc = replaceAllMapped(withDesc.text, EQUATION_ANCHOR_REGEX, renderEquationAnchor);
  return { first: withDesc, second: withoutDesc, text: withoutDesc.text };
}

/**
 * Preprocesa el markdown para convertir ecuaciones con anclas en formato renderizable
 * Reemplaza $${#eq:id|desc}...$$ con formato especial que mantiene el código pero marca la ancla
 */
export function preprocessAnchors(content: string): string {
  return preprocessAnchorsMapped(content).text;
}

/**
 * Preprocesa el markdown para convertir referencias en placeholders
 * que luego serán reemplazados por componentes React
 */
export function preprocessReferences(content: string): string {
  // Las referencias se procesarán en el componente, aquí solo las marcamos
  return content;
}

/**
 * Genera el ID HTML para un anchor
 */
export function getAnchorHtmlId(anchorId: string): string {
  return `eq-${anchorId}`;
}

/**
 * Genera la URL para una referencia a una ecuación.
 * Normaliza el anchorId para que el hash coincida con el id del elemento en el post destino.
 */
export function getEquationReferenceUrl(
  anchorId: string,
  postSlug?: string,
  currentSlug?: string
): string {
  const slug = postSlug || currentSlug;
  if (!slug) {
    return '#';
  }
  const normalized = normalizeAnchorId(anchorId);
  return `/blog/${slug}#${getAnchorHtmlId(normalized)}`;
}

