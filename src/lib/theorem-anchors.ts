/**
 * Utilidades para parsear anclas y referencias de teoremas en markdown
 */

import { fenceBodyParts, replaceAllMapped } from './source-map';

export interface TheoremAnchor {
  anchorId: string;
  description?: string;
  content: string; // Markdown completo
  fullMatch: string; // Match completo del markdown original
  start: number;
  end: number;
}

export interface TheoremReference {
  postSlug?: string; // Si no existe, es referencia al mismo post
  anchorId: string;
  linkText: string;
  embed?: boolean; // Si es true, mostrar contenido completo en lugar de solo enlace
  fullMatch: string;
  start: number;
  end: number;
}

/**
 * Extrae todas las anclas de teoremas del markdown
 * Sintaxis: :::theorem{#thm:anchor-id|descripción: texto}...:::
 */
export function extractTheoremAnchors(content: string): TheoremAnchor[] {
  const anchors: TheoremAnchor[] = [];
  
  // Regex para detectar: :::theorem{#thm:id|descripción: texto}...:::
  // También soporta: :::theorem{#thm:id}...::: (sin descripción)
  // Acepta IDs con espacios, mayúsculas, etc. (se normalizarán después)
  const anchorRegex = /:::theorem\{#thm:([^}|]+)(?:\|descripción:\s*([^}]+))?\}([\s\S]*?):::/g;
  
  let match;
  while ((match = anchorRegex.exec(content)) !== null) {
    const [, anchorId, description, content] = match;
    
    // Normalizar el anchorId: convertir a minúsculas y reemplazar espacios con guiones
    const normalizedAnchorId = anchorId.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    
    anchors.push({
      anchorId: normalizedAnchorId,
      description: description?.trim(),
      content: content.trim(),
      fullMatch: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  
  return anchors;
}

/**
 * Extrae todas las referencias a teoremas del markdown
 * Sintaxis: {{thm:post-slug/anchor-id|texto|embed}} o {{thm:anchor-id|texto}}
 */
export function extractTheoremReferences(content: string): TheoremReference[] {
  const references: TheoremReference[] = [];
  
  // Regex para detectar: {{thm:slug/anchor|texto|embed}} o {{thm:anchor|texto}}
  const referenceRegex = /\{\{thm:([^}|]+)\|([^}|]+)(?:\|([^}]+))?\}\}/g;
  
  let match;
  while ((match = referenceRegex.exec(content)) !== null) {
    const [, path, linkText, flag] = match;
    const parts = path.split('/');
    const embed = flag?.trim().toLowerCase() === 'embed';
    
    if (parts.length === 2) {
      // Referencia a otro post: {{thm:post-slug/anchor-id|texto|embed}}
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
      // Referencia al mismo post: {{thm:anchor-id|texto|embed}}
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

/**
 * Preprocesa el markdown para convertir teoremas con anclas en formato renderizable
 * Reemplaza :::theorem{#thm:id|desc}...::: con formato especial
 */
const THEOREM_ANCHOR_WITH_DESC_REGEX = /:::theorem\{#thm:([^}|]+)(?:\|descripción:[^}]+)\}([\s\S]*?):::/g;
const THEOREM_ANCHOR_REGEX = /:::theorem\{#thm:([^}|]+)\}([\s\S]*?):::/g;

function renderTheoremAnchor(match: RegExpExecArray) {
  const normalizedAnchorId = match[1].trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const body = (match[2] ?? '').trim();
  const prefix = `\`\`\`theorem-anchor:${normalizedAnchorId}\n`;
  const suffix = `\n\`\`\``;
  return { text: prefix + body + suffix, parts: fenceBodyParts(match, 2, prefix, body, suffix) };
}

export function preprocessTheoremAnchorsMapped(content: string) {
  const withDesc = replaceAllMapped(content, THEOREM_ANCHOR_WITH_DESC_REGEX, renderTheoremAnchor);
  const withoutDesc = replaceAllMapped(withDesc.text, THEOREM_ANCHOR_REGEX, renderTheoremAnchor);
  return { first: withDesc, second: withoutDesc, text: withoutDesc.text };
}

export function preprocessTheoremAnchors(content: string): string {
  return preprocessTheoremAnchorsMapped(content).text;
}

/**
 * Genera el ID HTML para un anchor de teorema
 */
export function getTheoremHtmlId(anchorId: string): string {
  return `thm-${anchorId}`;
}

/**
 * Genera la URL para una referencia a un teorema
 */
export function getTheoremReferenceUrl(
  anchorId: string,
  postSlug?: string,
  currentSlug?: string
): string {
  const slug = postSlug || currentSlug;
  if (!slug) {
    return '#';
  }
  return `/blog/${slug}#${getTheoremHtmlId(anchorId)}`;
}

