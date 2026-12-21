import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  anchorIdChanged,
  parseEditableBlock,
  serializeEditableBlock,
} from './editor-block-compose';

describe('editor-block-compose', () => {
  it('round-trip definición con descripción y cuerpo', () => {
    const source =
      ':::definition{#def:contacto|descripción: Orden}\nSea $n$ un entero.\n$$\nx^2\n$$\n:::';
    const fields = parseEditableBlock(source, 'definition');
    assert.ok(fields);
    assert.equal(fields.kind, 'definition');
    assert.equal(fields.anchorIdRaw, 'contacto');
    assert.equal(fields.description, 'Orden');
    assert.match(fields.body, /\$\$/);
    const again = serializeEditableBlock(fields);
    const reparsed = parseEditableBlock(again, 'definition');
    assert.ok(reparsed);
    assert.equal(normalize(reparsed), normalize(fields!));
  });

  it('round-trip teorema con id con espacios (estilo Taylor)', () => {
    const source =
      ':::theorem{#thm:Polinomio de Taylor|descripción: Polinomio de Taylor de orden n}\nSea $f$.\n:::';
    const fields = parseEditableBlock(source, 'theorem');
    assert.ok(fields);
    assert.equal(fields.anchorIdRaw, 'Polinomio de Taylor');
    const again = serializeEditableBlock(fields);
    assert.ok(again.includes('#thm:Polinomio de Taylor'));
    assert.ok(again.includes('Sea $f$'));
  });

  it('round-trip ecuación ancla', () => {
    const source = '$${#eq:prueba|descripción: demo}\ne^{x}\n$$';
    const fields = parseEditableBlock(source, 'equation');
    assert.ok(fields);
    assert.equal(fields.kind, 'equationAnchored');
    assert.equal(fields.body, 'e^{x}');
    const again = serializeEditableBlock(fields);
    assert.equal(again, source);
  });

  it('ecuación sin ancla: cuerpo con $$ completo', () => {
    const source = '$$\na+b\n$$';
    const fields = parseEditableBlock(source, 'equation');
    assert.ok(fields);
    assert.equal(fields.kind, 'equationPlain');
    assert.equal(fields.body, source);
    assert.equal(serializeEditableBlock(fields), source);
  });

  it('round-trip imagen ancla con descripción y alt con paréntesis', () => {
    const source =
      '![Figura (vista lateral)](/uploads/posts/x/diag.svg){#img:diagrama|descripción: Diagrama de flujo}';
    const fields = parseEditableBlock(source, 'image');
    assert.ok(fields);
    assert.equal(fields.kind, 'image');
    assert.equal(fields.anchorIdRaw, 'diagrama');
    assert.equal(fields.description, 'Diagrama de flujo');
    assert.equal(fields.altText, 'Figura (vista lateral)');
    const again = serializeEditableBlock(fields);
    const reparsed = parseEditableBlock(again, 'image');
    assert.ok(reparsed);
    assert.equal(normalize(reparsed), normalize(fields!));
  });

  it('round-trip imagen sin descripción', () => {
    const source = '![alt](/img.png){#img:fig1}';
    const fields = parseEditableBlock(source, 'image');
    assert.ok(fields);
    assert.equal(serializeEditableBlock(fields), source);
  });

  it('round-trip desplegable (título + cuerpo)', () => {
    const source = ':::expand{Detalles técnicos}\nTexto con $x$ y **negrita**.\n:::';
    const fields = parseEditableBlock(source, 'expandable');
    assert.ok(fields);
    assert.equal(fields.kind, 'expandable');
    assert.equal(fields.description, 'Detalles técnicos');
    assert.match(fields.body, /negrita/);
    const again = serializeEditableBlock(fields);
    const reparsed = parseEditableBlock(again, 'expandable');
    assert.ok(reparsed);
    assert.equal(normalize(reparsed), normalize(fields!));
  });

  it('detecta cambio de ancla normalizada', () => {
    const fields = parseEditableBlock(
      ':::theorem{#thm:uno|descripción: U}\nTexto\n:::',
      'theorem'
    );
    assert.ok(fields);
    assert.equal(anchorIdChanged(fields), false);
    const changed = { ...fields, anchorIdRaw: 'dos' };
    assert.equal(anchorIdChanged(changed), true);
  });
});

function normalize(f: {
  kind: string;
  anchorIdRaw: string;
  description: string;
  body: string;
  altText: string;
}) {
  return `${f.kind}|${f.anchorIdRaw}|${f.description}|${f.body.trim()}|${f.altText}`;
}