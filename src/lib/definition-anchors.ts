/**
 * Utilidades para parsear anclas y referencias de definiciones en markdown
 */

import { fenceBodyParts, replaceAllMapped } from './source-map';

export interface DefinitionAnchor {
  anchorId: string;
  description?: string;
  content: string; // Markdown completo
  fullMatch: string; // Match completo del markdown original
  start: number;
  end: number;
}

export interface DefinitionReference {
  postSlug?: string; // Si no existe, es referencia al mismo post
  anchorId: string;
  linkText: string;
  embed?: boolean; // Si es true, mostrar contenido completo en lugar de solo enlace
  fullMatch: string;
  start: number;
  end: number;
}

/**
 * Extrae todas las anclas de definiciones del markdown
 * Sintaxis: :::definition{#def:anchor-id|descripción: texto}...:::
 */
export function extractDefinitionAnchors(content: string): DefinitionAnchor[] {
  const anchors: DefinitionAnchor[] = [];
  
  // Regex para detectar: :::definition{#def:id|descripción: texto}...:::
  // También soporta: :::definition{#def:id}...::: (sin descripción)
  // Acepta IDs con espacios, mayúsculas, etc. (se normalizarán después)
  const anchorRegex = /:::definition\{#def:([^}|]+)(?:\|descripción:\s*([^}]+))?\}([\s\S]*?):::/g;
  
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
 * Extrae todas las referencias a definiciones del markdown
 * Sintaxis: {{def:post-slug/anchor-id|texto|embed}} o {{def:anchor-id|texto}}
 */
export function extractDefinitionReferences(content: string): DefinitionReference[] {
  const references: DefinitionReference[] = [];
  
  // Regex para detectar: {{def:slug/anchor|texto|embed}} o {{def:anchor|texto}}
  const referenceRegex = /\{\{def:([^}|]+)\|([^}|]+)(?:\|([^}]+))?\}\}/g;
  
  let match;
  while ((match = referenceRegex.exec(content)) !== null) {
    const [, path, linkText, flag] = match;
    const parts = path.split('/');
    const embed = flag?.trim().toLowerCase() === 'embed';
    
    if (parts.length === 2) {
      // Referencia a otro post: {{def:post-slug/anchor-id|texto|embed}}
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
      // Referencia al mismo post: {{def:anchor-id|texto|embed}}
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
 * Preprocesa el markdown para convertir definiciones con anclas en formato renderizable
 * Reemplaza :::definition{#def:id|desc}...::: con formato especial
 */
const DEFINITION_ANCHOR_WITH_DESC_REGEX = /:::definition\{#def:([^}|]+)(?:\|descripción:[^}]+)\}([\s\S]*?):::/g;
const DEFINITION_ANCHOR_REGEX = /:::definition\{#def:([^}|]+)\}([\s\S]*?):::/g;

function renderDefinitionAnchor(match: RegExpExecArray) {
  const normalizedAnchorId = match[1].trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const body = (match[2] ?? '').trim();
  const prefix = `\`\`\`definition-anchor:${normalizedAnchorId}\n`;
  const suffix = `\n\`\`\``;
  return { text: prefix + body + suffix, parts: fenceBodyParts(match, 2, prefix, body, suffix) };
}

export function preprocessDefinitionAnchorsMapped(content: string) {
  const withDesc = replaceAllMapped(content, DEFINITION_ANCHOR_WITH_DESC_REGEX, renderDefinitionAnchor);
  const withoutDesc = replaceAllMapped(withDesc.text, DEFINITION_ANCHOR_REGEX, renderDefinitionAnchor);
  return { first: withDesc, second: withoutDesc, text: withoutDesc.text };
}

export function preprocessDefinitionAnchors(content: string): string {
  return preprocessDefinitionAnchorsMapped(content).text;
}

/**
 * Genera el ID HTML para un anchor de definición
 */
export function getDefinitionHtmlId(anchorId: string): string {
  return `def-${anchorId}`;
}

/**
 * Genera la URL para una referencia a una definición
 */
export function getDefinitionReferenceUrl(
  anchorId: string,
  postSlug?: string,
  currentSlug?: string
): string {
  const slug = postSlug || currentSlug;
  if (!slug) {
    return '#';
  }
  return `/blog/${slug}#${getDefinitionHtmlId(anchorId)}`;
}

