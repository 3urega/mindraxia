/**
 * Mapa de posiciones entre el Markdown original y el texto preprocesado.
 * Los rangos de origen siempre se refieren al Markdown original.
 */

export type CorrespondenceKind = 'exact' | 'block' | 'synthetic';

export interface SourceMapSegment {
  processedStart: number;
  processedEnd: number;
  originalStart: number;
  originalEnd: number;
  correspondence: CorrespondenceKind;
  /** @deprecated Usar correspondence. Se mantiene mientras migramos llamadas internas. */
  transformed: boolean;
}

export interface SourceMap {
  original: string;
  processed: string;
  segments: SourceMapSegment[];
}

export interface ReplacementPartSpec {
  length: number;
  correspondence: CorrespondenceKind;
  /** Rango en el texto de entrada del paso (preprocessed intermedio). */
  inputStart: number;
  inputEnd: number;
}

export interface MappedReplacement {
  inputStart: number;
  inputEnd: number;
  outputStart: number;
  outputEnd: number;
  parts?: ReplacementPartSpec[];
}

export interface ReplaceMappedResult {
  text: string;
  replacements: MappedReplacement[];
}

export type MappedReplacerResult = string | { text: string; parts: ReplacementPartSpec[] };

export type MappedPosition =
  | { correspondence: 'exact'; originalOffset: number }
  | { correspondence: 'block'; originalStart: number; originalEnd: number }
  | { correspondence: 'synthetic' };

export function createIdentitySourceMap(content: string): SourceMap {
  return {
    original: content,
    processed: content,
    segments: content.length === 0
      ? []
      : [{
          processedStart: 0,
          processedEnd: content.length,
          originalStart: 0,
          originalEnd: content.length,
          correspondence: 'exact',
          transformed: false,
        }],
  };
}

function toSegment(
  processedStart: number,
  processedEnd: number,
  originalStart: number,
  originalEnd: number,
  correspondence: CorrespondenceKind
): SourceMapSegment {
  return {
    processedStart,
    processedEnd,
    originalStart,
    originalEnd,
    correspondence,
    transformed: correspondence !== 'exact',
  };
}

export function replaceAllMapped(
  input: string,
  regex: RegExp,
  replacer: (match: RegExpExecArray) => MappedReplacerResult
): ReplaceMappedResult {
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  const re = new RegExp(regex.source, flags);
  const replacements: MappedReplacement[] = [];
  let text = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = re.exec(input)) !== null) {
    text += input.slice(lastIndex, match.index);
    const outputStart = text.length;
    const replacement = replacer(match);
    const replacementText = typeof replacement === 'string' ? replacement : replacement.text;
    text += replacementText;
    const mapped: MappedReplacement = {
      inputStart: match.index,
      inputEnd: match.index + match[0].length,
      outputStart,
      outputEnd: text.length,
    };
    if (typeof replacement !== 'string') {
      mapped.parts = replacement.parts;
    }
    replacements.push(mapped);
    lastIndex = match.index + match[0].length;
    if (match[0].length === 0) {
      re.lastIndex += 1;
    }
  }

  text += input.slice(lastIndex);
  return { text, replacements };
}

/**
 * Partes de salida para un fence con cuerpo conservado (tras trim del grupo).
 * Los caracteres eliminados por trim no reciben correspondencia exacta.
 */
/** Cuerpo literal del grupo (sin trim) entre prefijo y sufijo sintéticos de salida. */
export function middleExactParts(
  match: RegExpExecArray,
  middleGroupIndex: number,
  prefix: string,
  suffix: string,
  middleOutput?: string
): { text: string; parts: ReplacementPartSpec[] } {
  const middle = match[middleGroupIndex] ?? '';
  const body = middleOutput ?? middle;
  const text = prefix + body + suffix;
  const groupStartInMatch = match[0].indexOf(middle);
  const inputMiddleStart = match.index + (groupStartInMatch >= 0 ? groupStartInMatch : 0);
  const inputMiddleEnd = inputMiddleStart + middle.length;

  return {
    text,
    parts: [
      {
        length: prefix.length,
        correspondence: 'synthetic',
        inputStart: match.index,
        inputEnd: match.index + match[0].length,
      },
      {
        length: body.length,
        correspondence: body.length > 0 ? 'exact' : 'block',
        inputStart: inputMiddleStart,
        inputEnd: inputMiddleEnd,
      },
      {
        length: suffix.length,
        correspondence: 'synthetic',
        inputStart: match.index,
        inputEnd: match.index + match[0].length,
      },
    ],
  };
}

