/**
 * Construcción de referencias {{eq|def|…}} para inserción desde el editor visual.
 */

import { serializeReference, type ReferenceType } from './editor-reference-compose';

export interface BuildReferenceSnippetParams {
  refType: ReferenceType;
  targetAnchorId: string;
  postSlug: string;
  currentPostSlug?: string;
  embed?: boolean;
  linkText?: string;
}

export function buildReferenceSnippet(params: BuildReferenceSnippetParams): string {
  const samePost =
    !params.currentPostSlug ||
    params.currentPostSlug === params.postSlug ||
    params.postSlug === params.currentPostSlug;

  return serializeReference({
    refType: params.refType,
    targetAnchorId: params.targetAnchorId,
    postSlug: samePost ? undefined : params.postSlug,
    linkText: params.linkText ?? 'texto del enlace',
    embed: params.embed ?? false,
  });
}

export function buildImageAnchorMarkdown(
  url: string,
  alt: string,
  anchorId?: string,
  description?: string
): string {
  if (anchorId) {
    if (description) {
      return `![${alt}](${url}){#img:${anchorId}|descripción: ${description}}`;
    }
    return `![${alt}](${url}){#img:${anchorId}}`;
  }
  return `![${alt}](${url})`;
}