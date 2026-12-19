/**
 * Sustitución localizada de fragmentos sobre el Markdown original.
 * Los rangos son [start, end) y nunca se interpretan sobre el texto preprocesado.
 */

export interface FragmentReplacement {
  start: number;
  end: number;
  next: string;
}

export class DocumentEditError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DocumentEditError';
  }
}

export function assertOriginalRange(content: string, start: number, end: number): void {
  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    throw new DocumentEditError('Los rangos deben ser enteros sobre el Markdown original.');
  }
  if (start < 0 || end < start || end > content.length) {
    throw new DocumentEditError(`Rango original inválido: [${start}, ${end}) sobre longitud ${content.length}.`);
  }
}

export function replaceOriginalRange(
  content: string,
  start: number,
  end: number,
  next: string
): string {
  assertOriginalRange(content, start, end);
  return content.slice(0, start) + next + content.slice(end);
}

export function applyOriginalReplacements(
  content: string,
  replacements: FragmentReplacement[]
): string {
  const ordered = [...replacements].sort((a, b) => b.start - a.start || b.end - a.end);

  for (let i = 0; i < ordered.length; i += 1) {
    const current = ordered[i];
    assertOriginalRange(content, current.start, current.end);
    if (i > 0) {
      const previous = ordered[i - 1];
      if (current.end > previous.start) {
        throw new DocumentEditError('Hay sustituciones solapadas sobre el Markdown original.');
      }
    }
  }

  return ordered.reduce(
    (nextContent, replacement) =>
      replaceOriginalRange(nextContent, replacement.start, replacement.end, replacement.next),
    content
  );
}

/** Comprueba que una sustitución no altera el resto del documento. */
export function verifyReplacementIntegrity(
  before: string,
  after: string,
  start: number,
  endBefore: number,
  replacement: string
): void {
  if (after.slice(0, start) !== before.slice(0, start)) {
    throw new DocumentEditError('El contenido anterior al rango editado ha cambiado.');
  }
  if (after.slice(start, start + replacement.length) !== replacement) {
    throw new DocumentEditError('El fragmento sustituido no coincide con lo esperado.');
  }
  if (after.slice(start + replacement.length) !== before.slice(endBefore)) {
    throw new DocumentEditError('El contenido posterior al rango editado ha cambiado.');
  }
}