export function fenceBodyParts(
  match: RegExpExecArray,
  bodyGroupIndex: number,
  prefix: string,
  body: string,
  suffix: string
): ReplacementPartSpec[] {
  const group = match[bodyGroupIndex] ?? '';
  const groupStartInMatch = match[0].indexOf(group);
  const inputGroupStart = match.index + (groupStartInMatch >= 0 ? groupStartInMatch : 0);
  const trimStart = group.length - group.trimStart().length;
  const trimmedBody = group.trim();
  const inputExactStart = inputGroupStart + trimStart;
  const inputExactEnd = inputExactStart + trimmedBody.length;

  return [
    {
      length: prefix.length,
      correspondence: 'synthetic',
      inputStart: match.index,
      inputEnd: match.index + match[0].length,
    },
    {
      length: body.length,
      correspondence: trimmedBody.length > 0 ? 'exact' : 'block',
      inputStart: inputExactStart,
      inputEnd: inputExactEnd,
    },
    {
      length: suffix.length,
      correspondence: 'synthetic',
      inputStart: match.index,
      inputEnd: match.index + match[0].length,
    },
  ];
}

function findSegment(map: SourceMap, processedOffset: number): SourceMapSegment | null {
  if (map.segments.length === 0) return null;
  if (processedOffset <= 0) return map.segments[0];
  if (processedOffset >= map.processed.length) {
    return map.segments[map.segments.length - 1];
  }

  for (const segment of map.segments) {
    if (processedOffset >= segment.processedStart && processedOffset < segment.processedEnd) {
      return segment;
    }
  }

  return map.segments[map.segments.length - 1];
}

function mapInputRangeToOriginal(map: SourceMap, inputStart: number, inputEnd: number): { start: number; end: number } {
  return mapProcessedRangeToOriginal(map, inputStart, inputEnd);
}

export function mapProcessedOffsetToMeta(
  map: SourceMap,
  processedOffset: number,
  edge: 'start' | 'end' = 'start'
): MappedPosition {
  if (map.original.length === 0 && map.processed.length === 0) {
    return { correspondence: 'exact', originalOffset: 0 };
  }

  const clamped = Math.max(0, Math.min(processedOffset, map.processed.length));
  if (clamped === map.processed.length) {
    return { correspondence: 'exact', originalOffset: map.original.length };
  }

  const segment = findSegment(map, clamped);
  if (!segment) {
    return { correspondence: 'exact', originalOffset: 0 };
  }

  if (segment.correspondence === 'synthetic') {
    return { correspondence: 'synthetic' };
  }

  if (segment.correspondence === 'exact') {
    return {
      correspondence: 'exact',
      originalOffset: segment.originalStart + (clamped - segment.processedStart),
    };
  }

  return {
    correspondence: 'block',
    originalStart: segment.originalStart,
    originalEnd: segment.originalEnd,
  };
}

export function mapProcessedOffsetToOriginal(
  map: SourceMap,
  processedOffset: number,
  edge: 'start' | 'end' = 'start'
): number {
  const meta = mapProcessedOffsetToMeta(map, processedOffset, edge);
  if (meta.correspondence === 'synthetic') {
    return edge === 'end'
      ? findSegment(map, processedOffset)?.originalEnd ?? 0
      : findSegment(map, processedOffset)?.originalStart ?? 0;
  }
  if (meta.correspondence === 'block') {
    return edge === 'end' ? meta.originalEnd : meta.originalStart;
  }
  return meta.originalOffset;
}

export function mapProcessedRangeToOriginal(
  map: SourceMap,
  processedStart: number,
  processedEnd: number
): { start: number; end: number; correspondence: CorrespondenceKind } {
  const startMeta = mapProcessedOffsetToMeta(map, processedStart, 'start');
  const endMeta = mapProcessedOffsetToMeta(map, processedEnd, 'end');

  let start: number;
  let end: number;
  let correspondence: CorrespondenceKind = 'exact';

  if (startMeta.correspondence === 'exact') {
    start = startMeta.originalOffset;
  } else if (startMeta.correspondence === 'block') {
    start = startMeta.originalStart;
    correspondence = 'block';
  } else {
    const segment = findSegment(map, processedStart);
    start = segment?.originalStart ?? 0;
    correspondence = 'synthetic';
  }

  if (endMeta.correspondence === 'exact') {
    end = endMeta.originalOffset;
  } else if (endMeta.correspondence === 'block') {
    end = endMeta.originalEnd;
    if (correspondence === 'exact') correspondence = 'block';
  } else {
    const segment = findSegment(map, processedEnd);
    end = segment?.originalEnd ?? map.original.length;
    if (correspondence === 'exact') correspondence = 'block';
    else if (correspondence === 'block') correspondence = 'block';
    else correspondence = 'synthetic';
  }

  return {
    start: Math.min(start, end),
    end: Math.max(start, end),
    correspondence,
  };
}

export function mapOriginalRangeToProcessed(
  map: SourceMap,
  originalStart: number,
  originalEnd: number
): { start: number; end: number } {
  if (map.segments.length === 0) {
    return { start: 0, end: 0 };
  }

  let processedStart: number | null = null;
  let processedEnd: number | null = null;

  for (const segment of map.segments) {
    const overlaps = originalStart < segment.originalEnd && originalEnd > segment.originalStart;
  if (!overlaps) continue;

    let segmentProcessedStart = segment.processedStart;
    let segmentProcessedEnd = segment.processedEnd;

    if (segment.correspondence === 'exact') {
      const localStart = Math.max(originalStart, segment.originalStart) - segment.originalStart;
      const localEnd = Math.min(originalEnd, segment.originalEnd) - segment.originalStart;
      segmentProcessedStart = segment.processedStart + localStart;
      segmentProcessedEnd = segment.processedStart + localEnd;
    }

    processedStart = processedStart === null ? segmentProcessedStart : Math.min(processedStart, segmentProcessedStart);
    processedEnd = processedEnd === null ? segmentProcessedEnd : Math.max(processedEnd, segmentProcessedEnd);
  }

  return {
    start: processedStart ?? 0,
    end: processedEnd ?? map.processed.length,
  };
}

