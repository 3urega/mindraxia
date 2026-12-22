import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildImageAnchorMarkdown, buildReferenceSnippet } from './reference-insert';

describe('reference-insert', () => {
  it('referencia al mismo post sin slug en la ruta', () => {
    const snippet = buildReferenceSnippet({
      refType: 'eq',
      targetAnchorId: 'fuerza',
      postSlug: 'mecanica',
      currentPostSlug: 'mecanica',
    });
    assert.equal(snippet, '{{eq:fuerza|texto del enlace}}');
  });

  it('referencia a otro post incluye slug', () => {
    const snippet = buildReferenceSnippet({
      refType: 'thm',
      targetAnchorId: 'unicidad',
      postSlug: 'otro-post',
      currentPostSlug: 'mecanica',
    });
    assert.equal(snippet, '{{thm:otro-post/unicidad|texto del enlace}}');
  });

  it('soporta embed', () => {
    const snippet = buildReferenceSnippet({
      refType: 'def',
      targetAnchorId: 'limite',
      postSlug: 'calculo',
      currentPostSlug: 'calculo',
      embed: true,
    });
    assert.equal(snippet, '{{def:limite|texto del enlace|embed}}');
  });

  it('imagen con ancla y descripción', () => {
    const md = buildImageAnchorMarkdown('/uploads/x.svg', 'diagrama', 'fig-1', 'Esquema');
    assert.equal(md, '![diagrama](/uploads/x.svg){#img:fig-1|descripción: Esquema}');
  });
});