function clipSegment(
  segment: SourceMapSegment,
  inputStart: number,
  inputEnd: number
): SourceMapSegment | null {
  const processedStart = Math.max(segment.processedStart, inputStart);
  const processedEnd = Math.min(segment.processedEnd, inputEnd);
  if (processedEnd <= processedStart) return null;

  if (segment.correspondence === 'exact') {
    return toSegment(
      processedStart,
      processedEnd,
      segment.originalStart + (processedStart - segment.processedStart),
      segment.originalStart + (processedEnd - segment.processedStart),
      'exact'
    );
  }

  return toSegment(
    processedStart,
    processedEnd,
    segment.originalStart,
    segment.originalEnd,
    segment.correspondence
  );
}

function buildReplacementSegments(
  previous: SourceMap,
  replacement: MappedReplacement,
  processedCursor: number
): { segments: SourceMapSegment[]; nextCursor: number } {
  const segments: SourceMapSegment[] = [];
  let cursor = processedCursor;
  const blockOriginal = mapInputRangeToOriginal(previous, replacement.inputStart, replacement.inputEnd);

  if (!replacement.parts || replacement.parts.length === 0) {
    const length = replacement.outputEnd - replacement.outputStart;
    segments.push(toSegment(
      cursor,
      cursor + length,
      blockOriginal.start,
      blockOriginal.end,
      'block'
    ));
    return { segments, nextCursor: cursor + length };
  }

  for (const part of replacement.parts) {
    const original = mapInputRangeToOriginal(previous, part.inputStart, part.inputEnd);
    let correspondence = part.correspondence;
    let originalStart = original.start;
    let originalEnd = original.end;

    if (correspondence === 'exact') {
      if (part.inputEnd <= part.inputStart || originalEnd <= originalStart) {
        correspondence = 'block';
        originalStart = blockOriginal.start;
        originalEnd = blockOriginal.end;
      }
    } else if (correspondence === 'synthetic') {
      originalStart = blockOriginal.start;
      originalEnd = blockOriginal.end;
    }

    segments.push(toSegment(
      cursor,
      cursor + part.length,
      originalStart,
      originalEnd,
      correspondence
    ));
    cursor += part.length;
  }

  return { segments, nextCursor: cursor };
}

export function applyStepToSourceMap(
  previous: SourceMap,
  nextProcessed: string,
  replacements: MappedReplacement[]
): SourceMap {
  if (replacements.length === 0) {
    return {
      original: previous.original,
      processed: nextProcessed,
      segments: previous.segments.map((segment) => ({ ...segment })),
    };
  }

  const segments: SourceMapSegment[] = [];
  let processedCursor = 0;
  let inputCursor = 0;

  const pushUnchanged = (inputStart: number, inputEnd: number) => {
    if (inputEnd <= inputStart) return;

    for (const segment of previous.segments) {
      const clipped = clipSegment(segment, inputStart, inputEnd);
      if (!clipped) continue;
      const length = clipped.processedEnd - clipped.processedStart;
      segments.push(toSegment(
        processedCursor,
        processedCursor + length,
        clipped.originalStart,
        clipped.originalEnd,
        clipped.correspondence
      ));
      processedCursor += length;
    }
  };

  for (const replacement of replacements) {
    pushUnchanged(inputCursor, replacement.inputStart);
    const built = buildReplacementSegments(previous, replacement, processedCursor);
    segments.push(...built.segments);
    processedCursor = built.nextCursor;
    inputCursor = replacement.inputEnd;
  }

  pushUnchanged(inputCursor, previous.processed.length);

  return {
    original: previous.original,
    processed: nextProcessed,
    segments: mergeAdjacentSegments(segments),
  };
}

function mergeAdjacentSegments(segments: SourceMapSegment[]): SourceMapSegment[] {
  if (segments.length === 0) return segments;
  const merged: SourceMapSegment[] = [{ ...segments[0] }];

  for (let i = 1; i < segments.length; i += 1) {
    const current = segments[i];
    const last = merged[merged.length - 1];
    const contiguousProcessed = last.processedEnd === current.processedStart;
    const contiguousOriginal = last.originalEnd === current.originalStart;
    if (
      last.correspondence === 'exact' &&
      current.correspondence === 'exact' &&
      contiguousProcessed &&
      contiguousOriginal
    ) {
      last.processedEnd = current.processedEnd;
      last.originalEnd = current.originalEnd;
    } else {
      merged.push({ ...current });
    }
  }

  return merged;
}